# brain-site

个人博客 + 互动可视化站点，线上地址 **https://brainzhao.site** 。

除了常规博客（文章、分类、搜索、点赞、统计）之外，站内还内置了一批 **Three.js 互动可视化**：3D 太阳系、地月系统、玫瑰花海，以及由 MySQL 数据驱动的**名著人物关系力导向图**与**故事时间线**。

## 特性

- **博客**：Markdown 文章、分类筛选、关键词搜索、浏览量 / 点赞统计、逻辑删除
- **书架可视化**：人物关系图（Three.js 力导向）+ 时间线，已收录三体、平凡的世界、白鹿原、盗墓笔记（约 106 人物 / 168 关系 / 32 分组 / 21 纪元 / 119 事件）
- **3D 特效页**：太阳系、地月、玫瑰花，均为全屏沉浸模式（自动隐藏导航栏与页脚）
- **PPT 编辑器**：集成 [PPTist](https://github.com/pipipi-pikachu/PPTist)，支持导入 / 编辑 / 导出 pptx
- **红白机游戏**：`/contra` —— 自研 NES《魂斗罗》复刻，8 关（4 横向卷轴 + 4 伪 3D 基地）、Canvas 2D 像素渲染、CRT 滤镜、芯片音乐、键盘 / 手柄 / 触屏手柄（详见 `docs/CONTRA.md`）
- **数据驱动**：书籍、人物、关系、时间线全部存库，新增一本书**无需改前端代码**

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Vue 3.4 + Vite 5 + Vue Router 4 + Three.js + Axios |
| 后端 | Spring Boot 2.7.18 + MyBatis-Plus 3.5.3.1（Java 8） |
| 数据库 | MySQL 8.0（库名 `blog`，9 张表） |
| 部署 | Nginx（80→443 跳转、HTTPS/HTTP2）反代 → Spring Boot(:8080, `/api`) |

## 仓库地图

```
brain-site/
├── AGENTS.md            # 智能体 / 新成员协作入口（事实来源）
├── README.md            # 本文件
├── docs/                # 专题文档
│   ├── ARCHITECTURE.md  # 架构、分层职责、请求链路
│   ├── API.md           # REST 接口契约
│   ├── DATABASE.md      # 数据模型（9 张表）
│   ├── CONVENTIONS.md   # 编码规约与反模式
│   └── CONTRA.md        # /contra 魂斗罗复刻（模块、关卡、调试）
│   └── DEPLOYMENT.md    # 部署 & 运维 runbook
├── backend/             # Spring Boot 后端（context-path = /api）
│   └── src/main/java/com/brain/blog
│       ├── controller/  # REST 入口
│       ├── service/     # 业务逻辑
│       ├── mapper/      # MyBatis-Plus Mapper
│       ├── entity/      # ORM 实体
│       ├── common/      # Result / PageRequest
│       └── config/      # CORS / 全局异常 / MP 分页与自动填充
├── front/               # Vue 3 前端
│   └── src/{views,components,router,api,styles}
├── deploy/              # Nginx 配置、backend.sh、发布脚本、种子数据
├── pptist/              # PPTist（第三方开源编辑器，用于 /ppt-editor）
└── langgraph-agent/     # 独立 Python 子项目：LangGraph 自主智能体
```

## 快速开始

### 前置条件

- JDK 8+、Maven 3.6+
- Node.js 18+、npm
- MySQL 8.0

### 1. 初始化数据库

```bash
mysql -h 127.0.0.1 -u root -p -e "CREATE DATABASE IF NOT EXISTS blog DEFAULT CHARSET utf8mb4;"
cd backend/src/main/resources
mysql -h 127.0.0.1 -u root -p blog < schema.sql
mysql -h 127.0.0.1 -u root -p blog < schema-book.sql
mysql -h 127.0.0.1 -u root -p blog < schema-book-new.sql
```

> 连不上时改用 `-h 127.0.0.1` 走 TCP，不要用 socket。

### 2. 启动后端

修改 `backend/src/main/resources/application.yml` 中的数据库账号密码后：

```bash
cd backend
mvn spring-boot:run          # 监听 :8080，context-path = /api
```

### 3. 启动前端

```bash
cd front
npm install
npm run dev                  # 监听 :3000，/api 已代理到 :8080
npm run build                # 产物输出到 dist/
```

接口一览（详见 `docs/API.md`）：

| 模块 | 路径 | 主要接口 |
|------|------|---------|
| 文章 | `/api/article` | 分页列表、详情（浏览量 +1）、增删改（逻辑删除）、点赞 |
| 书籍 | `/api/book` | 书架列表、人物关系图、时间线 |
| 分类 | `/api/category` | 分类列表、新建 |
| 个人信息 | `/api/profile` | 查询、保存 |
| 统计 | `/api/stats` | 文章数 + 总浏览量 |

所有接口统一返回 `Result<T>`：`{ code, message, data }`。

## 部署

生产环境为单机 Nginx + Spring Boot + MySQL，发布脚本与配置在 `deploy/`：

```bash
# 后端
cd backend && mvn clean package -DskipTests
scp target/blog-backend.jar root@<host>:/root/soft/brain/backend/
ssh root@<host> "cd /root/soft/brain/backend && ./backend.sh restart"

# 前端（必须先 build 再上传，否则线上不生效）
cd front && npm run build
scp -r dist/* root@<host>:/root/soft/brain/front/dist/
```

完整流程、Nginx 关键配置与故障排查见 `docs/DEPLOYMENT.md`。

## 开发约定（摘要）

- 所有接口返回 `Result<T>`，Controller 不写业务逻辑
- 文章用 `deleted` 逻辑删除，禁止物理删除
- 3D / 特效页面必须在路由中声明 `meta: { immersive: true }`
- 可视化数据一律走 API 加载，禁止硬编码进 `.vue`
- 后端 context-path 已是 `/api`，前端调用不要再拼 `/api`
- 改前端源码后**必须** `npm run build` 再部署

完整规约见 `docs/CONVENTIONS.md`，智能体协作入口见 `AGENTS.md`。

## 子项目

- `pptist/` — [PPTist](https://github.com/pipipi-pikachu/PPTist) 开源演示编辑器，构建后由 `/ppt-editor` 页面承载
- `langgraph-agent/` — 独立的 Python 智能体项目（LangChain + LangGraph，支持浏览器 / 桌面自动化、shell、文件、HTTP 等工具），见其自带 `README.md`

## 提醒

仓库历史中的 `backend/src/main/resources/application.yml`、`deploy/application-new.yml`、`deploy/seed/import_article.py` 含有明文数据库口令，建议改为环境变量注入并清理 Git 历史。
