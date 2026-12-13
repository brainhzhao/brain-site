# 探古地图 · 微信小程序

基于 **TDesign 小程序组件库** 的探古地图小程序，复用 `brainzhao.site` 后端 `/api/heritage` 接口，在手机上浏览遗址坐标点并一键调起地图导航。

## 功能

- **遗址列表**：卡片式展示所有遗址，点击进入地图
- **全屏地图**：微信原生 `<map>` 组件，GCJ02 坐标系（与后端数据一致，无偏移）
- **坐标标注**：按类别（门址/石狮/角阙/建筑/玄宫/石刻/陪葬墓/参照）彩色区分
- **类别筛选**：横向标签快速筛选/隐藏某类点位
- **点位列表**：底部抽屉可收起，点击飞到对应坐标
- **点位搜索**：按名称 / 区域 / 类别本地过滤，快速定位 60+ 个坐标点
- **一键导航**：点击地图标注 → 选择「微信地图导航」→ 调起微信内置地图 → 右下角导航按钮可调起高德/百度/腾讯地图 App

## 快速开始

### 1. 安装依赖

```bash
cd heritage-miniprogram
npm install
```

### 2. 微信开发者工具打开

1. 打开**微信开发者工具**
2. 导入项目 → 目录选 `heritage-miniprogram/`
3. AppID 填自己的（或用测试号）
4. 顶部菜单 **工具 → 构建 npm**（生成 `miniprogram_npm/` 目录，TDesign 组件生效）

### 3. 配置 request 合法域名

小程序后台 → 开发管理 → 开发设置 → 服务器域名 → request 合法域名 添加：

```
https://brainzhao.site
```

> 开发阶段可在开发者工具「详情 → 本地设置」勾选**不校验合法域名**临时绕过。

### 4. 运行

编译即可在模拟器/真机预览。

## 目录结构

```
heritage-miniprogram/
├── app.js                  入口（globalData.baseUrl）
├── app.json                全局配置
├── app.wxss                全局暗色样式
├── project.config.json     项目配置（含 npm 构建设置）
├── sitemap.json
├── package.json           tdesign-miniprogram 依赖
├── utils/
│   └── api.js             后端请求封装
└── pages/
    ├── index/             遗址列表页
    │   ├── index.wxml / .wxss / .js / .json
    └── map/               地图探古页
        ├── map.wxml / .wxss / .js / .json
```

## 后端接口

| 接口 | 说明 |
|------|------|
| `GET /api/heritage/sites` | 遗址列表 |
| `GET /api/heritage/site/{id}` | 遗址详情（含中心坐标/缩放） |
| `GET /api/heritage/site/{id}/points` | 该遗址全部坐标点 |

返回统一 `{ code: 200, data: ... }` 格式。

## 坐标系说明

后端点位坐标为 **GCJ02**（火星坐标），微信小程序 `<map>` 组件及 `wx.openLocation` 均使用 GCJ02，无需额外转换。

## 导航原理

点击地图标注 → 弹出 TDesign ActionSheet → 选「微信地图导航」→ 调用 `wx.openLocation` 打开微信内置地图 → 用户点右下角「导航」按钮 → 微信弹出高德/百度/腾讯地图选择 → 调起对应 App 开始驾车导航。
