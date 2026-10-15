# API 契约 — API

> Base URL：`/api`（Nginx 反代 + 后端 context-path 共同构成）。
> 所有响应统一为 `Result<T>`：`{ "code": 200, "message": "success", "data": <T> }`。
> 前端 Axios 拦截器已自动解包 `res.data`，业务代码直接拿到 `data`。

## 1. 文章 Article（`/api/article`）

| 方法 | 路径 | 入参 | 返回 | 说明 |
|------|------|------|------|------|
| GET | `/article/list` | `pageNum, pageSize, keyword?, category?` | 分页文章（不含 content） | 列表支持关键词搜索/分类筛选 |
| GET | `/article/{id}` | path: id | `Article` | 查询详情，副作用：`viewCount + 1` |
| POST | `/article` | body: `Article` | 创建结果 | 新建文章 |
| PUT | `/article/{id}` | path: id, body: `Article` | 更新结果 | 更新文章 |
| DELETE | `/article/{id}` | path: id | 删除结果 | **逻辑删除**（`deleted=1`） |
| POST | `/article/{id}/like` | path: id | 点赞结果 | `likeCount + 1` |

前端封装：`articleApi.getList(params)` / `getDetail(id)` / `like(id)`

## 2. 书籍 Book（`/api/book`）

| 方法 | 路径 | 入参 | 返回 | 说明 |
|------|------|------|------|------|
| GET | `/book/list` | — | `Book[]` | 已上架书籍（status=1，按 sortOrder） |
| GET | `/book/{bookId}/characters` | path: bookId | `{ characters, relations, groups }` | 人物关系图数据 |
| GET | `/book/{bookId}/timeline` | path: bookId | `{ eras, events }` | 时间线数据 |

前端封装：`bookApi.getList()` / `getCharacters(bookId)` / `getTimeline(bookId)`

## 3. 分类 Category（`/api/category`）

| 方法 | 路径 | 入参 | 返回 | 说明 |
|------|------|------|------|------|
| GET | `/category/list` | — | `Category[]` | 全部分类（按 sortOrder） |
| POST | `/category` | body: `Category` | 创建结果 | 新建分类 |

前端封装：`categoryApi.getList()`

## 4. 个人信息 Profile（`/api/profile`）

| 方法 | 路径 | 入参 | 返回 | 说明 |
|------|------|------|------|------|
| GET | `/profile` | — | `Profile` | 取第一条个人信息 |
| POST | `/profile` | body: `Profile` | 保存结果 | 保存或更新 |

前端封装：`profileApi.get()`

## 5. 统计 Stats（`/api/stats`）

| 方法 | 路径 | 入参 | 返回 | 说明 |
|------|------|------|------|------|
| GET | `/stats` | — | `{ articleCount, totalViews }` | 已发布文章数 + 总浏览量 |

前端封装：`statsApi.get()`

---

## 6. 全网电子书（`/api/open-book`）

> 数据源：Open Library Search API + Internet Archive Metadata API。只提供**公版 / 开放访问**电子书直链；受版权保护、仅可借阅的书返回官方详情页，由用户自行登录借阅。

| 方法 | 路径 | 入参 | 返回 | 说明 |
|------|------|------|------|------|
| GET | `/open-book/search` | `keyword, page?=1, limit?=20` | `{ total, page, limit, books[] }` | 搜索全网开放书目；`books[].downloadable=true` 表示存在可下载文件 |
| GET | `/open-book/files` | `identifier` | `{ identifier, server, dir, downloads[] }` | 获取某本书的 PDF / EPUB / TXT / MOBI / DJVU 下载列表 |

前端封装：`openBookApi.search(keyword, page, limit)` / `files(identifier)`

---

## 约定速记

- **新增接口** 必须返回 `Result`，禁止裸返实体或 `ResponseEntity`。
- **分页接口** 复用 `PageRequest`，不要自定义分页字段名。
- **路径风格**：资源名用单数（`/article`），子资源用 `/book/{id}/characters` 形式。
- 改完接口请同步更新本文件与前端 `api/index.js`。
