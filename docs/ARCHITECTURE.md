# 系统架构 — ARCHITECTURE

> 上游导航见根目录 `AGENTS.md`。本文档描述整体架构、模块职责与请求链路。

## 1. 全局架构图

```
┌──────────────────────────────────────────────────────────┐
│                     Nginx (80 → 443)                       │
│   ┌─────────────────────────┐  ┌────────────────────────┐ │
│   │ 前端静态资源 (Vue3 SPA)  │  │ /api/  反向代理         │ │
│   │ /root/soft/brain/front  │  │ → 127.0.0.1:8080       │ │
│   └─────────────────────────┘  └────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────┐
│            Spring Boot 2.7.18  (port 8080, /api)           │
│   Controller  →  Service  →  Mapper (MyBatis-Plus)         │
│   横切：CorsConfig / GlobalExceptionHandler / MP 分页插件   │
└──────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────┐
│                     MySQL 8.0  (blog)                      │
│   9 张表（详见 docs/DATABASE.md）                          │
└──────────────────────────────────────────────────────────┘
```

## 2. 后端分层职责

| 层 | 包 | 职责 | 约束 |
|----|----|----|----|
| Controller | `controller/` | 接收 HTTP、参数校验、包装 `Result` | 不写业务逻辑 |
| Service | `service/` | 业务逻辑，继承 `ServiceImpl<Mapper, Entity>` | 复杂查询封装在此 |
| Mapper | `mapper/` | 数据访问，继承 `BaseMapper<Entity>` | 优先用 MP 条件构造器 |
| Entity | `entity/` | ORM 映射 | 字段与表一一对应 |

**横切组件（`config/`）：**
- `CorsConfig` — 跨域放行（开发期允许所有来源）
- `GlobalExceptionHandler` — 统一异常 → `Result.error`
- `MybatisPlusConfig` — 分页插件 + `createTime/updateTime` 自动填充

**公共契约（`common/`）：**
- `Result<T>` — `{ code, message, data }` 统一响应
- `PageRequest` — `{ pageNum, pageSize, keyword, category }` 分页入参

## 3. 前端结构

| 目录 | 职责 |
|------|------|
| `views/` | 15 个页面级组件 |
| `components/` | `Navbar.vue`（滚动变色/移动端汉堡）、`Footer.vue`（含 ICP 备案号） |
| `router/index.js` | 路由表，`meta.immersive` 控制沉浸模式 |
| `api/index.js` | Axios 实例，响应拦截器自动解包 `res.data` |
| `App.vue` | 根组件：背景粒子、沉浸逻辑、页面切换动画、回到顶部 |
| `game/contra/` | 红白机《魂斗罗》复刻（纯 Canvas 2D，16 个模块，见 `docs/CONTRA.md`） |

### 沉浸模式（Immersive Mode）
路由 `meta.immersive: true` 时：
- 隐藏 `Navbar` 与 `Footer`
- 鼠标移近页面顶部时导航浮现
- 用于全屏 Three.js / 特效页面（太阳系、人物关系图、玫瑰花）
- 也用于 `/contra` 游戏页（导航栏改为鼠标移近顶部时浮现）

### 魂斗罗游戏（`/contra`）
纯前端、无后端依赖：路由 `/contra`（`meta.immersive`）→ `views/Contra.vue` 挂载全屏 canvas
→ `game/contra/game.js` 以固定 60Hz 步进 → `sideStage`/`baseStage` 计算 → `render*.js` 绘制到 256×224 离屏画布再放大。
细节见 `docs/CONTRA.md`。

## 4. 典型请求链路（以"打开文章详情"为例）

```
用户点击文章
  → 前端路由 /article/:id
  → ArticleDetail.vue 调 articleApi.getDetail(id)
  → GET /api/article/{id}
  → ArticleController.detail()
  → ArticleService.getArticleDetail()  (查询 + viewCount+1)
  → ArticleMapper → MySQL
  → Result<Article> 返回
  → 前端 marked 渲染 Markdown + highlight.js 代码高亮
```

## 5. 可视化数据流（书籍人物图）

```
/book/:bookId
  → CharacterGraph.vue (通用组件, 由 bookId 驱动)
  → bookApi.getCharacters(bookId)
  → GET /api/book/{bookId}/characters
  → BookService.getCharacterGraph()
  → 聚合 book_character + character_relation + character_group
  → Result<{characters, relations, groups}>
  → Three.js 力导向图渲染
```

> 注：三体使用独立的 `ThreeBody.vue`（历史遗留），其余书籍走通用组件。新书优先复用通用组件。
