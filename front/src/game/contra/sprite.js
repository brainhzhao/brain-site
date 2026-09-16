/**
 * 像素精灵生成 —— 全部程序化绘制，不依赖任何外部图片资源。
 * 精灵以「调色板索引」的像素缓冲表示，渲染时转成离屏 canvas，
 * 主画面用 imageSmoothingEnabled=false 整数倍放大，保证 NES 的硬像素感。
 */

/** 调色板索引 → 颜色（0 为透明） */
export const C = {
  t: 0,   // 透明
  k: 1,   // 黑
  w: 2,   // 白
  g: 3,   // 灰
  G: 4,   // 深灰
  r: 5,   // 红
  R: 6,   // 暗红
  o: 7,   // 橙
  y: 8,   // 黄
  n: 9,   // 绿
  N: 10,  // 暗绿
  l: 11,  // 亮绿
  b: 12,  // 浅蓝
  B: 13,  // 蓝
  u: 14,  // 深蓝
  p: 15,  // 紫
  P: 16,  // 粉
  s: 17,  // 皮肤
  h: 18,  // 棕
  i: 19,  // 冰蓝
  j: 20,  // 钢
}

export const PAL = [
  '#00000000',
  '#000000', '#fcfcfc', '#7c7c7c', '#3c3c54',
  '#e83820', '#a81000', '#f07800', '#f8d878',
  '#00a800', '#005800', '#58d854', '#a8e0fc',
  '#0058f8', '#0000a8', '#6844fc', '#f878f8',
  '#f8b800', '#503000', '#a8f0fc', '#9494b8',
]

/** 像素缓冲 */
export class PixBuf {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.d = new Uint8Array(w * h)
  }
  set(x, y, c) {
    x = x | 0; y = y | 0
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    this.d[y * this.w + x] = c
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c)
  }
  frame(x, y, w, h, c) {
    for (let i = 0; i < w; i++) { this.set(x + i, y, c); this.set(x + i, y + h - 1, c) }
    for (let j = 0; j < h; j++) { this.set(x, y + j, c); this.set(x + w - 1, y + j, c) }
  }
  hline(x, y, w, c) { for (let i = 0; i < w; i++) this.set(x + i, y, c) }
  vline(x, y, h, c) { for (let j = 0; j < h; j++) this.set(x, y + j, c) }
  /** 轴对齐线段 */
  line(x0, y0, x1, y1, c) {
    if (y0 === y1) { this.hline(Math.min(x0, x1), y0, Math.abs(x1 - x0) + 1, c); return }
    if (x0 === x1) { this.vline(x0, Math.min(y0, y1), Math.abs(y1 - y0) + 1, c); return }
    const dx = x1 - x0, dy = y1 - y0
    const steps = Math.max(Math.abs(dx), Math.abs(dy))
    for (let i = 0; i <= steps; i++) {
      this.set(Math.round(x0 + (dx * i) / steps), Math.round(y0 + (dy * i) / steps), c)
    }
  }
  /** 从字符串数组绘制（'.' 为透明） */
  art(x, y, rows, map) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]
      for (let i = 0; i < row.length; i++) {
        const ch = row[i]
        if (ch === '.' || ch === ' ') continue
        const c = map[ch]
        if (c !== undefined) this.set(x + i, y + j, c)
      }
    }
  }
  toCanvas() {
    const cv = document.createElement('canvas')
    cv.width = this.w
    cv.height = this.h
    const ctx = cv.getContext('2d')
    const img = ctx.createImageData(this.w, this.h)
    for (let i = 0; i < this.d.length; i++) {
      const c = this.d[i]
      if (!c) continue
      const hex = PAL[c]
      const o = i * 4
      img.data[o] = parseInt(hex.slice(1, 3), 16)
      img.data[o + 1] = parseInt(hex.slice(3, 5), 16)
      img.data[o + 2] = parseInt(hex.slice(5, 7), 16)
      img.data[o + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    return cv
  }
}

/* ============================================================
   人形角色（玩家 / 士兵）：按姿态程序化组装
   ============================================================ */

/**
 * @param {object} o
 *  uniform 军装色, band 头带色, skin 肤色, hair 发色, gun 枪色
 *  pose: stand|run0|run1|run2|run3|jump|fall|prone|swim|die|shoot|salute
 */
export function humanoid(o = {}) {
  const w = 16, h = 24
  const b = new PixBuf(w, h)
  const uni = o.uniform ?? C.u
  const uniD = o.uniformDark ?? C.B
  const band = o.band ?? C.r
  const skin = o.skin ?? C.s
  const hair = o.hair ?? C.h
  const gun = o.gun ?? C.g
  const pose = o.pose || 'stand'
  const aiming = o.aim ?? 0 // -1 上, 0 平, 1 下（影响枪口与手臂）

  // ---- 姿态参数 ----
  let bob = 0             // 整体上下浮动
  let legAy = 0, legBy = 0, legAx = 0, legBx = 0
  let armY = 0
  let prone = false
  let swim = false
  if (pose === 'run0') { legAx = 2; legBx = -2; bob = 0 }
  if (pose === 'run1') { legAy = 2; legBx = 0; bob = 1 }
  if (pose === 'run2') { legAx = -2; legBx = 2; bob = 0 }
  if (pose === 'run3') { legAy = 2; legAx = 0; bob = 1 }
  if (pose === 'jump') { legAy = 1; legAx = 1; legBy = -2; legBx = -1 }
  if (pose === 'fall') { legAy = 2; legAx = 2; legBy = 0; legBx = -2 }
  if (pose === 'prone') prone = true
  if (pose === 'swim') swim = true

  const y0 = prone ? 14 : (swim ? 10 : 2)
  const x0 = 4

  if (!prone && !swim) {
    // ---- 腿 ----
    const legTop = y0 + 12 + bob
    const legH = prone ? 0 : 8
    // 后腿
    b.rect(x0 + 1 + legBx, legTop + legBy, 3, legH, uniD)
    b.rect(x0 + 1 + legBx, legTop + legBy + legH - 3, 4 + legBx, 3, C.h) // 靴
    // 前腿
    b.rect(x0 + 2 + legAx, legTop + legAy, 3, legH, uni)
    b.rect(x0 + 2 + legAx, legTop + legAy + legH - 3, 4 + legAx, 3, C.h)

    // ---- 躯干 ----
    b.rect(x0, y0 + 6 + bob, 8, 7, uni)
    b.hline(x0, y0 + 6 + bob, 8, uniD)
    b.rect(x0 + 2, y0 + 8 + bob, 4, 3, uniD) // 胸带
    b.rect(x0, y0 + 12 + bob, 8, 2, C.k)     // 腰带

    // ---- 头 ----
    const hy = y0 + bob
    b.rect(x0 + 1, hy, 6, 6, skin)
    b.hline(x0 + 1, hy, 6, hair)          // 头发
    b.hline(x0 + 1, hy + 1, 6, hair)
    b.hline(x0 + 1, hy + 2, 6, band)      // 头带
    b.set(x0 + 5, hy + 4, C.k)            // 眼
    b.set(x0 + 4, hy + 4, C.w)
    b.hline(x0 + 1, hy + 5, 6, C.R)       // 阴影
    // 头带飘带
    b.vline(x0, hy + 2, 3, band)
    b.set(x0 - 1, hy + 4, band)

    // ---- 手臂 + 枪 ----
    const ax = x0 + 3, ay = y0 + 7 + bob + armY
    if (aiming < 0) {
      // 向上瞄准
      b.rect(ax, ay - 3, 2, 4, skin)
      b.rect(ax - 1, ay - 6, 2, 4, gun)
      b.set(ax, ay - 7, gun)
    } else {
      b.rect(ax + 1, ay, 3, 2, skin)                 // 大臂
      b.rect(ax + 4, ay, 5, 2, gun)                  // 枪身
      b.rect(ax + 8, ay - 1, 3, 1, gun)              // 枪管
      b.rect(ax + 5, ay + 2, 2, 2, gun)              // 弹匣
      if (o.flash) {
        b.rect(ax + 10, ay - 2, 3, 3, C.y)
        b.rect(ax + 11, ay - 1, 2, 1, C.w)
      }
    }
  } else if (swim) {
    // 游泳（水面只露头与手）
    b.rect(x0, y0 + 6, 8, 6, uni)
    b.rect(x0 + 1, y0, 6, 6, skin)
    b.hline(x0 + 1, y0, 6, hair)
    b.hline(x0 + 1, y0 + 2, 6, band)
    b.set(x0 + 5, y0 + 4, C.k)
    b.rect(x0 + 5, y0 + 7, 6, 1, gun)
  } else {
    // 卧倒
    b.rect(x0 - 2, y0, 12, 5, uni)
    b.rect(x0 - 2, y0 + 4, 12, 1, C.k)
    b.rect(x0 + 6, y0 - 1, 6, 6, skin)
    b.hline(x0 + 6, y0 - 1, 6, hair)
    b.hline(x0 + 6, y0 + 1, 6, band)
    b.set(x0 + 10, y0 + 3, C.k)
    b.rect(x0 + 10, y0 + 2, 6, 2, gun)
    if (o.flash) b.rect(x0 + 15, y0 + 1, 3, 3, C.y)
  }

  if (pose === 'die') {
    // 死亡：整体压扁并变红
    const copy = b.d.slice()
    b.d.fill(0)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = copy[j * w + i]
      if (c) b.set(i, h - 1 - Math.floor(j / 2), c === C.s || c === C.u ? C.R : c)
    }
  }
  return b
}

/* ============================================================
   其它精灵
   ============================================================ */

/** 竖立炮台（基地关），dir: 0上 1右 2下 3左 */
export function turretSprite(dir = 0, open = 0) {
  const b = new PixBuf(16, 16)
  const body = C.j, dark = C.G, core = C.r
  b.rect(2, 2, 12, 12, body)
  b.frame(2, 2, 12, 12, C.k)
  b.rect(4, 4, 8, 8, dark)
  b.rect(5, 5, 6, 6, body)
  b.rect(6, 6, 4, 4, core)
  b.rect(3, 3, 2, 2, C.w)
  if (open) {
    b.rect(6, 6, 4, 4, C.y)
    b.rect(7, 7, 2, 2, C.w)
  }
  // 朝向指示（枪管）
  if (dir === 0) b.rect(7, 0, 2, 3, C.k)
  if (dir === 2) b.rect(7, 13, 2, 3, C.k)
  if (dir === 1) b.rect(13, 7, 3, 2, C.k)
  if (dir === 3) b.rect(0, 7, 3, 2, C.k)
  return b
}

/** 炮台弹（圆球） */
export function cannonBall() {
  const b = new PixBuf(8, 8)
  b.rect(2, 1, 4, 6, C.P)
  b.rect(1, 2, 6, 4, C.P)
  b.rect(2, 2, 4, 4, C.w)
  b.rect(3, 3, 2, 2, C.f || C.P)
  return b
}

/** 敌人：飞行炮台 / 炮舰 */
export function gunShip() {
  const b = new PixBuf(16, 12)
  b.rect(1, 3, 14, 6, C.j)
  b.frame(1, 3, 14, 6, C.k)
  b.rect(3, 5, 10, 2, C.G)
  b.rect(0, 4, 2, 4, C.G)
  b.rect(14, 4, 2, 4, C.G)
  b.rect(6, 9, 4, 3, C.r)
  b.rect(7, 10, 2, 2, C.y)
  return b
}

/** 手雷 / 榴弹 */
export function grenade() {
  const b = new PixBuf(8, 8)
  b.rect(2, 2, 4, 4, C.N)
  b.rect(3, 1, 2, 1, C.g)
  b.rect(3, 3, 2, 2, C.k)
  return b
}

/** 子弹（普通 / 散弹 / 激光 / 火球） */
export function bulletSprite(type, frame = 0) {
  const b = new PixBuf(8, 8)
  if (type === 'laser') {
    b.hline(0, 3, 8, C.b)
    b.hline(0, 2, 8, C.w)
    b.hline(0, 4, 8, C.B)
    return b
  }
  if (type === 'fire') {
    const f = frame % 4
    b.rect(2, 2, 4, 4, C.o)
    b.rect(1, 3, 6, 2, C.y)
    b.rect(3, 1, 2, 6, C.r)
    if (f & 1) { b.set(1, 1, C.y); b.set(6, 6, C.o); b.set(6, 1, C.o) }
    else { b.set(6, 1, C.y); b.set(1, 6, C.o) }
    return b
  }
  if (type === 'spread') {
    b.rect(2, 3, 4, 2, C.y)
    b.rect(1, 3, 1, 2, C.w)
    b.set(0, 3, C.o)
    return b
  }
  if (type === 'enemy') {
    b.rect(2, 3, 4, 2, C.w)
    b.rect(1, 3, 1, 2, C.P)
    b.rect(6, 3, 1, 2, C.P)
    return b
  }
  // 普通弹：白色胶囊
  b.rect(2, 3, 4, 2, C.w)
  b.rect(1, 3, 1, 2, C.b)
  b.rect(6, 3, 1, 2, C.b)
  b.set(0, 3, C.i)
  return b
}

/** 爆炸（4 帧） */
export function explosion(frame) {
  const size = 24
  const b = new PixBuf(size, size)
  const c = 12
  const f = frame % 4
  const R = [4, 7, 10, 12][f]
  const cols = [C.y, C.o, C.r, C.R]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c + 0.5, y - c + 0.5)
      if (d <= R) {
        const t = d / (R + 0.001)
        const ci = cols[Math.min(3, Math.floor(t * 3.2))]
        if (f === 3 && t < 0.4) continue
        b.set(x, y, ci)
      }
    }
  }
  if (f < 2) {
    b.rect(c - 2, c - 2, 4, 4, C.w)
  }
  return b
}

/** 武器胶囊（带字母） */
export function capsule(letter, frame = 0) {
  const b = new PixBuf(16, 16)
  const blink = frame % 2 === 0
  b.rect(2, 3, 12, 10, C.g)
  b.frame(2, 3, 12, 10, C.k)
  b.rect(3, 4, 10, 8, C.B)
  b.hline(3, 4, 10, C.b)
  b.rect(2, 7, 12, 2, C.w)
  b.rect(2, 1, 12, 2, blink ? C.y : C.o) // 顶部灯
  // 字母
  const font = letterSprites[letter] || letterSprites.M
  b.art(5, 5, font, { '#': C.w })
  return b
}

/** 老鹰（武器强化） */
export function eagle(frame = 0) {
  const b = new PixBuf(16, 16)
  const f = frame % 2
  b.rect(3, 6, 10, 5, C.h)
  b.rect(4, 5, 8, 2, C.h)
  b.rect(12, 4, 3, 3, C.y)   // 头
  b.set(14, 4, C.k)
  // 翅膀
  if (f === 0) {
    b.rect(2, 4, 9, 2, C.h)
    b.rect(1, 3, 3, 2, C.h)
    b.rect(11, 2, 3, 2, C.h)
  } else {
    b.rect(4, 2, 8, 2, C.h)
    b.rect(5, 0, 3, 2, C.h)
    b.rect(10, 1, 3, 2, C.h)
  }
  b.rect(5, 11, 3, 2, C.y)
  return b
}

/** 3x5 字母点阵 */
export const letterSprites = {
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  F: ['#####', '#....', '####.', '#....', '#....'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  R: ['####.', '#...#', '####.', '#..#.', '#...#'],
  B: ['####.', '#...#', '####.', '#...#', '####.'],
}

/* ============================================================
   地形 / 装饰（16x16 瓦片）
   ============================================================ */

export function tileJungleGround() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.h)
  b.rect(0, 0, 16, 4, C.N)
  b.rect(0, 0, 16, 2, C.n)
  for (let i = 0; i < 10; i++) {
    const x = (i * 5 + 1) % 16, y = 5 + ((i * 7) % 10)
    b.set(x, y, C.R)
    b.set((x + 3) % 16, y, C.k)
  }
  b.hline(0, 15, 16, C.k)
  return b
}

export function tileJungleDirt() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.h)
  for (let i = 0; i < 14; i++) {
    const x = (i * 3 + 2) % 16, y = (i * 5 + 3) % 16
    b.set(x, y, C.R)
    b.set(x + 1, y, C.R)
  }
  return b
}

export function tileRock() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.G)
  b.rect(1, 1, 14, 14, C.g)
  b.rect(2, 2, 12, 12, C.j)
  b.line(2, 3, 13, 14, C.G)
  b.line(13, 3, 2, 14, C.G)
  b.rect(6, 6, 4, 4, C.g)
  return b
}

export function tileMetal() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.G)
  b.rect(0, 0, 16, 15, C.j)
  b.vline(0, 0, 16, C.k)
  b.hline(0, 0, 16, C.k)
  b.set(2, 2, C.w); b.set(13, 2, C.w)
  b.set(2, 13, C.w); b.set(13, 13, C.w)
  b.hline(2, 7, 12, C.G)
  return b
}

export function tileSnow() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.i)
  b.rect(0, 0, 16, 3, C.w)
  b.rect(0, 3, 16, 1, C.b)
  for (let i = 0; i < 8; i++) b.set((i * 4 + 2) % 16, 6 + (i % 3), C.b)
  return b
}

export function tileIce() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.b)
  b.rect(0, 0, 16, 2, C.i)
  b.line(0, 8, 15, 12, C.i)
  b.line(0, 3, 15, 6, C.w)
  return b
}

export function tileWater() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.B)
  for (let i = 0; i < 6; i++) {
    b.hline(i * 3, 2 + ((i * 5) % 12), 5, C.b)
    b.hline(i * 3 + 6, 4 + ((i * 3) % 10), 4, C.i)
  }
  return b
}

export function tileAlien() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.p)
  b.rect(1, 1, 14, 14, C.P)
  b.rect(3, 3, 10, 10, C.p)
  b.rect(6, 6, 4, 4, C.y)
  b.hline(0, 8, 16, C.k)
  return b
}

/** 背景棕榈树（32x48，丛林关远景） */
export function palmTree(seed = 0) {
  const b = new PixBuf(32, 48)
  // 树干
  for (let y = 12; y < 48; y++) {
    const off = Math.round(Math.sin((y + seed * 3) / 9) * 2)
    b.rect(14 + off, y, 4, 1, C.h)
    b.set(13 + off, y, C.k)
    b.set(18 + off, y, C.k)
  }
  // 树叶
  const cx = 16, cy = 12
  for (let i = 0; i < 7; i++) {
    const a = (-Math.PI / 2) + (i - 3) * 0.42 + (seed % 3) * 0.1
    const len = 13 + (i % 2) * 3
    for (let t = 2; t < len; t++) {
      const x = Math.round(cx + Math.cos(a) * t)
      const y = Math.round(cy + Math.sin(a) * t + t * 0.18)
      b.set(x, y, C.n)
      b.set(x, y + 1, C.N)
    }
  }
  b.rect(cx - 2, cy - 1, 5, 4, C.h)
  return b
}

/** 背景针叶树（雪地关） */
export function pineTree(seed = 0) {
  const b = new PixBuf(24, 40)
  b.rect(10, 26, 4, 14, C.h)
  for (let i = 0; i < 4; i++) {
    const w = 6 + i * 4, top = 6 + i * 6
    for (let y = top; y < top + 8; y++) {
      const hw = Math.round((w / 2) * ((y - top) / 8))
      b.hline(12 - hw, y, hw * 2, i % 2 ? C.N : C.n)
    }
  }
  b.hline(11, 4, 2, C.w)
  return b
}

/** 基地关墙面装饰：管道 / 灯 */
export function pipeTile(vertical = true) {
  const b = new PixBuf(16, 16)
  if (vertical) {
    b.rect(4, 0, 8, 16, C.g)
    b.vline(4, 0, 16, C.k); b.vline(11, 0, 16, C.k)
    b.hline(3, 2, 10, C.j); b.hline(3, 12, 10, C.j)
  } else {
    b.rect(0, 4, 16, 8, C.g)
    b.hline(0, 4, 16, C.k); b.hline(0, 11, 16, C.k)
    b.vline(2, 3, 10, C.j); b.vline(12, 3, 10, C.j)
  }
  return b
}

/** 出口门 / 通道（基地关） */
export function doorTile() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.k)
  b.rect(2, 2, 12, 12, C.u)
  b.rect(4, 4, 8, 8, C.B)
  b.rect(6, 6, 4, 4, C.b)
  b.rect(2, 2, 12, 1, C.w)
  return b
}
