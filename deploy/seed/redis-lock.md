# Redis 分布式锁实战：从原理到生产级实现

在单机环境下，我们可以用 `synchronized`、`ReentrantLock` 等手段保证同一时刻只有一个线程访问临界资源。但当服务部署成多实例、跑在不同机器上时，进程内的锁就失效了——这时就需要**分布式锁**。

本文从使用场景出发，对比常见实现方案，再深入剖析基于 Redis 的分布式锁，从最朴素的写法一步步演进到生产可用的实现。

## 一、为什么需要分布式锁

分布式锁的本质，是在**多个进程/节点之间**协调对共享资源的互斥访问。典型场景包括：

- **防止重复下单**：用户连续点击提交，多个请求同时落到不同实例，需要保证只处理一次。
- **定时任务防重**：集群中部署了多个定时任务节点，同一任务在同一时刻只能由一个节点执行。
- **库存扣减**：秒杀场景下，多个请求同时扣减同一商品库存，必须串行化。
- **幂等控制**：对外部回调、消息消费等做去重处理。

只要存在"多个执行单元竞争同一资源"的情况，就可能需要分布式锁。

## 二、分布式锁应满足的特性

一个合格的分布式锁，至少要满足以下几点：

1. **互斥性**：任意时刻，只有一个客户端能持有锁。
2. **不死锁**：即使持锁客户端崩溃，锁最终也能被释放（通常依赖超时机制）。
3. **谁加锁谁解锁**：客户端不能释放别人持有的锁。
4. **高可用、高性能**：加锁、解锁要快，且不能因为某个节点宕机就完全不可用。

记住这四点，下面所有方案的优劣，都可以围绕它们来评判。

## 三、常见实现方式对比

| 实现方式 | 优点 | 缺点 |
|----------|------|------|
| 数据库（唯一索引 / 行锁） | 实现简单，依赖已有组件 | 性能差，易成为瓶颈，死锁处理麻烦 |
| ZooKeeper（临时顺序节点） | 可靠性高，天然支持阻塞等待与公平锁 | 运维成本高，写性能不如 Redis |
| Redis | 性能极高，使用广泛 | 需要谨慎处理超时、续期、主从切换等问题 |

三者没有绝对优劣，**Redis 方案因其高性能和易用性，是互联网业务中最常见的选择**，下面重点展开。

## 四、Redis 分布式锁的演进

### 4.1 朴素版本：SETNX

最初的思路很直接——用 `SETNX`（SET if Not eXists）抢占一个 key：

```bash
SETNX lock:order:1001 1
```

返回 1 表示加锁成功，返回 0 表示锁已被占用。释放锁就是 `DEL` 这个 key。

**问题**：如果客户端拿到锁后崩溃，没来得及 `DEL`，这个锁就**永远不会释放**，造成死锁。

### 4.2 加上过期时间

为了解决死锁，给锁加一个过期时间。但下面这种写法是**错误**的：

```bash
SETNX lock:order:1001 1
EXPIRE lock:order:1001 10
```

因为 `SETNX` 和 `EXPIRE` 是两条命令，**不具备原子性**。如果在两条命令之间客户端崩溃，锁就又变成了永不过期。

正确做法是使用 Redis 2.6.12+ 提供的扩展参数，一条命令搞定：

```bash
SET lock:order:1001 <unique_value> NX EX 10
```

- `NX`：key 不存在时才设置，保证互斥。
- `EX 10`：设置 10 秒过期，避免死锁。
- `<unique_value>`：一个唯一标识（如 UUID），用于解锁时校验归属。

### 4.3 误删问题：value 必须唯一

为什么 value 要用唯一值？考虑这个场景：

1. 客户端 A 加锁，过期时间 10 秒。
2. A 执行业务耗时 12 秒，锁在第 10 秒自动过期。
3. 客户端 B 此时加锁成功。
4. A 执行完毕，直接 `DEL`，结果**删掉了 B 的锁**。

所以解锁前必须先判断"这把锁是不是我加的"。但"判断 + 删除"又是两步操作，依然存在原子性问题，必须用 **Lua 脚本**保证原子执行：

```lua
if redis.call('get', KEYS[1]) == ARGV[1] then
    return redis.call('del', KEYS[1])
else
    return 0
end
```

### 4.4 Java 完整实现

下面是一个基于 Spring Data Redis 的最小可用实现：

```java
@Component
public class RedisDistributedLock {

    private final StringRedisTemplate redisTemplate;

    // 解锁脚本：先校验归属，再删除
    private static final String UNLOCK_SCRIPT =
            "if redis.call('get', KEYS[1]) == ARGV[1] then " +
            "  return redis.call('del', KEYS[1]) " +
            "else return 0 end";

    public RedisDistributedLock(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /** 加锁：成功返回 token，失败返回 null */
    public String tryLock(String key, long expireSeconds) {
        String token = UUID.randomUUID().toString();
        Boolean ok = redisTemplate.opsForValue()
                .setIfAbsent(key, token, expireSeconds, TimeUnit.SECONDS);
        return Boolean.TRUE.equals(ok) ? token : null;
    }

    /** 解锁：通过 Lua 脚本保证原子性 */
    public boolean unlock(String key, String token) {
        DefaultRedisScript<Long> script = new DefaultRedisScript<>(UNLOCK_SCRIPT, Long.class);
        Long result = redisTemplate.execute(
                script, Collections.singletonList(key), token);
        return Long.valueOf(1).equals(result);
    }
}
```

使用示例：

```java
String token = lock.tryLock("lock:order:1001", 10);
if (token == null) {
    throw new BizException("操作太频繁，请稍后再试");
}
try {
    // 执行业务逻辑
    handleOrder();
} finally {
    lock.unlock("lock:order:1001", token);
}
```

### 4.5 锁续期：看门狗机制

固定过期时间有个两难：设短了，业务没执行完锁就过期；设长了，客户端崩溃后其他人要等很久。

**看门狗（Watchdog）** 机制解决了这个问题：加锁时设置一个较短的过期时间，同时启动一个后台线程，每隔过期时间的 1/3 检查业务是否还在执行，如果是就自动续期。业务结束后停止续期。

手写看门狗容易出错，生产环境推荐直接用 **Redisson**：

```java
RLock lock = redissonClient.getLock("lock:order:1001");
try {
    // 默认开启看门狗，30 秒过期，每 10 秒自动续期
    lock.lock();
    handleOrder();
} finally {
    lock.unlock();
}
```

Redisson 已经帮我们处理好了唯一标识、Lua 原子解锁、自动续期、可重入等细节，是绝大多数业务的首选。

## 五、进阶：单点可靠性与 RedLock

前面的方案都建立在**单个 Redis 实例**之上。需要强调的是，即使给这个实例挂上从节点，也无法保证锁的可靠性，因为 Redis 主从复制是**异步**的：

1. 客户端在 master 上加锁成功。
2. master 还没把数据同步给 slave 就宕机了。
3. slave 升级为新 master，但它上面没有这把锁。
4. 另一个客户端在新 master 上又加锁成功——**互斥性被破坏**。

可见，主从复制只能解决"读扩展"和"故障恢复"，并**不能**解决分布式锁的可靠性问题。

为此，Redis 作者提出了 **RedLock 算法**。它的关键在于**不依赖主从复制**，而是部署 **N 个相互独立、对等的 master 实例**（彼此之间没有任何复制关系，通常为 5 个）。加锁流程：

1. 依次向 N 个节点申请锁，使用相同的 key 和 value。
2. 只有在**超过半数（N/2+1）**节点上加锁成功，且总耗时小于锁的有效期，才算加锁成功。
3. 只要有任一条件不满足，就向所有节点发起解锁。

这样，即使个别节点宕机，只要多数节点存活，锁依然有效且互斥。

> 注意：这里的"多个独立 master"不同于 **Redis Cluster（分片集群）**。在分片集群中，一把锁的 key 只会落到某一个分片（master）上，并不会提升单把锁的可靠性；RedLock 要求的是多个**彼此完全独立**的 master 实例。

RedLock 提升了可靠性，但也带来了更高的复杂度和性能开销，且学术界（如 Martin Kleppmann）对其正确性仍有争议。**实践建议**：除非业务对一致性要求极高，否则单节点 + 看门狗的方案已经足够。

## 六、最佳实践小结

- **务必设置过期时间**，杜绝死锁。
- **value 使用唯一标识**，解锁时校验归属。
- **解锁用 Lua 脚本**，保证原子性。
- **长任务用看门狗续期**，避免锁提前失效。
- **优先使用 Redisson**，不要重复造轮子。
- **评估一致性要求**，再决定是否上 RedLock。

分布式锁看似简单，但每一个细节背后都藏着坑。理解其演进过程，才能在出问题时知其所以然。
