# 数据模型 — DATABASE

> 数据库：MySQL 8.0，库名 **`blog`**（不是 brain）。
> 初始化脚本：`backend/src/main/resources/schema.sql`、`schema-book.sql`、`schema-book-new.sql`。
> ORM：MyBatis-Plus，驼峰映射，逻辑删除，自增主键。

## 1. 表清单（9 张）

| 表名 | 实体 | 用途 |
|------|------|------|
| `article` | Article | 文章 |
| `profile` | Profile | 站长个人信息 |
| `category` | Category | 文章分类 |
| `book` | Book | 书籍（书架卡片） |
| `book_character` | BookCharacter | 书籍角色 |
| `character_group` | CharacterGroup | 角色分组（阵营/家族） |
| `character_relation` | CharacterRelation | 角色之间的关系 |
| `timeline_era` | TimelineEra | 时间线纪元 |
| `timeline_event` | TimelineEvent | 时间线事件 |

## 2. 核心表字段

### article
| 字段 | 含义 |
|------|------|
| id | 主键 |
| title / summary / content | 标题 / 摘要 / 正文(Markdown) |
| coverImage | 封面图 |
| category / tags | 分类 / 标签 |
| viewCount / likeCount | 浏览量 / 点赞数 |
| status | 0=草稿 1=发布 |
| createTime / updateTime | 自动填充 |
| deleted | 逻辑删除标志（0/1） |

### profile
`id, name, avatar, title, bio, email, github, skills, updateTime`

### category
`id, name, description, sortOrder, createTime`

## 3. 书籍可视化数据模型

四张表共同支撑「人物关系图 + 时间线」，通过 `bookId` 关联到 `book`。

### book
`id, title, author, description, coverImage, tags, route, coverClass, sortOrder, status, createTime, updateTime`
- `route` — 前端跳转路径；`coverClass` — 书架封面 CSS 类；`status=1` 才上架。

### book_character
`id, bookId, charId, name, groupCode, importance, books, description, bookLabel, sortOrder, ...`
- `charId` — 书内人物业务 ID；`groupCode` — 关联 `character_group.code`。

### character_group
`id, bookId, code, label, color, sortOrder`
- 图中节点的分组着色依据。

### character_relation
`id, bookId, sourceCharId, targetCharId, label, type, books, sortOrder, ...`
- 力导向图的「边」，`source/targetCharId` 对应 `book_character.charId`。

### timeline_era / timeline_event
- `timeline_era`：`id, bookId, code, label, color, description, sortOrder`
- `timeline_event`：`id, bookId, eventId, era, time, title, detail, icon, bookNumber, characters, sortOrder, ...`
- `event.era` 关联 `era.code`。

## 4. 数据现状

4 本书：三体、平凡的世界、白鹿原、盗墓笔记。
合计约 106 人物 / 168 关系 / 32 分组 / 21 纪元 / 119 事件。

## 5. 新增一本可视化书籍的步骤

1. `book` 插入一行（设 `route`、`coverClass`、`status=1`、`sortOrder`）。
2. `character_group` 插入该书的分组。
3. `book_character` 插入人物（`bookId` + `charId` + `groupCode`）。
4. `character_relation` 插入关系（用 `charId` 连边）。
5. `timeline_era` / `timeline_event` 插入时间线（可选）。
6. 前端**无需改代码**：通用组件 `CharacterGraph.vue` / `BookTimeline.vue` 由 `bookId` 自动驱动。

> 注意：三体走独立的 `ThreeBody.vue`，新书一律复用通用组件。

## 6. 注意事项

- 改字段需**同时**改 `entity/` 与对应 `schema*.sql`。
- 逻辑删除字段 `deleted` 由 MP 自动处理，查询会默认过滤。
- `createTime / updateTime` 由 `MybatisPlusConfig` 自动填充，勿手动赋值。
