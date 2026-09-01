# 部署 & 运维 — DEPLOYMENT

> 生产服务器：`175.27.169.70`，域名 `brainzhao.site`（HTTPS + HTTP/2）。
> 部署根目录：`/root/soft/brain`。配置/脚本源文件在仓库 `deploy/`。

## 1. 服务器目录结构

```
/root/soft/brain/
├── backend/
│   ├── blog-backend.jar      后端可执行 JAR
│   ├── application.yml       生产配置（DB 指向 127.0.0.1:3306/blog）
│   └── backend.sh            服务管理脚本
├── front/dist/               前端构建产物（Nginx 静态根）
├── conf/nginx.conf           Nginx 配置备份
├── logs/                     运行日志
└── schema*.sql               数据库初始化脚本
```

## 2. 组件版本

| 组件 | 版本/说明 |
|------|----------|
| Java | OpenJDK 8（headless） |
| MySQL | 8.0，库 `blog` |
| Nginx | 1.26，SSL 证书在 `/root/soft/nginx/ssl/` |
| 监听端口 | 80(跳转) / 443(HTTPS) / 8080(后端，仅本机) |

## 3. 后端发布流程

```bash
# 本地打包
cd backend && mvn clean package -DskipTests

# 上传 JAR
scp target/blog-backend.jar root@175.27.169.70:/root/soft/brain/backend/

# 服务器重启
ssh root@175.27.169.70 "cd /root/soft/brain/backend && ./backend.sh restart"
./backend.sh status   # 确认进程与端口
./backend.sh log      # 查看日志
```

`backend.sh` 支持：`start | stop | restart | status | log`。

## 4. 前端发布流程

```bash
# 本地构建
cd front && npm run build

# 上传 dist（Nginx 直接服务静态文件，无需重启 Nginx）
scp -r dist/* root@175.27.169.70:/root/soft/brain/front/dist/
```

> 重要：前端改源码后必须 `build` 再上传，否则线上不生效（组件被打进 JS chunk）。

## 5. 数据库初始化

```bash
# 上传脚本后执行（注意用 TCP 连接）
mysql -h 127.0.0.1 -u root -p<密码> blog < schema.sql
mysql -h 127.0.0.1 -u root -p<密码> blog < schema-book.sql
mysql -h 127.0.0.1 -u root -p<密码> blog < schema-book-new.sql
```

- 生产 DB 凭据见 `deploy/application-new.yml`（勿外泄）。
- 已知坑：MySQL socket 连接失败时改用 `-h 127.0.0.1` 走 TCP。

## 6. Nginx 关键配置

- 80 → 443 强制跳转；HTTP/2 开启。
- 静态资源 `try_files $uri $uri/ /index.html`（SPA 路由支持）。
- `/api/` 反向代理到 `http://127.0.0.1:8080`。
- Gzip 压缩、静态资源 30 天长缓存。
- 安全头：`X-Frame-Options` / `X-Content-Type-Options` / `X-XSS-Protection` / HSTS。

修改后：
```bash
nginx -t            # 校验配置
nginx -s reload     # 平滑重载
```

## 7. 上线验证清单

```bash
ssh root@175.27.169.70 "ss -tlnp | grep -E '80|443|8080'"   # 端口监听
curl -sk https://175.27.169.70/ -o /dev/null -w '%{http_code}\n'  # 首页 200
curl -sk https://175.27.169.70/api/book/list                # 接口返回数据
```

逐项确认：后端进程✓ Nginx进程✓ 端口(80/443/8080)✓ API✓ 前端文件✓ HTTPS访问✓。

## 8. 常见故障排查

| 现象 | 排查方向 |
|------|---------|
| 接口 502 | 后端未启动 / 8080 未监听，`backend.sh status` + `log` |
| 前端改动不生效 | 是否 build 后上传 dist；浏览器强刷清缓存 |
| `/api/api/...` 404 | 前端路径重复带 `/api` 前缀 |
| MySQL 连不上 | 改用 `-h 127.0.0.1` TCP 连接 |
| HTTPS 证书报错 | 检查 `/root/soft/nginx/ssl/` 证书路径与有效期 |
