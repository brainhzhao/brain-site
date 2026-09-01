-- =======================================
-- 个人博客系统 - 数据库初始化脚本
-- =======================================

CREATE DATABASE IF NOT EXISTS `blog` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `blog`;

-- 文章表
DROP TABLE IF EXISTS `article`;
CREATE TABLE `article` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `title` VARCHAR(200) NOT NULL COMMENT '标题',
    `summary` VARCHAR(500) DEFAULT '' COMMENT '摘要',
    `content` LONGTEXT COMMENT '内容(Markdown)',
    `cover_image` VARCHAR(500) DEFAULT '' COMMENT '封面图片URL',
    `category` VARCHAR(100) DEFAULT '' COMMENT '分类',
    `tags` VARCHAR(500) DEFAULT '' COMMENT '标签(逗号分隔)',
    `view_count` INT DEFAULT 0 COMMENT '浏览次数',
    `like_count` INT DEFAULT 0 COMMENT '点赞数',
    `status` TINYINT DEFAULT 1 COMMENT '状态: 0-草稿 1-已发布',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除: 0-未删除 1-已删除',
    PRIMARY KEY (`id`),
    KEY `idx_category` (`category`),
    KEY `idx_status` (`status`),
    KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章表';

-- 个人信息表
DROP TABLE IF EXISTS `profile`;
CREATE TABLE `profile` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `name` VARCHAR(100) NOT NULL COMMENT '姓名',
    `avatar` VARCHAR(500) DEFAULT '' COMMENT '头像URL',
    `title` VARCHAR(200) DEFAULT '' COMMENT '职位/头衔',
    `bio` TEXT COMMENT '个人简介',
    `email` VARCHAR(200) DEFAULT '' COMMENT '邮箱',
    `github` VARCHAR(200) DEFAULT '' COMMENT 'GitHub地址',
    `skills` TEXT COMMENT '技能(JSON格式)',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='个人信息表';

-- 分类表
DROP TABLE IF EXISTS `category`;
CREATE TABLE `category` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `name` VARCHAR(100) NOT NULL COMMENT '分类名称',
    `description` VARCHAR(500) DEFAULT '' COMMENT '分类描述',
    `sort_order` INT DEFAULT 0 COMMENT '排序',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='分类表';

-- =======================================
-- 初始化数据
-- =======================================

-- 初始化个人信息
INSERT INTO `profile` (`name`, `avatar`, `title`, `bio`, `email`, `github`, `skills`) VALUES
('Brain', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Brain', '全栈开发工程师', 
'热爱技术，专注于 Web 全栈开发。拥有多年开发经验，擅长 Java、Vue、React 等技术栈。喜欢探索新技术，热衷于分享技术心得和生活感悟。', 
'brain@example.com', 'https://github.com/brain', 
'["Java", "Spring Boot", "Vue.js", "React", "MySQL", "Redis", "Docker", "Kubernetes", "TypeScript", "Python"]');

-- 初始化分类
INSERT INTO `category` (`name`, `description`, `sort_order`) VALUES
('技术笔记', '编程技术与开发经验总结', 1),
('架构设计', '系统架构与设计模式', 2),
('前端开发', '前端技术与框架', 3),
('后端开发', '后端技术与中间件', 4),
('DevOps', '运维部署与CI/CD', 5),
('生活随笔', '生活感悟与思考', 6);

-- 初始化文章
INSERT INTO `article` (`title`, `summary`, `content`, `cover_image`, `category`, `tags`, `view_count`, `like_count`, `status`) VALUES

('Vue3 Composition API 深度解析', 
'深入分析 Vue3 Composition API 的设计思想、核心概念和最佳实践，帮助你从 Options API 平滑过渡到 Composition API。',
'# Vue3 Composition API 深度解析\n\n## 前言\n\nVue3 引入了 Composition API，这是一种全新的组件逻辑组织方式。相比 Options API，它提供了更灵活的代码组织和更好的 TypeScript 支持。\n\n## 核心概念\n\n### ref 和 reactive\n\n```javascript\nimport { ref, reactive } from \"vue\"\n\n// ref 用于基本类型\nconst count = ref(0)\n\n// reactive 用于对象\nconst state = reactive({\n  name: \"Brain\",\n  age: 25\n})\n```\n\n### computed 计算属性\n\n```javascript\nimport { computed } from \"vue\"\n\nconst doubleCount = computed(() => count.value * 2)\n```\n\n### watch 侦听器\n\n```javascript\nimport { watch, watchEffect } from \"vue\"\n\nwatch(count, (newVal, oldVal) => {\n  console.log(`count changed: ${oldVal} -> ${newVal}`)\n})\n\nwatchEffect(() => {\n  console.log(`count is: ${count.value}`)\n})\n```\n\n## 组合式函数（Composables）\n\n组合式函数是 Composition API 最强大的特性之一，它允许我们将有状态的逻辑提取到独立的函数中：\n\n```javascript\n// useCounter.js\nexport function useCounter(initialValue = 0) {\n  const count = ref(initialValue)\n  const increment = () => count.value++\n  const decrement = () => count.value--\n  return { count, increment, decrement }\n}\n```\n\n## 最佳实践\n\n1. 按功能组织代码，而非按选项类型\n2. 使用组合式函数复用逻辑\n3. 善用 `toRefs` 解构 reactive 对象\n4. 利用 `<script setup>` 语法糖简化代码\n\n## 总结\n\nComposition API 是 Vue3 的核心特性，它让代码组织更加灵活，逻辑复用更加优雅。掌握它将大大提升你的 Vue 开发效率。',
'https://picsum.photos/seed/vue3/800/400', '前端开发', 'Vue3,Composition API,前端', 256, 42, 1),

('Spring Boot 微服务架构实战', 
'从零搭建基于 Spring Boot 的微服务架构，涵盖服务注册发现、配置中心、网关、熔断降级等核心组件。',
'# Spring Boot 微服务架构实战\n\n## 架构概览\n\n微服务架构是当前主流的分布式系统架构风格，Spring Boot + Spring Cloud 是 Java 生态中最成熟的微服务解决方案。\n\n## 核心组件\n\n### 1. 服务注册与发现 (Nacos)\n\n```yaml\nspring:\n  cloud:\n    nacos:\n      discovery:\n        server-addr: localhost:8848\n```\n\n### 2. 配置中心\n\n统一管理所有微服务的配置，支持热更新。\n\n### 3. API 网关 (Spring Cloud Gateway)\n\n```yaml\nspring:\n  cloud:\n    gateway:\n      routes:\n        - id: user-service\n          uri: lb://user-service\n          predicates:\n            - Path=/api/user/**\n```\n\n### 4. 熔断降级 (Sentinel)\n\n保护系统在高并发、依赖故障等场景下的稳定性。\n\n## 实战建议\n\n- 合理划分服务边界\n- 做好链路追踪\n- 统一异常处理\n- 完善监控告警\n\n## 总结\n\n微服务架构并非银弹，选择合适的场景才是关键。',
'https://picsum.photos/seed/springboot/800/400', '后端开发', 'Spring Boot,微服务,Java', 189, 35, 1),

('Docker 容器化部署最佳实践', 
'全面介绍 Docker 容器化部署的最佳实践，包括 Dockerfile 编写、镜像优化、docker-compose 编排等。',
'# Docker 容器化部署最佳实践\n\n## 为什么要用 Docker？\n\n- 环境一致性\n- 快速部署\n- 资源隔离\n- 易于扩展\n\n## Dockerfile 最佳实践\n\n### 多阶段构建\n\n```dockerfile\n# 构建阶段\nFROM maven:3.8-jdk-8 AS builder\nWORKDIR /app\nCOPY pom.xml .\nRUN mvn dependency:go-offline\nCOPY src ./src\nRUN mvn package -DskipTests\n\n# 运行阶段\nFROM openjdk:8-jre-alpine\nCOPY --from=builder /app/target/*.jar app.jar\nEXPOSE 8080\nENTRYPOINT [\"java\", \"-jar\", \"app.jar\"]\n```\n\n### 镜像优化技巧\n\n1. 使用 Alpine 基础镜像\n2. 合并 RUN 指令\n3. 利用构建缓存\n4. 使用 .dockerignore\n\n## Docker Compose\n\n```yaml\nversion: \"3.8\"\nservices:\n  app:\n    build: .\n    ports:\n      - \"8080:8080\"\n    depends_on:\n      - mysql\n  mysql:\n    image: mysql:8.0\n    environment:\n      MYSQL_ROOT_PASSWORD: root123\n```\n\n## 总结\n\n容器化是现代应用部署的标配，掌握 Docker 让你的部署更加优雅。',
'https://picsum.photos/seed/docker/800/400', 'DevOps', 'Docker,容器化,部署', 312, 56, 1),

('深入理解 MySQL 索引优化', 
'从 B+Tree 原理出发，深入分析 MySQL 索引的工作机制，总结索引优化的核心策略和常见陷阱。',
'# 深入理解 MySQL 索引优化\n\n## B+Tree 索引原理\n\nMySQL InnoDB 存储引擎使用 B+Tree 作为索引的数据结构。\n\n### 特点\n\n- 所有数据都在叶子节点\n- 叶子节点之间有双向指针\n- 非叶子节点只存储索引键\n\n## 索引类型\n\n1. **聚簇索引**：数据按主键顺序存储\n2. **二级索引**：叶子节点存储主键值\n3. **覆盖索引**：索引包含查询所需的所有列\n4. **联合索引**：多列组合索引\n\n## 优化策略\n\n### 最左前缀原则\n\n```sql\n-- 联合索引 (a, b, c)\nSELECT * FROM t WHERE a = 1 AND b = 2;  -- 命中\nSELECT * FROM t WHERE b = 2 AND c = 3;  -- 不命中\n```\n\n### 避免索引失效\n\n- 不在索引列上做函数运算\n- 避免隐式类型转换\n- LIKE 以 % 开头不走索引\n- OR 条件需要所有列都有索引\n\n## EXPLAIN 分析\n\n```sql\nEXPLAIN SELECT * FROM article WHERE category = \"技术\" ORDER BY create_time DESC;\n```\n\n关注 type、key、rows、Extra 字段。\n\n## 总结\n\n索引优化是数据库性能调优的关键，理解原理才能做出正确的决策。',
'https://picsum.photos/seed/mysql/800/400', '后端开发', 'MySQL,索引,性能优化', 278, 48, 1),

('用 TypeScript 构建类型安全的应用', 
'介绍 TypeScript 的高级类型系统，包括泛型、条件类型、映射类型等，帮助你构建更健壮的应用。',
'# 用 TypeScript 构建类型安全的应用\n\n## 为什么选择 TypeScript？\n\n- 编译时类型检查\n- 更好的 IDE 支持\n- 更易维护的代码\n- 减少运行时错误\n\n## 高级类型\n\n### 泛型\n\n```typescript\nfunction identity<T>(arg: T): T {\n  return arg;\n}\n\ninterface ApiResponse<T> {\n  code: number;\n  data: T;\n  message: string;\n}\n```\n\n### 条件类型\n\n```typescript\ntype IsString<T> = T extends string ? true : false;\ntype A = IsString<string>; // true\ntype B = IsString<number>; // false\n```\n\n### 映射类型\n\n```typescript\ntype Readonly<T> = {\n  readonly [P in keyof T]: T[P];\n};\n\ntype Partial<T> = {\n  [P in keyof T]?: T[P];\n};\n```\n\n## 实用工具类型\n\n- `Pick<T, K>` - 选取部分属性\n- `Omit<T, K>` - 排除部分属性\n- `Record<K, T>` - 构造对象类型\n- `Exclude<T, U>` - 排除联合类型成员\n\n## 最佳实践\n\n1. 尽量避免使用 `any`\n2. 善用 `unknown` 替代 `any`\n3. 使用严格模式\n4. 为 API 响应定义完整类型\n\n## 总结\n\nTypeScript 让 JavaScript 开发变得更加可靠和高效，是大型项目的不二选择。',
'https://picsum.photos/seed/typescript/800/400', '前端开发', 'TypeScript,类型系统,前端', 195, 38, 1),

('程序员的自我修养：关于成长的思考', 
'分享作为程序员的成长心得，包括技术学习方法、职业规划、工作与生活的平衡。',
'# 程序员的自我修养：关于成长的思考\n\n## 技术学习\n\n### 建立知识体系\n\n学习技术不能只停留在 API 层面，要理解背后的原理：\n\n- **知其然更知其所以然**\n- **深度优先，广度为辅**\n- **实践出真知**\n\n### 学习方法\n\n1. 官方文档是最好的教材\n2. 源码阅读培养深度思维\n3. 项目实战是最好的练习\n4. 写博客总结加深理解\n\n## 职业规划\n\n### 技术路线 vs 管理路线\n\n这不是一个非此即彼的选择。无论选择哪条路线，技术基础都是根本。\n\n### 持续精进\n\n- 每天保持学习\n- 参与开源项目\n- 关注技术趋势\n- 培养解决问题的能力\n\n## 工作与生活\n\n### 保持健康\n\n- 规律作息\n- 适当运动\n- 保护眼睛和颈椎\n\n### 培养兴趣\n\n代码之外的世界同样精彩，保持对生活的热爱。\n\n## 总结\n\n技术只是工具，解决问题才是目的。保持好奇心，享受编程的乐趣。',
'https://picsum.photos/seed/growth/800/400', '生活随笔', '成长,思考,程序员', 423, 87, 1);
