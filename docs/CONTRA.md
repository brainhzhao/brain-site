# 红白机《魂斗罗》复刻（`/contra`）

站内内置的一个**可玩的 NES 魂斗罗复刻**，纯前端实现，**不依赖后端与数据库**。

- 路由：`/contra`（`meta.immersive: true`，导航栏/页脚自动隐藏，鼠标移近顶部时浮现工具条）
- 页面：`front/src/views/Contra.vue`
- 引擎：`front/src/game/contra/`（16 个模块，约 5700 行）
- 入口：`window.__contra`（`ContraGame` 实例，调试用）

## 1. 为什么不是 Three.js

NES 魂斗罗本体是 2D 卷轴 + 伪 3D 基地关，用 Three.js 反而会失真。这里用 **Canvas 2D 像素渲染**：
内部按 **512×448**（2 倍于 NES 的 256×224）离屏绘制，再整数倍放大到全屏，配合 CRT 扫描线滤镜——比原版的颗粒更细，同时保留像素风手感。

渲染管线要点：

- `constants.js` 的 `VIEW_W/VIEW_H` 是**逻辑分辨率**（512×448），所有游戏逻辑/坐标不变。
- `Renderer.begin()` 里 `lctx.setTransform(2,0,0,2,0,0)` 把逻辑坐标 ×2 映射到内部画布，**渲染代码不用改坐标**。
- 精灵由 `PixBuf` 生成：构造时 `scale=2` 放大绘制，1px 线条自动变 2px 粗线。
- 角色有「主色/暗部/受光（`uniformHi`）」三色调 + 脸颊高光、衣褶、靴头反光，避免大色块感。
- 想继续提升：把 `PixBuf` 默认 scale 提到 3，或给瓦片函数补中间色（注意性能）。

## 2. 模块职责

| 文件 | 职责 |
|------|------|
| `game.js` | `ContraGame` 主类：状态机、固定 60Hz 步进、碰撞/伤害结算、关卡切换 |
| `constants.js` | 分辨率、重力、玩家参数、武器表、NES 调色板 |
| `levels.js` | 8 关数据：`STAGES`、`TT` 瓦片类型、`buildStage()` 把分段脚本展开成网格 |
| `sideStage.js` | 横向关：地形查询（`groundAt`/`solidAt`/`waterSurfaceAt`）、`moveEntity` 碰撞、镜头、Boss 触发 |
| `baseStage.js` | 基地关：伪 3D 投影 `project(x,z)`（`FOCAL=190`）、房间推进、炮台/核心命中判定 |
| `entities.js` | `Player` / `Enemy` / `Bullet` / `Pickup` / `Effect` / `GateBoss` / `WallBoss` / `EmperorBoss` |
| `sprites.js` `sprite.js` | 程序化像素精灵（人形 8 向瞄准 / 瓦片 / 草木雪岩等装饰）+ 贴图缓存 |
| `render.js` | 离屏画布、缩放、CRT 滤镜、三层视差背景（云/远山/中景/近景）、天气粒子 |
| `renderSide.js` `renderBase.js` | 横向关 / 基地关场景绘制（含地表点缀） |
| `renderUI.js` | HUD、标题、简报、暂停、通关、GameOver、结局 |
| `input.js` | 键盘 / 手柄（Gamepad API）/ 虚拟按键，统一成 NES 的 8 个动作 |
| `audio.js` `music.js` | WebAudio 音效合成 + 芯片音乐 BGM（标题、各关、Boss、结局） |
| `font.js` | 内置 8×8 像素字体 |

## 3. 关卡表

| # | 名称 | 模式 | 备注 |
|---|------|------|------|
| 1 | JUNGLE 丛林 | 横向 | 终点「大门」Boss（`gate`） |
| 2 | BASE 1 基地 1 | 伪 3D | 3 个房间，C 房有核心 |
| 3 | WATERFALL 瀑布 | 横向 | 多段水域，终点「墙」Boss（`wall`） |
| 4 | BASE 2 基地 2 | 伪 3D | 含 gunship |
| 5 | SNOW FIELD 雪原 | 横向 | 终点「墙」Boss（`wall`） |
| 6 | BASE 3 基地 3 | 伪 3D | 核心 50 HP |
| 7 | FINAL BASE 最终基地 | 伪 3D | 核心 60 HP |
| 8 | ALIEN'S LAIR 异形巢穴 | 横向 | 最终 Boss「天皇」（`emperor`，120 HP，4 阶段） |

横向关地形用「分段脚本」描述（`g(len, top)` 地面 / `pit(len)` 深坑 / `water(len, top)` 水域），
`buildGrid()` 在运行时展开成 `GRID_H=14` 行的瓦片网格（`TILE=16`）。改地形只改 `levels.js`。

## 4. 操作

| 键 | 作用 |
|----|------|
| ← → / A D | 移动 |
| ↑ / W | 向上瞄准（站定时正上方，移动中斜上 45°） |
| ↓ / S | 卧倒 / 下瞄（站定时正下方，移动中斜下 45°） |
| K / X / L | 跳跃（水中上浮） |
| J / Z / 空格 | 射击（方向跟随瞄准） |
| Enter | 开始 / 暂停 |
| Esc / Shift | 暂停 / 选择 |

**瞄准是 8 向的**：`player.aim` 取值 `-2 正上 / -1 斜上 / 0 平射 / 1 斜下 / 2 正下`，
子弹/散弹/激光的方向都由它决定（见 `entities.js: playerShoot`）。

支持 **Gamepad 手柄**与移动端**虚拟手柄**（触屏 d-pad + A/B）。

**秘技**：任意时刻输入 ↑↑↓↓←→←→ B A（科乐美秘技）→ 生命直接补到 30（原版彩蛋）。
武器：S 散弹、M 连发、F 火球、L 激光、R 加速、B 护罩（胶囊道具，打飞行「鹞子」掉落）。

## 5. 调试

页面暴露 `window.__contra`：

```js
__contra.startGame(0)        // 直接从第 1 关开始
__contra.press('right', true) // 虚拟按键
__contra.player / .side / .base / .boss / .score / .lives
__contra.turbo = true        // 连发
__contra.autoFire = true
```

最高分存在 `localStorage['contra_hiscore']`。

## 6. 场景与角色建模

全部素材都是**程序化像素绘制**（`sprite.js` 的 `PixBuf`），没有任何图片资源。

- **角色**：`humanoid()` 生成 16×24 人形，姿态（stand / run0-3 / jump / fall / prone / swim / die）× 瞄准方向（8 向）组合出 25 个 key，
  见 `sprites.js: POSES`。兵种外观通过配色与附加件区分：
  | 兵种 | 外观 |
  |------|------|
  | 步兵 soldier | 绿军装 + 钢盔 |
  | 侦察兵 scout | 暗红紧身衣 + 黄头巾 |
  | 跳跃兵 jumper | 钢甲 + 喷射背包（`pack: 'jet'`） |
  | 炮手 shooter | 深蓝制服 + 钢盔 + 机枪（`gunType: 'mg'`） |
- **场景纵深层**（`render.js: drawParallax`）：云(0.08) → 远山(0.14) → 中景(0.32，大树/松林/肉柱) → 近景(0.55，棕榈/灌木/岩石/异形卵)。
- **地表点缀**（`renderSide.js: drawSurfaceDeco`）：按列做确定性伪随机（`Math.imul(c, 2654435761)`），
  丛林铺草丛/灌木/岩石，雪原铺雪堆，异形关铺肉卵与尖刺。**不要改成 `Math.random()`**，否则每帧抖动。
- **天气粒子**（`render.js: drawWeather`，由 `stage.weather` 决定）：`snow` 雪原飘雪、`firefly` 丛林萤火、`mist` 瀑布水雾、`spore` 异形孢子。
- **地表美术**：瓦片纹理在 `sprite.js` 的 `tileJungleGround/tileJungleDirt/tileSnow/tileAlien/tileMetal`；
  改纹理只需改这些函数，不用动关卡数据。

## 7. 改动注意

- **改完必须 `npm run build`**（Golden Rule #5），否则线上不生效。
- 不要往这里接后端接口 / 数据库；关卡数据一律写在 `levels.js`。
- 水域在 `buildGrid()` 里会额外铺一层「水底」，保证浮起后与岸边落差 ≤ 32px，
  否则玩家从水里走不上岸（这个坑踩过一次）。
- `moveEntity()` 的自动攀登条件必须包含 `e.inWater`：玩家在水里 `onGround=false`，
  漏掉就会「游到岸边却爬不上岸」（2026-09 修过一次）。
