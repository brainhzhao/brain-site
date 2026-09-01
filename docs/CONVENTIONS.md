# 编码规约 — CONVENTIONS

> 智能体与人类成员共同遵守。目标：保持代码一致性，降低协作与审查成本。

## 1. 后端（Java / Spring Boot）

### 命名
- 类：大驼峰；方法/变量：小驼峰；常量：全大写下划线。
- Controller 以 `Controller` 结尾，Service 以 `Service`，Mapper 以 `Mapper`，Entity 为名词单数。

### 分层纪律
- Controller 只做：参数接收 → 调 Service → 包 `Result`。**不写业务逻辑**。
- 业务逻辑全部在 Service；Service 继承 `ServiceImpl<Mapper, Entity>`。
- 数据访问优先用 MyBatis-Plus 条件构造器（`LambdaQueryWrapper`），避免手写易错 SQL。

### 响应与异常
- 一律返回 `Result<T>`：成功 `Result.success(data)`，失败 `Result.error(msg)`。
- 不在 Controller 里 try-catch 业务异常，交给 `GlobalExceptionHandler` 统一处理。

### 安全（强制）
- **SQL 注入**：禁止字符串拼接 SQL；动态排序字段必须白名单校验。
- **密钥**：数据库密码等仅存在于服务端配置（`application*.yml`），禁止进入前端、日志、Git 历史。

## 2. 前端（Vue 3）

### 组件
- 统一 `<script setup>` 语法 + 组合式 API。
- 页面放 `views/`，可复用 UI 放 `components/`。
- 组件名大驼峰，文件名与组件名一致。

### 路由
- 新页面在 `router/index.js` 注册；3D/特效页面必须加 `meta: { immersive: true }`。
- 动态数据页用路由参数（如 `/book/:bookId`），避免为每本书写独立组件。

### 数据请求
- 统一走 `api/index.js` 里的封装方法，**不在组件内裸调 axios**。
- baseURL 已是 `/api`，调用路径不要再带 `/api` 前缀。
- 异步数据在 `onMounted` 中加载，注意 `ref` 取值用 `.value`。

### 样式
- 优先复用 `styles/global.css` 的 CSS 变量（`--primary-light`、`--text-muted`、`--gradient-primary` 等）。
- 组件样式用 `<style scoped>`，避免污染全局。

## 3. 通用反模式（禁止）

| 反模式 | 正确做法 |
|--------|---------|
| 把书籍/人物数据硬编码进 .vue | 存 MySQL，前端经 API 加载 |
| 物理删除文章 | 用 `deleted` 逻辑删除 |
| 整体重写大文件（>1000 行的 .vue） | 用局部替换做精准修改 |
| 改前端源码后不 build 直接传 | 必须 `npm run build` 后部署 dist |
| Controller 里写复杂业务 | 下沉到 Service |
| 接口裸返实体 | 包 `Result` |

## 4. 提交与变更

- 改接口 → 更新 `docs/API.md` + 前端 `api/index.js`。
- 改表结构 → 更新 `entity/` + `schema*.sql` + `docs/DATABASE.md`。
- 改部署 → 更新 `docs/DEPLOYMENT.md`。
- 保持 `AGENTS.md` 与代码事实一致。
