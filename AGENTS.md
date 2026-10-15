# AGENTS.md — Brain's Blog 智能体协作指南

> 本文件是 AI 智能体（及新成员）进入本项目的**唯一入口**。先读这里，再按需跳转到 `docs/` 下的专题文档。
> 目标：无需从零探索代码，即可安全、快速地完成任务。

---

## 1. 这是什么项目

个人博客系统，域名 `brainzhao.site`。除常规博客（文章/分类/统计）外，还内置大量 **Three.js 互动可视化**：3D 太阳系、三体/名著的人物关系力导向图、故事时间线。

- **形态**：前后端分离 SPA
- **后端**：Spring Boot 2.7.18 + MyBatis-Plus 3.5.3.1 + MySQL 8.0（Java 8）
- **前端**：Vue 3.4 + Vite 5 + Vue Router 4 + Three.js
- **部署**：Nginx（443/HTTPS）反代 → Spring Boot（8080）→ MySQL

---

## 2. 仓库地图

```
brain/
├── AGENTS.md                ← 你在这里
├── docs/                    ← 专题文档（按需深入）
│   ├── ARCHITECTURE.md      系统架构、模块职责、请求链路
│   ├── API.md               13 个 REST 接口契约
│   ├── DATABASE.md          9 张表的数据模型
│   ├── CONVENTIONS.md       编码规约 / 命名 / 反模式
│   └── CONTRA.md            /contra 魂斗罗复刻说明
│   └── DEPLOYMENT.md        部署 & 运维 runbook
├── backend/                 Spring Boot 后端
│   └── src/main/java/com/brain/blog/
│       ├── controller/      REST 入口（5 个）
│       ├── service/         业务逻辑（4 个）
│       ├── mapper/          MyBatis-Plus Mapper（9 个）
│       ├── entity/          数据实体（9 个）
│       ├── common/          Result / PageRequest
│       └── config/          Cors / 全局异常 / MP 配置
├── front/                   Vue 3 前端
│   └── src/
│       ├── views/           页面组件（16 个）
│       │   └── ai-security/ AI 安全中心 Demo（TDesign，纯前端）
│       ├── components/      公共组件（Navbar / Footer）
│       ├── game/
│       │   └── contra/      红白机《魂斗罗》复刻（16 个模块，纯 Canvas 2D）
│       ├── router/          路由配置
│       ├── api/             Axios 封装
│       └── styles/          全局样式
└── deploy/                  部署脚本与配置
```

---

## 3. 快速启动

### 后端
```bash
cd backend
# 需先在本地 MySQL 创建 blog 库并执行 src/main/resources/schema*.sql
mvn spring-boot:run            # 监听 :8080，context-path = /api
```

### 前端
```bash
cd front
npm install
npm run dev                    # 监听 :3000，/api 代理到 :8080
npm run build                  # 产物输出到 dist/
```

---

## 4. 修改任务路由（最常见的几类）

| 我要做的事 | 入手位置 | 配套文档 |
|-----------|---------|---------|
| 加/改一个接口 | `controller/` + `service/` | `docs/API.md` |
| 改数据库字段 | `entity/` + `schema*.sql` | `docs/DATABASE.md` |
| 加一个前端页面 | `front/src/views/` + `router/index.js` | `docs/ARCHITECTURE.md` |
| 改 AI 安全中心 | `front/src/views/AiSecurityCenter.vue` + `views/ai-security/` | `docs/ARCHITECTURE.md` |
| 改全网电子书搜索 | `front/src/views/OpenBooks.vue` + `OpenBookService.java` | `docs/API.md` |
| 改魂斗罗游戏 | `front/src/game/contra/`（入口 `game.js`） | `docs/CONTRA.md` |
| 调前端样式/页脚 | `front/src/components/` `styles/global.css` | `docs/CONVENTIONS.md` |
| 加一本可视化的书 | `schema-book*.sql` + 复用通用组件 | `docs/DATABASE.md` |
| 部署上线 | `deploy/` | `docs/DEPLOYMENT.md` |

---

## 5. 黄金法则（务必遵守）

1. **统一响应**：所有后端接口必须返回 `Result<T>`，不要裸返实体。
2. **逻辑删除**：`article` 表用 `deleted` 字段逻辑删除，禁止物理删除。
3. **沉浸模式**：新增 3D/特效页面时，在路由 `meta.immersive: true` —— 否则导航栏/页脚会遮挡。（`/contra` 已如此配置）
3.1 **游戏是纯前端**：`front/src/game/contra/` 不依赖后端与数据库，关卡数据写在 `levels.js` 里，改完必须 `npm run build`。
4. **数据驱动可视化**：书籍/人物/关系/时间线全部存 MySQL，前端通过 `bookApi` 动态加载，**不要硬编码数据到 .vue**。
5. **改前端必重新 build 再部署**：Footer 等组件被打进 JS chunk，源码改完不 build 线上不生效。
6. **改动最小化**：优先 `replace_in_file` 局部修改，不要整体重写大文件（多个 .vue 超过 1000 行）。

---

## 6. 关键约束与坑

- 后端 context-path 是 `/api`，前端 baseURL 也是 `/api`，**不要重复拼 `/api/api`**。
- `bookId` 是路由动态参数，通用组件 `CharacterGraph.vue` / `BookTimeline.vue` 靠它驱动；三体单独有 `ThreeBody.vue`（历史原因）。
- 数据库名是 `blog`（不是 `brain`），生产库密码见 `deploy/application-new.yml`，**禁止把密码提交进前端或日志**。
- Three.js 页面文件较大（如 `Galaxy3D.vue` 45KB+），编辑前务必先读，避免破坏渲染逻辑。

---

## 7. 文档维护约定

- 改了接口 → 同步更新 `docs/API.md`
- 改了表结构 → 同步更新 `docs/DATABASE.md` 和 `schema*.sql`
- 改了部署流程 → 同步更新 `docs/DEPLOYMENT.md`
- 本文件（AGENTS.md）是事实来源（source of truth），保持其与代码一致。
