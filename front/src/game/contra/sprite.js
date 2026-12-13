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
  q: 21,  // 浅肤色（高光）
  v: 22,  // 中蓝（蓝军装受光）
  m: 23,  // 亮红（红衣受光）
  z: 24,  // 浅棕（靴/枪受光）
}

export const PAL = [
  '#00000000',
  '#000000', '#fcfcfc', '#7c7c7c', '#3c3c54',
  '#e83820', '#a81000', '#f07800', '#f8d878',
  '#00a800', '#005800', '#58d854', '#a8e0fc',
  '#0058f8', '#0000a8', '#6844fc', '#f878f8',
  '#f8b800', '#503000', '#a8f0fc', '#9494b8',
  '#f8d0a0', '#58a8fc', '#f87858', '#785838',
]

/**
 * 像素缓冲 —— 用逻辑坐标绘制，内部按 scale 放大存储（游戏内部 2 倍分辨率）。
 * 1px 线条自动变为 2px 粗线，轮廓扎实；实心区域可再叠中间色调细化。
 */
export class PixBuf {
  constructor(w, h, scale = 2) {
    this.scale = scale
    this.w = w * scale
    this.h = h * scale
    this.d = new Uint8Array(this.w * this.h)
  }
  set(x, y, c) {
    const s = this.scale
    const x0 = (x | 0) * s, y0 = (y | 0) * s
    for (let j = 0; j < s; j++) {
      for (let i = 0; i < s; i++) {
        const px = x0 + i, py = y0 + j
        if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue
        this.d[py * this.w + px] = c
      }
    }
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
  /** 输出画布（缓冲已是放大后的物理尺寸，直接逐像素导出） */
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
 * 人形角色（玩家 / 士兵）—— 16x24 像素，逐像素程序化绘制。
 * @param {object} o
 *  uniform 军装色, uniformDark 暗部, band 头带色, skin 肤色, hair 发色, gun 枪色
 *  pose: stand|run0|run1|run2|run3|jump|fall|prone|swim|die
 *  aim:  -2 正上 / -1 斜上 45° / 0 平射 / 1 斜下 45° / 2 正下
 *  helmet 钢盔, pack 'jet' 喷射背包, gunType 'mg' 机枪
 */
export function humanoid(o = {}) {
  const b = new PixBuf(16, 24)
  const uni = o.uniform ?? C.u
  const uniD = o.uniformDark ?? C.B
  const uniHi = o.uniformHi ?? C.v       // 军装受光色（提亮，减少色块感）
  const band = o.band ?? C.r
  const skin = o.skin ?? C.s
  const skinHi = o.skinHi ?? C.q         // 肤色高光
  const hair = o.hair ?? C.h
  const gun = o.gun ?? C.g
  const pose = o.pose || 'stand'
  const aim = o.aim ?? 0
  const helmet = !!o.helmet
  const jet = o.pack === 'jet'
  const mg = o.gunType === 'mg'

  if (pose === 'prone') return drawProne(b, o)
  if (pose === 'swim') return drawSwim(b, o)

  /* ---- 姿态几何：两条腿的横向位移与抬起量 ---- */
  let legAx = 0, legBx = 0, liftA = 0, liftB = 0, bob = 0, lean = 0
  if (pose === 'run0') { legAx = 3; legBx = -3; liftA = 0; liftB = 2; bob = 0 }
  else if (pose === 'run1') { legAx = 1; legBx = -1; liftA = 1; liftB = 0; bob = 1 }
  else if (pose === 'run2') { legAx = -3; legBx = 3; liftA = 2; liftB = 0; bob = 0 }
  else if (pose === 'run3') { legAx = -1; legBx = 1; liftA = 0; liftB = 1; bob = 1 }
  else if (pose === 'jump') { legAx = 2; legBx = -2; liftA = 4; liftB = 0; lean = -1 }
  else if (pose === 'fall') { legAx = 3; legBx = -2; liftA = 0; liftB = 3; lean = 1 }

  const y0 = bob            // 头顶（bob 时整体下压 1px，腿相应缩短）
  const x0 = 3 + lean
  const headY = y0          // 头：6 行
  const torsoY = y0 + 6     // 躯干：9 行
  const legY = y0 + 15      // 腿：8 行（bob=1 时 7 行）
  const footBase = 22       // 靴所在行（恒定，保证脚底对齐）

  /* ================= 头 ================= */
  const hx = x0 + 1
  if (helmet) {
    b.rect(hx, headY, 7, 2, C.j)
    b.hline(hx, headY, 7, C.w)
    b.rect(hx - 1, headY + 2, 9, 1, C.G)      // 盔檐
  } else {
    b.rect(hx, headY, 7, 2, hair)
    b.hline(hx + 5, headY, 2, C.k)            // 发梢暗部
    b.set(hx + 6, headY + 1, C.k)
  }
  b.hline(hx, headY + 2, 7, band)             // 头带
  b.rect(hx, headY + 3, 7, 3, skin)           // 脸
  b.set(hx + 3, headY + 3, skinHi)            // 脸颊高光
  b.set(hx + 4, headY + 3, C.w)               // 眼白
  b.set(hx + 5, headY + 3, C.k)               // 瞳孔
  b.hline(hx + 5, headY + 4, 2, C.R)          // 颧骨阴影
  b.hline(hx + 1, headY + 5, 5, C.R)          // 下颌阴影
  b.vline(hx - 1, headY + 2, 3, band)         // 头带飘带
  b.set(hx - 2, headY + 3, band)
  b.set(hx - 3, headY + 4, band)

  /* ================= 躯干 ================= */
  const tx = x0, ty = torsoY
  b.rect(tx + 1, ty, 6, 1, uni)               // 肩
  b.rect(tx, ty + 1, 8, 7, uni)               // 胸腹
  b.vline(tx, ty + 1, 7, uniD)                // 背侧阴影
  b.vline(tx + 7, ty + 1, 7, uniHi)           // 迎光侧提亮
  b.rect(tx + 5, ty + 1, 3, 5, uniD)          // 胸甲
  b.rect(tx + 2, ty + 2, 3, 3, uni)           // 胸前口袋
  b.hline(tx + 2, ty + 2, 3, C.k)
  b.hline(tx + 1, ty + 5, 6, uniD)            // 衣褶横线（打破大色块）
  for (let i = 0; i < 5; i++) b.set(tx + 1 + i, ty + 6 - i, C.y)   // 斜挎弹链
  b.rect(tx, ty + 8, 8, 1, C.k)               // 腰带
  b.set(tx + 4, ty + 8, C.y)                  // 带扣
  if (jet) {
    b.rect(tx - 2, ty + 1, 2, 5, C.j)         // 喷射背包
    b.rect(tx - 3, ty + 2, 1, 3, C.G)
    b.set(tx - 3, ty + 6, C.o)                // 尾焰
    b.set(tx - 2, ty + 6, C.y)
  } else {
    b.rect(tx - 1, ty + 2, 1, 4, uniD)        // 背包
  }

  /* ================= 腿 ================= */
  const drawLeg = (lx, lift, col) => {
    const bootY = footBase - lift
    const h = Math.max(1, bootY - legY)
    b.rect(lx, legY, 3, h, col)
    b.vline(lx + 2, legY, h, uniD)            // 腿侧阴影
    b.set(lx, legY + (h >> 1), C.k)           // 护膝
    b.vline(lx, legY + 1, Math.max(1, h - 2), uniHi)   // 裤缝受光
    b.rect(lx - 1, bootY, 5, 1, C.h)          // 靴
    b.set(lx, bootY, C.z)                     // 靴头受光
    b.set(lx + 3, bootY, C.k)
  }
  drawLeg(x0 + 1 + legBx, liftB, uniD)        // 后腿
  drawLeg(x0 + 2 + legAx, liftA, uni)         // 前腿

  /* ================= 手臂 + 枪 ================= */
  const shX = x0 + 5, shY = ty + 2
  const muzzleFlash = (mx, my, dirX, dirY) => {
    if (!o.flash) return
    b.rect(mx, my, 2, 2, C.y)
    b.set(mx + dirX, my + dirY, C.w)
  }
  if (aim === -2) {
    // 正上：枪竖直举过肩
    b.rect(shX, shY - 1, 2, 2, skin)
    b.rect(shX + 2, shY - 4, 2, 3, skin)
    b.vline(x0 + 8, headY, 6, gun)
    b.vline(x0 + 9, headY, 6, C.G)
    b.rect(x0 + 7, headY - 1, 3, 1, C.k)
    muzzleFlash(x0 + 7, headY - 4, 0, -1)
  } else if (aim === -1) {
    // 斜上 45°
    b.rect(shX, shY - 1, 3, 2, skin)
    b.line(x0 + 7, shY - 1, x0 + 11, shY - 5, gun)
    b.line(x0 + 7, shY, x0 + 11, shY - 4, C.G)
    b.set(x0 + 12, shY - 6, C.k)
    muzzleFlash(x0 + 12, shY - 8, 1, -1)
  } else if (aim === 1) {
    // 斜下 45°
    b.rect(shX, shY + 1, 3, 2, skin)
    b.line(x0 + 7, shY + 1, x0 + 11, shY + 5, gun)
    b.line(x0 + 7, shY + 2, x0 + 11, shY + 6, C.G)
    b.set(x0 + 12, shY + 6, C.k)
    muzzleFlash(x0 + 12, shY + 6, 1, 1)
  } else if (aim === 2) {
    // 正下（空中下射）
    b.rect(shX, shY, 2, 3, skin)
    b.vline(x0 + 8, shY + 1, 6, gun)
    b.vline(x0 + 9, shY + 1, 6, C.G)
    b.rect(x0 + 7, shY + 7, 3, 1, C.k)
    muzzleFlash(x0 + 7, shY + 8, 0, 1)
  } else {
    // 平射
    b.rect(shX, shY, 2, 2, skin)              // 上臂
    b.rect(shX + 2, shY, 3, 2, skin)          // 前臂
    const gx = x0 + 8
    b.rect(gx, shY - 1, mg ? 5 : 4, 2, gun)   // 枪身
    b.rect(gx + (mg ? 5 : 4), shY - 1, 1, 1, C.k)
    b.rect(gx + 1, shY + 1, 2, 2, gun)        // 弹匣
    b.set(gx, shY + 1, C.k)                   // 握把
    if (mg) {                                  // 机枪两脚架
      b.vline(gx + 2, shY + 2, 3, C.k)
      b.vline(gx + 5, shY + 2, 3, C.k)
    }
    muzzleFlash(gx + 5, shY - 3, 1, 0)
  }

  if (pose === 'die') squashDie(b)
  return b
}

/** 卧倒姿态（趴射） */
function drawProne(b, o) {
  const uni = o.uniform ?? C.u
  const uniD = o.uniformDark ?? C.B
  const band = o.band ?? C.r
  const skin = o.skin ?? C.s
  const hair = o.hair ?? C.h
  const gun = o.gun ?? C.g
  const y0 = 12
  // 后腿 + 靴
  b.rect(0, y0 + 3, 5, 4, uniD)
  b.rect(0, y0 + 6, 2, 3, C.h)
  b.set(1, y0 + 8, C.k)
  // 躯干（水平）
  b.rect(4, y0 + 1, 7, 6, uni)
  b.hline(4, y0 + 1, 7, uniD)
  b.rect(5, y0 + 3, 5, 1, uniD)
  b.hline(4, y0 + 6, 7, C.k)
  b.set(7, y0 + 6, C.y)
  // 头（朝前）
  b.rect(9, y0, 6, 6, skin)
  b.hline(9, y0, 6, hair)
  b.hline(9, y0 + 2, 6, band)
  b.set(12, y0 + 3, C.w)
  b.set(13, y0 + 3, C.k)
  b.hline(10, y0 + 5, 4, C.R)
  b.vline(8, y0 + 2, 3, band)
  // 手臂 + 枪（前伸）
  b.rect(11, y0 + 6, 3, 2, skin)
  b.rect(13, y0 + 5, 3, 2, gun)
  b.set(15, y0 + 5, C.k)
  if (o.flash) {
    b.rect(15, y0 + 3, 1, 3, C.y)
    b.set(15, y0 + 2, C.w)
  }
  return b
}

/** 游泳（只露头、肩与手臂） */
function drawSwim(b, o) {
  const uni = o.uniform ?? C.u
  const uniD = o.uniformDark ?? C.B
  const band = o.band ?? C.r
  const skin = o.skin ?? C.s
  const hair = o.hair ?? C.h
  const gun = o.gun ?? C.g
  const y0 = 2
  // 肩 / 上身
  b.rect(3, y0 + 7, 10, 4, uni)
  b.hline(3, y0 + 7, 10, uniD)
  b.rect(4, y0 + 9, 8, 1, C.k)
  // 头
  b.rect(5, y0, 7, 6, skin)
  b.rect(5, y0, 7, 2, hair)
  b.hline(5, y0 + 2, 7, band)
  b.set(9, y0 + 3, C.w)
  b.set(10, y0 + 3, C.k)
  b.hline(6, y0 + 5, 5, C.R)
  b.vline(4, y0 + 2, 3, band)
  b.set(3, y0 + 4, band)
  // 举出水面的手臂 + 枪
  b.rect(11, y0 + 3, 3, 2, skin)
  b.rect(13, y0 + 2, 3, 1, gun)
  b.set(15, y0 + 2, C.k)
  if (o.flash) { b.set(15, y0 + 1, C.y); b.set(15, y0, C.w) }
  return b
}

/** 死亡：整体压扁并染成暗红 */
function squashDie(b) {
  const copy = b.d.slice()
  b.d.fill(0)
  for (let j = 0; j < 24; j++) {
    for (let i = 0; i < 16; i++) {
      const c = copy[j * 16 + i]
      if (!c) continue
      b.set(i, 23 - Math.floor(j / 2), (c === C.s || c === C.u || c === C.N) ? C.R : c)
    }
  }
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
  b.rect(0, 0, 16, 16, C.h)                 // 泥土底
  // 草皮（三层绿：亮 / 中 / 暗）
  b.rect(0, 0, 16, 3, C.n)
  b.hline(0, 0, 16, C.l)
  b.hline(1, 1, 15, C.n)
  b.hline(0, 2, 16, C.N)
  // 草根向下延伸
  for (let i = 0; i < 5; i++) {
    const x = 1 + i * 3
    b.vline(x, 3, 2 + (i % 2), C.N)
  }
  // 土壤颗粒（低对比，避免刺眼）
  const dots = [[3, 7], [8, 6], [12, 9], [5, 11], [10, 13], [2, 10], [14, 12], [7, 4], [9, 9], [13, 6]]
  for (const [x, y] of dots) {
    b.set(x, y, C.R)
    b.set(x + 1, y + 1, C.G)
  }
  b.set(6, 8, C.G)                          // 小石子
  b.set(11, 11, C.j)
  b.hline(0, 15, 16, C.k)
  return b
}

export function tileJungleDirt() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.h)
  b.hline(0, 0, 16, C.z)                    // 顶部受光（浅棕，低对比）
  const g = [[2, 3], [7, 2], [12, 5], [4, 8], [9, 10], [14, 9], [6, 13], [11, 14], [1, 12], [8, 6]]
  for (const [x, y] of g) {
    b.set(x, y, C.G)
    b.set(x + 1, y + 1, C.k)
  }
  b.set(5, 6, C.j)                          // 碎石
  b.set(13, 12, C.j)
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
  b.rect(0, 0, 16, 14, C.j)                 // 金属面
  b.hline(0, 0, 16, C.k)
  b.vline(0, 0, 16, C.k)
  b.hline(1, 1, 14, C.w)                    // 受光高光（桥面）
  b.hline(1, 9, 14, C.G)                    // 分层
  // 格栅竖条
  for (let i = 1; i < 15; i += 4) b.vline(i, 2, 12, C.G)
  // 铆钉
  for (let i = 2; i < 16; i += 5) { b.set(i, 12, C.w); b.set(i + 1, 12, C.G) }
  b.hline(0, 14, 16, C.k)
  b.hline(0, 15, 16, C.G)
  return b
}

export function tileSnow() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.b)                 // 冻土
  b.rect(0, 0, 16, 5, C.i)                  // 积雪
  b.rect(0, 0, 16, 3, C.w)                  // 雪面高光
  b.hline(0, 3, 16, C.i)
  b.hline(0, 5, 16, C.b)
  for (let i = 0; i < 6; i++) {             // 雪粒闪光
    b.set((i * 5 + 2) % 16, 1 + (i % 2), C.w)
    b.set((i * 7 + 5) % 16, 4, C.w)
  }
  for (let i = 0; i < 4; i++) b.set((i * 4 + 3) % 16, 8 + (i % 3), C.i)
  return b
}

export function tileIce() {
  const b = new PixBuf(16, 16)
  b.rect(0, 0, 16, 16, C.b)
  b.rect(0, 0, 16, 2, C.i)
  b.line(0, 8, 15, 12, C.i)
  b.line(0, 3, 15, 6, C.w)
  b.line(4, 0, 9, 15, C.i)                  // 冰裂
  b.set(2, 4, C.w)
  b.set(13, 9, C.w)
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
  b.rect(0, 0, 16, 16, C.p)                     // 血肉底
  // 不规则肉瘤（避免规整的瓷砖感）
  const blobs = [
    [1, 2, 6, 5], [8, 1, 5, 4], [3, 8, 7, 6], [11, 7, 4, 5], [12, 12, 3, 3], [0, 12, 4, 3],
  ]
  for (let i = 0; i < blobs.length; i++) {
    const [x, y, w, h] = blobs[i]
    b.rect(x, y, w, h, i % 2 ? C.P : C.p)
    b.hline(x + 1, y, Math.max(1, w - 2), C.P)
    b.set(x + w - 1, y + h - 1, C.k)
  }
  // 血管
  b.line(1, 1, 14, 6, C.k)
  b.line(2, 14, 13, 9, C.k)
  b.line(0, 7, 15, 7, C.p)
  // 细胞核（少量黄点，不再成阵）
  b.set(5, 4, C.y)
  b.set(11, 10, C.y)
  b.set(8, 13, C.o)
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

/* ============================================================
   地表 / 场景装饰（用于给关卡铺细节）
   ============================================================ */

/** 草丛（长在地表之上，w=12） */
export function grassTuft(seed = 0) {
  const b = new PixBuf(12, 8)
  const s = seed % 3
  const cols = [C.n, C.N, C.l]
  for (let i = 0; i < 6; i++) {
    const x = 1 + i * 2 + (s === 1 ? 1 : 0)
    const h = 3 + ((i + s) % 3)
    b.vline(x, 8 - h, h, cols[(i + s) % 3])
    if (i % 2 === 0) b.set(x + 1, 8 - h + 1, cols[(i + 1) % 3])
  }
  return b
}

/** 蕨类 / 灌木（w=16, h=14） */
export function bush(seed = 0) {
  const b = new PixBuf(16, 14)
  const c1 = C.N, c2 = C.n
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.4 + (seed % 3) * 0.12
    const len = 7 + ((i + seed) % 3)
    for (let t = 1; t < len; t++) {
      const x = Math.round(8 + Math.cos(a) * t)
      const y = Math.round(12 + Math.sin(a) * t)
      b.set(x, y, (t % 3 === 0) ? c2 : c1)
    }
  }
  b.rect(4, 12, 8, 2, c1)
  b.hline(5, 12, 6, c2)
  return b
}

/** 岩石装饰（w=20, h=12） */
export function rockDeco(seed = 0) {
  const b = new PixBuf(20, 12)
  const w = 12 + (seed % 3) * 3
  const x0 = Math.round((20 - w) / 2)
  b.rect(x0, 4, w, 8, C.G)
  b.rect(x0 + 1, 3, w - 2, 9, C.g)
  b.rect(x0 + 2, 2, w - 4, 3, C.j)
  b.rect(x0 + 3, 2, Math.max(1, w - 8), 1, C.w)
  b.line(x0 + 3, 8, x0 + w - 4, 5, C.G)
  b.hline(x0, 11, w, C.k)
  for (let i = 0; i < 3; i++) b.set(x0 + 2 + i * 3, 6 + (i % 2), C.k)
  return b
}

/** 雪堆（w=20, h=10） */
export function snowMound(seed = 0) {
  const b = new PixBuf(20, 10)
  const w = 12 + (seed % 3) * 4
  const x0 = Math.round((20 - w) / 2)
  for (let i = 0; i < w; i++) {
    const h = Math.round(4 + Math.sin((i / w) * Math.PI) * 4)
    b.vline(x0 + i, 10 - h, h, C.w)
  }
  b.rect(x0 + 1, 8, w - 2, 2, C.i)
  b.hline(x0 + 2, 6, Math.max(1, w - 6), C.b)
  return b
}

/** 异形卵 / 肉瘤（w=16, h=16） */
export function alienPod(seed = 0) {
  const b = new PixBuf(16, 16)
  const h = 9 + (seed % 3) * 2
  for (let y = 16 - h; y < 16; y++) {
    const t = (y - (16 - h)) / h
    const hw = Math.round(Math.sin(t * Math.PI) * 6) + 1
    b.hline(8 - hw, y, hw * 2, t < 0.5 ? C.p : C.P)
  }
  b.rect(6, 16 - h + 2, 4, 3, C.y)
  b.set(7, 16 - h + 3, C.k)
  b.set(9, 16 - h + 3, C.k)
  b.hline(4, 14, 8, C.k)
  return b
}

/** 冰柱 / 钟乳（挂在顶部，w=8 h=16，异形关用） */
export function stalactite(seed = 0) {
  const b = new PixBuf(8, 16)
  const h = 9 + (seed % 3) * 3
  for (let y = 0; y < h; y++) {
    const hw = Math.max(1, Math.round(((h - y) / h) * 2))
    b.hline(4 - hw, y, hw * 2, y % 4 === 3 ? C.p : C.P)
  }
  b.vline(4, 0, h, C.y)
  return b
}

/** 树干 + 树冠（中景，w=32, h=56） */
export function bigTree(seed = 0) {
  const b = new PixBuf(32, 56)
  for (let y = 22; y < 56; y++) {
    const off = Math.round(Math.sin((y + seed * 4) / 11) * 1.5)
    b.rect(14 + off, y, 5, 1, C.h)
    b.set(13 + off, y, C.k)
    b.set(19 + off, y, C.k)
  }
  // 根系
  b.rect(11, 52, 4, 4, C.h)
  b.rect(18, 52, 4, 4, C.h)
  // 树冠（三层团簇）
  for (let k = 0; k < 3; k++) {
    const cy = 8 + k * 6, cx = 16 + ((k + seed) % 2) * 2 - 1
    const r = 10 - k
    for (let y = -r; y <= r; y++) {
      const hw = Math.round(Math.sqrt(Math.max(0, r * r - y * y)))
      b.hline(cx - hw, cy + y, hw * 2, (y < -r * 0.3) ? C.l : ((y > r * 0.4) ? C.N : C.n))
    }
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
