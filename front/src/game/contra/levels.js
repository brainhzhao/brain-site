/**
 * 关卡数据 —— 8 关，还原 NES 版结构：
 *   第 1/3/5/8 关：横向卷轴
 *   第 2/4/6/7 关：伪 3D 基地（向内推进的房间）
 *
 * 横向关卡用「分段脚本」描述地形（每段 = 若干列 16px），运行时展开成瓦片网格。
 */

import { VIEW_H, HUD_H, STAGE_MODE } from './constants.js'


export const TILE = 16
export const GRID_H = Math.ceil((VIEW_H - HUD_H) / TILE)  // 14 行

/** 瓦片类型 */
export const TT = {
  EMPTY: 0,
  GROUND: 1,    // 土/草表面
  DIRT: 2,      // 内部土
  ROCK: 3,
  WATER: 4,
  METAL: 5,
  SNOW: 6,
  ICE: 7,
  FLESH: 8,     // 异形巢穴
  BRIDGE: 9,    // 桥面（单向）
}

/** 表面瓦片 → 内部瓦片 */
const FILL_OF = {
  [TT.GROUND]: TT.DIRT,
  [TT.ROCK]: TT.ROCK,
  [TT.METAL]: TT.METAL,
  [TT.SNOW]: TT.DIRT,
  [TT.ICE]: TT.ICE,
  [TT.FLESH]: TT.FLESH,
  [TT.BRIDGE]: TT.BRIDGE,
}

/* ============================================================
   分段脚本辅助
   ============================================================ */

/** 地面段：len 列，顶面 y=top（px） */
const g = (len, top, tile = TT.GROUND, kill = false) => ({ len, top, tile, kill })
/** 深坑（致死或落水）：len 列，无地面 */
const pit = (len) => ({ len, top: null, tile: TT.EMPTY, kill: true })
/** 水面：len 列，水面 y=top，可游泳 */
const water = (len, top) => ({ len, top, tile: TT.WATER, kill: false, swim: true })

/** 把分段脚本展开成瓦片网格 */
function buildGrid(segments, platforms = []) {
  let cols = 0
  for (const s of segments) cols += s.len
  const grid = new Uint8Array(cols * GRID_H)
  const colMeta = new Array(cols)   // 每列：{ top, kill, swim }
  let c = 0
  for (const s of segments) {
    for (let i = 0; i < s.len; i++, c++) {
      colMeta[c] = { top: s.top, kill: !!s.kill, swim: !!s.swim }
      if (s.top === null) continue
      if (s.swim) {
        // 水域：水面以下注水，并在水面下方 L 处铺一层「水底」，
        // 保证玩家浮起后与岸边的落差 ≤ 32px（两格），走上岸不会卡住。
        let bottom = s.top + 48
        for (const nb of [colMeta[c - 1], colMeta[c + 1]]) {
          if (nb && nb.top != null && !nb.swim) bottom = Math.min(bottom, nb.top + 32)
        }
        bottom = Math.min(bottom, VIEW_H - TILE)
        const surfRow = Math.max(0, Math.floor((s.top - HUD_H) / TILE))
        let botRow = Math.min(GRID_H - 1, Math.floor((bottom - HUD_H) / TILE))
        if (botRow <= surfRow) botRow = Math.min(GRID_H - 1, surfRow + 1)
        const bedTile = TT.DIRT
        for (let r = surfRow; r < botRow; r++) grid[r * cols + c] = TT.WATER
        for (let r = botRow; r < GRID_H; r++) {
          grid[r * cols + c] = r === botRow ? bedTile : (FILL_OF[bedTile] ?? TT.DIRT)
        }
        continue
      }
      const topRow = Math.floor((s.top - HUD_H) / TILE)
      const fill = FILL_OF[s.tile] ?? TT.DIRT
      for (let r = Math.max(0, topRow); r < GRID_H; r++) {
        grid[r * cols + c] = r === topRow ? s.tile : fill
      }
    }
  }
  // 浮动平台（单向）
  for (const p of platforms) {
    const c0 = Math.floor(p.x / TILE)
    const c1 = Math.ceil((p.x + p.w) / TILE)
    const r = Math.floor((p.y - HUD_H) / TILE)
    if (r < 0 || r >= GRID_H) continue
    for (let cc = c0; cc < c1 && cc < cols; cc++) {
      // 单向平台用 BRIDGE 标记（不覆盖已有实心）
      if (grid[r * cols + cc] === TT.EMPTY) grid[r * cols + cc] = TT.BRIDGE
    }
  }
  return { grid, cols, rows: GRID_H, colMeta, widthPx: cols * TILE }
}

/* ============================================================
   第 1 关：丛林（横向）
   ============================================================ */
const S1_SEG = [
  g(26, 184),                       // 开局平地
  g(6, 176), g(6, 168), g(8, 168),  // 缓坡台阶
  g(10, 184),
  pit(3),                           // 小坑（可跳过）
  g(14, 180),
  g(4, 172), g(4, 164), g(10, 164),
  g(8, 172), g(12, 184),
  pit(4),
  g(20, 184),                       // 桥前区
  water(12, 192),                   // 水域（可游泳通过）
  g(24, 184),
  g(6, 176), g(6, 168), g(12, 168),
  g(10, 184),
  pit(4),
  g(18, 180),
  g(8, 172), g(16, 172),            // 高地：敌兵据点
  g(10, 184),
  water(10, 192),
  g(30, 184),                       // 通往基地大门
]

const S1_PLATFORMS = [
  { x: 430, y: 132, w: 64 },
  { x: 560, y: 108, w: 48 },
  { x: 900, y: 140, w: 80 },
  { x: 1040, y: 116, w: 48 },
  { x: 1520, y: 136, w: 96 },
  { x: 1700, y: 112, w: 64 },
  { x: 2180, y: 132, w: 80 },
  { x: 2360, y: 108, w: 96 },
]

/* ============================================================
   第 3 关：瀑布（横向）
   ============================================================ */
const S3_SEG = [
  g(22, 192),
  water(10, 200),
  g(16, 184),
  g(4, 168), g(4, 152), g(8, 152),
  g(10, 176),
  water(16, 200),                  // 瀑布下的深水区
  g(8, 168), g(8, 152), g(8, 136), g(12, 136),
  g(10, 168),
  pit(4),
  g(16, 184),
  water(14, 200),
  g(20, 176),
  g(6, 160), g(6, 144), g(14, 144),
  g(10, 184),
  water(18, 200),
  g(26, 184),
]

const S3_PLATFORMS = [
  { x: 380, y: 128, w: 64 },
  { x: 520, y: 104, w: 48 },
  { x: 860, y: 120, w: 80 },
  { x: 1000, y: 96, w: 48 },
  { x: 1480, y: 124, w: 96 },
  { x: 1660, y: 100, w: 64 },
  { x: 2100, y: 128, w: 80 },
  { x: 2280, y: 104, w: 96 },
]

/* ============================================================
   第 5 关：雪原 / 战场（横向）
   ============================================================ */
const S5_SEG = [
  g(24, 184, TT.SNOW),
  g(6, 168, TT.SNOW), g(6, 152, TT.SNOW), g(10, 152, TT.SNOW),
  g(12, 184, TT.SNOW),
  pit(4),
  g(16, 176, TT.SNOW),
  g(8, 152, TT.SNOW, false), g(14, 152, TT.SNOW),
  g(10, 184, TT.SNOW),
  water(12, 196, TT.SNOW),
  g(20, 184, TT.SNOW),
  g(6, 168), g(6, 152), g(6, 136), g(12, 136),
  g(12, 176),
  pit(4),
  g(14, 176),
  g(8, 152), g(14, 152),
  g(10, 184),
  water(14, 196),
  g(28, 184, TT.SNOW),
]

const S5_PLATFORMS = [
  { x: 420, y: 128, w: 64 },
  { x: 580, y: 104, w: 48 },
  { x: 900, y: 116, w: 80 },
  { x: 1060, y: 92, w: 48 },
  { x: 1560, y: 124, w: 96 },
  { x: 1740, y: 100, w: 64 },
  { x: 2200, y: 124, w: 80 },
  { x: 2380, y: 100, w: 96 },
]

/* ============================================================
   第 8 关：异形巢穴（横向 + 最终 Boss）
   ============================================================ */
const S8_SEG = [
  g(20, 184, TT.FLESH),
  g(6, 168, TT.FLESH), g(10, 152, TT.FLESH),
  g(12, 184, TT.FLESH),
  pit(4),
  g(18, 176, TT.FLESH),
  g(6, 160, TT.FLESH), g(14, 144, TT.FLESH),
  g(10, 184, TT.FLESH),
  water(14, 196),
  g(22, 184, TT.FLESH),
  g(8, 152, TT.FLESH), g(16, 152, TT.FLESH),
  g(14, 184, TT.FLESH),
  g(40, 184, TT.FLESH),   // Boss 战场
]

const S8_PLATFORMS = [
  { x: 460, y: 124, w: 64 },
  { x: 620, y: 100, w: 48 },
  { x: 980, y: 116, w: 80 },
  { x: 1140, y: 92, w: 48 },
  { x: 2400, y: 128, w: 80 },
  { x: 2600, y: 104, w: 80 },
]

/* ============================================================
   基地关（伪 3D）：房间配置
   ============================================================ */
function baseRoom(name, turrets, opt = {}) {
  return {
    name,
    turrets,
    core: opt.core ?? null,       // { x, z, hp } 需要摧毁的核心
    hatch: opt.hatch ?? true,     // 清空后开启的通道
    gratings: opt.gratings ?? [],
  }
}

/** 炮台：{ x: -160..160, z: 深度, dir, type } */
const t = (x, z, type = 'turret', dir = 2) => ({ x, z, type, dir })

/* ============================================================
   关卡总表
   ============================================================ */
export const STAGES = [
  /* ---------- 1: 丛林 ---------- */
  {
    id: 1, name: 'JUNGLE', cnName: '丛林', mode: STAGE_MODE.SIDE,
    theme: 'jungle',
    sky: { top: '#0000a8', mid: '#3cbcfc', bot: '#78d878', stars: false, clouds: true },
    bg: 'jungle',
    weather: 'firefly',
    segments: S1_SEG, platforms: S1_PLATFORMS,
    bossAtEnd: 'gate',
    waves: [
      { x: 180, spawns: [{ t: 'soldier', x: 300, from: 'right' }, { t: 'soldier', x: 340, from: 'right' }] },
      { x: 420, spawns: [{ t: 'scout', x: 520, from: 'right' }, { t: 'soldier', x: 268, from: 'left' }] },
      { x: 700, spawns: [{ t: 'soldier', x: 800, from: 'right' }, { t: 'jumper', x: 820, from: 'right' }] },
      { x: 1000, spawns: [{ t: 'soldier', x: 1100, from: 'right' }, { t: 'scout', x: 240, from: 'left' }] },
      { x: 1250, spawns: [{ t: 'shooter', x: 1340, prone: true }, { t: 'soldier', x: 1300, from: 'right' }] },
      { x: 1500, spawns: [{ t: 'scout', x: 1600, from: 'right' }, { t: 'scout', x: 1640, from: 'right' }, { t: 'soldier', x: 250, from: 'left' }] },
      { x: 1800, spawns: [{ t: 'soldier', x: 1900, from: 'right' }, { t: 'jumper', x: 1920, from: 'right' }, { t: 'soldier', x: 1880, from: 'right' }] },
      { x: 2100, spawns: [{ t: 'shooter', x: 2200 }, { t: 'scout', x: 2240, from: 'right' }] },
      { x: 2400, spawns: [{ t: 'soldier', x: 2500, from: 'right' }, { t: 'soldier', x: 2540, from: 'right' }, { t: 'jumper', x: 2480, from: 'right' }] },
      { x: 2700, spawns: [{ t: 'scout', x: 2800, from: 'right' }, { t: 'soldier', x: 260, from: 'left' }] },
      { x: 3000, spawns: [{ t: 'shooter', x: 3100 }, { t: 'shooter', x: 3160, prone: true }, { t: 'scout', x: 3120, from: 'right' }] },
      { x: 3250, spawns: [{ t: 'soldier', x: 3350, from: 'right' }, { t: 'jumper', x: 3370, from: 'right' }, { t: 'soldier', x: 3330, from: 'right' }, { t: 'scout', x: 258, from: 'left' }] },
    ],
    pickups: [
      { x: 660, y: 100, kind: 'capsule', weapon: 'spread' },
      { x: 1420, y: 100, kind: 'capsule', weapon: 'machine' },
      { x: 2050, y: 100, kind: 'capsule', weapon: 'fire' },
      { x: 2900, y: 100, kind: 'capsule', weapon: 'laser' },
    ],
  },

  /* ---------- 2: 基地 1（伪 3D） ---------- */
  {
    id: 2, name: 'BASE 1', cnName: '基地 1', mode: STAGE_MODE.BASE,
    theme: 'base',
    sky: { top: '#000000', mid: '#1c1c3c', bot: '#3c3c64', stars: false },
    bg: 'base',
    rooms: [
      baseRoom('A', [t(-120, 120), t(120, 120), t(-60, 190), t(60, 190)]),
      baseRoom('B', [t(-140, 100), t(140, 100), t(0, 170), t(-90, 230), t(90, 230)]),
      baseRoom('C', [t(-150, 90), t(150, 90), t(-70, 150), t(70, 150), t(0, 220)], { core: { x: 0, z: 300, hp: 30 } }),
    ],
  },

  /* ---------- 3: 瀑布 ---------- */
  {
    id: 3, name: 'WATERFALL', cnName: '瀑布', mode: STAGE_MODE.SIDE,
    theme: 'waterfall',
    sky: { top: '#0000a8', mid: '#3cbcfc', bot: '#a8e0fc', stars: false, clouds: true },
    bg: 'waterfall',
    weather: 'mist',
    segments: S3_SEG, platforms: S3_PLATFORMS,
    bossAtEnd: 'wall',
    waves: [
      { x: 160, spawns: [{ t: 'soldier', x: 280, from: 'right' }, { t: 'scout', x: 320, from: 'right' }] },
      { x: 400, spawns: [{ t: 'jumper', x: 520, from: 'right' }, { t: 'soldier', x: 540, from: 'right' }] },
      { x: 640, spawns: [{ t: 'scout', x: 760, from: 'right' }, { t: 'soldier', x: 250, from: 'left' }] },
      { x: 900, spawns: [{ t: 'shooter', x: 1010 }, { t: 'soldier', x: 1040, from: 'right' }] },
      { x: 1150, spawns: [{ t: 'soldier', x: 1260, from: 'right' }, { t: 'jumper', x: 1280, from: 'right' }, { t: 'scout', x: 1240, from: 'right' }] },
      { x: 1450, spawns: [{ t: 'scout', x: 1560, from: 'right' }, { t: 'scout', x: 1600, from: 'right' }] },
      { x: 1700, spawns: [{ t: 'shooter', x: 1810, prone: true }, { t: 'soldier', x: 1840, from: 'right' }, { t: 'jumper', x: 1820, from: 'right' }] },
      { x: 2000, spawns: [{ t: 'soldier', x: 2110, from: 'right' }, { t: 'soldier', x: 2150, from: 'right' }, { t: 'scout', x: 245, from: 'left' }] },
      { x: 2300, spawns: [{ t: 'jumper', x: 2410, from: 'right' }, { t: 'jumper', x: 2450, from: 'right' }, { t: 'soldier', x: 2430, from: 'right' }] },
      { x: 2600, spawns: [{ t: 'shooter', x: 2710 }, { t: 'shooter', x: 2770, prone: true }, { t: 'scout', x: 2730, from: 'right' }] },
      { x: 2900, spawns: [{ t: 'soldier', x: 3010, from: 'right' }, { t: 'jumper', x: 3030, from: 'right' }, { t: 'soldier', x: 2990, from: 'right' }] },
    ],
    pickups: [
      { x: 560, y: 96, kind: 'capsule', weapon: 'machine' },
      { x: 1300, y: 96, kind: 'capsule', weapon: 'spread' },
      { x: 1950, y: 96, kind: 'capsule', weapon: 'laser' },
      { x: 2800, y: 96, kind: 'capsule', weapon: 'fire' },
    ],
  },

  /* ---------- 4: 基地 2 ---------- */
  {
    id: 4, name: 'BASE 2', cnName: '基地 2', mode: STAGE_MODE.BASE,
    theme: 'base',
    sky: { top: '#000000', mid: '#201040', bot: '#4c2c6c', stars: false },
    bg: 'base',
    rooms: [
      baseRoom('A', [t(-130, 110), t(130, 110), t(-50, 180), t(50, 180), t(0, 240), 'gunship']),
      baseRoom('B', [t(-150, 90), t(150, 90), t(-80, 160), t(80, 160), t(-30, 220), t(30, 220)]),
      baseRoom('C', [t(-140, 100), t(140, 100), t(-60, 170), t(60, 170), t(0, 60)], { core: { x: 0, z: 300, hp: 40 } }),
    ],
  },

  /* ---------- 5: 雪原 ---------- */
  {
    id: 5, name: 'SNOW FIELD', cnName: '雪原', mode: STAGE_MODE.SIDE,
    theme: 'snow',
    sky: { top: '#000040', mid: '#0058a8', bot: '#a8d8f8', stars: true, moon: true, clouds: true },
    bg: 'snow',
    weather: 'snow',
    segments: S5_SEG, platforms: S5_PLATFORMS,
    bossAtEnd: 'wall',
    waves: [
      { x: 160, spawns: [{ t: 'soldier', x: 280, from: 'right' }, { t: 'soldier', x: 320, from: 'right' }, { t: 'scout', x: 300, from: 'right' }] },
      { x: 420, spawns: [{ t: 'jumper', x: 540, from: 'right' }, { t: 'shooter', x: 560 }] },
      { x: 700, spawns: [{ t: 'scout', x: 820, from: 'right' }, { t: 'scout', x: 860, from: 'right' }, { t: 'soldier', x: 250, from: 'left' }] },
      { x: 980, spawns: [{ t: 'soldier', x: 1100, from: 'right' }, { t: 'jumper', x: 1120, from: 'right' }, { t: 'soldier', x: 1080, from: 'right' }] },
      { x: 1250, spawns: [{ t: 'shooter', x: 1360, prone: true }, { t: 'scout', x: 1380, from: 'right' }, { t: 'soldier', x: 1340, from: 'right' }] },
      { x: 1550, spawns: [{ t: 'jumper', x: 1660, from: 'right' }, { t: 'jumper', x: 1700, from: 'right' }, { t: 'scout', x: 1680, from: 'right' }] },
      { x: 1850, spawns: [{ t: 'soldier', x: 1960, from: 'right' }, { t: 'soldier', x: 2000, from: 'right' }, { t: 'shooter', x: 1980 }] },
      { x: 2150, spawns: [{ t: 'scout', x: 2260, from: 'right' }, { t: 'scout', x: 2300, from: 'right' }, { t: 'jumper', x: 2280, from: 'right' }] },
      { x: 2450, spawns: [{ t: 'shooter', x: 2560, prone: true }, { t: 'shooter', x: 2620 }, { t: 'soldier', x: 2590, from: 'right' }] },
      { x: 2750, spawns: [{ t: 'soldier', x: 2860, from: 'right' }, { t: 'jumper', x: 2880, from: 'right' }, { t: 'scout', x: 2840, from: 'right' }, { t: 'soldier', x: 255, from: 'left' }] },
      { x: 3050, spawns: [{ t: 'soldier', x: 3160, from: 'right' }, { t: 'soldier', x: 3200, from: 'right' }, { t: 'jumper', x: 3180, from: 'right' }] },
    ],
    pickups: [
      { x: 620, y: 96, kind: 'capsule', weapon: 'spread' },
      { x: 1400, y: 96, kind: 'capsule', weapon: 'laser' },
      { x: 2100, y: 96, kind: 'capsule', weapon: 'machine' },
      { x: 2900, y: 96, kind: 'capsule', weapon: 'rapid' },
    ],
  },

  /* ---------- 6: 基地 3 ---------- */
  {
    id: 6, name: 'BASE 3', cnName: '基地 3', mode: STAGE_MODE.BASE,
    theme: 'base',
    sky: { top: '#000000', mid: '#101030', bot: '#2c2c54', stars: false },
    bg: 'base',
    rooms: [
      baseRoom('A', [t(-140, 100), t(140, 100), t(-70, 170), t(70, 170), t(0, 230)]),
      baseRoom('B', [t(-150, 80), t(150, 80), t(-100, 140), t(100, 140), t(-40, 200), t(40, 200)]),
      baseRoom('C', [t(-120, 110), t(120, 110), t(-60, 160), t(60, 160), t(0, 220)], { core: { x: 0, z: 300, hp: 50 } }),
    ],
  },

  /* ---------- 7: 基地 4（最终基地） ---------- */
  {
    id: 7, name: 'FINAL BASE', cnName: '最终基地', mode: STAGE_MODE.BASE,
    theme: 'alienbase',
    sky: { top: '#100020', mid: '#401060', bot: '#702090', stars: true },
    bg: 'base',
    rooms: [
      baseRoom('A', [t(-140, 90), t(140, 90), t(-80, 150), t(80, 150), t(0, 210), 'gunship']),
      baseRoom('B', [t(-150, 70), t(150, 70), t(-90, 130), t(90, 130), t(-30, 190), t(30, 190), t(0, 240)]),
      baseRoom('C', [t(-130, 100), t(130, 100), t(-60, 160), t(60, 160), t(0, 230)], { core: { x: 0, z: 300, hp: 60 } }),
    ],
  },

  /* ---------- 8: 异形巢穴（最终 Boss） ---------- */
  {
    id: 8, name: "ALIEN'S LAIR", cnName: '异形巢穴', mode: STAGE_MODE.SIDE,
    theme: 'alien',
    sky: { top: '#200030', mid: '#681890', bot: '#a83060', stars: true, clouds: false },
    bg: 'alien',
    weather: 'spore',
    segments: S8_SEG, platforms: S8_PLATFORMS,
    bossAtEnd: 'emperor',
    waves: [
      { x: 160, spawns: [{ t: 'soldier', x: 280, from: 'right' }, { t: 'jumper', x: 300, from: 'right' }] },
      { x: 400, spawns: [{ t: 'scout', x: 520, from: 'right' }, { t: 'soldier', x: 540, from: 'right' }, { t: 'soldier', x: 500, from: 'right' }] },
      { x: 680, spawns: [{ t: 'jumper', x: 800, from: 'right' }, { t: 'jumper', x: 840, from: 'right' }, { t: 'shooter', x: 820 }] },
      { x: 950, spawns: [{ t: 'soldier', x: 1070, from: 'right' }, { t: 'scout', x: 1090, from: 'right' }, { t: 'soldier', x: 1050, from: 'right' }] },
      { x: 1250, spawns: [{ t: 'shooter', x: 1370, prone: true }, { t: 'jumper', x: 1390, from: 'right' }, { t: 'scout', x: 1350, from: 'right' }] },
      { x: 1550, spawns: [{ t: 'soldier', x: 1670, from: 'right' }, { t: 'soldier', x: 1710, from: 'right' }, { t: 'jumper', x: 1690, from: 'right' }] },
      { x: 1900, spawns: [{ t: 'scout', x: 2020, from: 'right' }, { t: 'scout', x: 2060, from: 'right' }, { t: 'shooter', x: 2040 }] },
      { x: 2250, spawns: [{ t: 'jumper', x: 2370, from: 'right' }, { t: 'jumper', x: 2410, from: 'right' }, { t: 'soldier', x: 2390, from: 'right' }] },
    ],
    pickups: [
      { x: 600, y: 96, kind: 'capsule', weapon: 'spread' },
      { x: 1300, y: 96, kind: 'capsule', weapon: 'laser' },
      { x: 2000, y: 96, kind: 'capsule', weapon: 'rapid' },
    ],
  },
]

/** 构建关卡的可碰撞网格（仅横向关） */
export function buildStage(levelIndex) {
  const stage = STAGES[levelIndex]
  if (stage.mode !== STAGE_MODE.SIDE) return { stage, grid: null }
  const built = buildGrid(stage.segments, stage.platforms)
  return { stage, ...built }
}

export const STAGE_COUNT = STAGES.length
