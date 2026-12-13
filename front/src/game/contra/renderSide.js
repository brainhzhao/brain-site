/**
 * 横向关渲染：地形瓦片、玩家、敌人、Boss、道具、HUD
 */

import { VIEW_W, VIEW_H, HUD_H, WEAPON, ENEMY, PLAYER } from './constants.js'
import { TILE, GRID_H, TT, STAGES } from './levels.js'
import { C } from './sprite.js'
import { Effect } from './entities.js'

const TILE_COLORS = {
  [TT.GROUND]: { top: '#58d854', body: '#503000', edge: '#005800' },
  [TT.DIRT]: { top: '#503000', body: '#503000', edge: '#38200c' },
  [TT.ROCK]: { top: '#9494b8', body: '#3c3c54', edge: '#000000' },
  [TT.METAL]: { top: '#9494b8', body: '#3c3c54', edge: '#000000' },
  [TT.SNOW]: { top: '#fcfcfc', body: '#a8d8f8', edge: '#3cbcfc' },
  [TT.ICE]: { top: '#a8e0fc', body: '#3cbcfc', edge: '#0058f8' },
  [TT.FLESH]: { top: '#f878a8', body: '#a03060', edge: '#601040' },
  [TT.WATER]: { top: '#3cbcfc', body: '#0058f8', edge: '#a8e0fc' },
  [TT.BRIDGE]: { top: '#9494b8', body: '#503000', edge: '#000000' },
}

export function renderSide(g, R) {
  const st = g.side
  const S = R.sprites

  // 天空
  R.drawSky(st.stage, g.t)
  R.drawParallax(st.stage, g.camX, g.t)

  // 远景瀑布（第 3 关）
  if (st.stage.bg === 'waterfall') drawWaterfall(R, g)

  // 地形 + 深坑阴影 + 地表点缀（草丛 / 雪堆 / 异形卵）
  drawTerrain(g, R, st)
  drawPitShade(g, R, st)
  drawSurfaceDeco(g, R, st)

  // 道具
  for (const p of st.pickupList) {
    const sx = p.x - g.camX
    if (sx < -32 || sx > VIEW_W + 32) continue
    const sp = p.kind === 'capsule'
      ? S.capsules[p.weapon][(g.t >> 3) & 1]
      : S.eagle[(g.t >> 3) & 1]
    const bobY = p.vy === 0 ? Math.sin(p.bob) * 2 : 0
    R.drawSprite(sp, sx, p.y + bobY)
  }

  // 敌人
  for (const e of g.enemies) {
    if (e.remove) continue
    drawEnemy(g, R, e)
  }

  // Boss
  if (st.boss) drawBoss(g, R, st.boss)

  // 子弹
  for (const b of g.bullets) drawBullet(g, R, b)

  // 玩家
  for (const p of g.players) drawPlayer(g, R, p)

  // 特效
  for (const fx of g.effects) drawEffect(g, R, fx)

  // 水面前景（半透明覆盖）
  drawWaterOverlay(g, R, st)

  // 天气 / 氛围粒子（最上层）
  R.drawWeather(st.stage, g.camX, g.t)

  // 关卡信息（开头 3 秒）
  if (g.stageIntroT > 0) drawStageIntro(g, R)
}

/* ============================================================
   地形
   ============================================================ */
function drawTerrain(g, R, st) {
  const S = R.sprites
  const c0 = Math.max(0, Math.floor(g.camX / TILE) - 1)
  const c1 = Math.min(st.cols - 1, c0 + Math.ceil(VIEW_W / TILE) + 2)
  for (let c = c0; c <= c1; c++) {
    const sx = c * TILE - g.camX
    for (let r = 0; r < GRID_H; r++) {
      const t = st.grid[r * st.cols + c]
      if (t === TT.EMPTY) continue
      const sy = HUD_H + r * TILE
      const isTop = r === 0 || st.grid[(r - 1) * st.cols + c] === TT.EMPTY
      if (S.tiles && S.tiles[t]) {
        R.drawSprite(isTop ? S.tiles[t].top : S.tiles[t].body, sx, sy)
      } else {
        const col = TILE_COLORS[t] || TILE_COLORS[TT.DIRT]
        R.rect(sx, sy, TILE, TILE, isTop ? col.top : col.body)
        R.rect(sx, sy, TILE, 1, col.edge)
      }
      // 水面波纹
      if (t === TT.WATER) {
        const w = Math.sin((g.t / 12) + c * 0.7) * 1
        for (let i = 0; i < 3; i++) {
          const wy = sy + 3 + i * 5
          R.rect(sx + ((g.t / 2 + c * 5 + i * 7) % TILE), wy + w, 5, 1, '#a8e0fc')
        }
      }
    }
  }
}

/**
 * 深坑阴影：坑（整列无地形）从相邻地表高度向下压暗，
 * 避免「透过坑看到远景」，同时给断壁描一圈暗边。
 */
function drawPitShade(g, R, st) {
  const c0 = Math.max(0, Math.floor(g.camX / TILE) - 1)
  const c1 = Math.min(st.cols - 1, c0 + Math.ceil(VIEW_W / TILE) + 2)
  const topRowOf = (c) => {
    if (c < 0 || c >= st.cols) return -1
    for (let r = 0; r < GRID_H; r++) {
      const t = st.grid[r * st.cols + c]
      if (t !== TT.EMPTY && t !== TT.WATER && t !== TT.BRIDGE) return r
    }
    return -1
  }
  for (let c = c0; c <= c1; c++) {
    if (topRowOf(c) !== -1) continue            // 有地形，跳过
    const l = topRowOf(c - 1), rr = topRowOf(c + 1)
    if (l === -1 && rr === -1) continue         // 连续大空洞（关外）不处理
    const r0 = Math.min(l === -1 ? GRID_H : l, rr === -1 ? GRID_H : rr)
    if (r0 >= GRID_H) continue
    const sx = c * TILE - g.camX
    const y0 = HUD_H + r0 * TILE
    R.rect(sx, y0, TILE, VIEW_H - y0, 'rgba(0,0,0,0.78)')
    R.rect(sx, y0, 1, VIEW_H - y0, 'rgba(0,0,0,0.92)')          // 左断壁
    R.rect(sx + TILE - 1, y0, 1, VIEW_H - y0, 'rgba(0,0,0,0.92)')  // 右断壁
    R.rect(sx, y0, TILE, 1, 'rgba(0,0,0,0.92)')                 // 坑口
  }
}

/** 按主题铺设地表点缀（确定性伪随机，保证每帧稳定） */
function drawSurfaceDeco(g, R, st) {
  const D = R.sprites.deco
  if (!D) return
  const bg = st.stage.bg
  const c0 = Math.max(0, Math.floor(g.camX / TILE) - 1)
  const c1 = Math.min(st.cols - 1, c0 + Math.ceil(VIEW_W / TILE) + 2)
  for (let c = c0; c <= c1; c++) {
    let r = -1
    for (let k = 0; k < GRID_H; k++) {
      const t = st.grid[k * st.cols + c]
      if (t !== TT.EMPTY && t !== TT.WATER && t !== TT.BRIDGE) { r = k; break }
    }
    if (r < 0) continue
    const sx = c * TILE - g.camX
    const sy = HUD_H + r * TILE
    const n = Math.imul(c, 2654435761) >>> 0
    const h = n % 100
    if (bg === 'snow') {
      if (h < 30) R.drawSprite(D.snow[n % 3], sx - 2, sy - 9)
      else if (h < 35) R.drawSprite(D.rock[n % 3], sx - 2, sy - 11)
    } else if (bg === 'alien') {
      if (h < 24) R.drawSprite(D.pod[n % 3], sx + 1, sy - 15)
      else if (h < 30) R.drawSprite(D.spike[n % 3], sx + 4, sy - 15)
    } else {
      if (h < 34) R.drawSprite(D.grass[n % 3], sx + (n % 5), sy - 7)
      else if (h < 40) R.drawSprite(D.bush[n % 3], sx - 2, sy - 13)
      else if (h < 44) R.drawSprite(D.rock[n % 3], sx - 2, sy - 11)
    }
  }
}

function drawWaterOverlay(g, R, st) {
  // 玩家在水里时的水面覆盖效果
  for (const p of g.players) {
    if (!p.inWater) continue
    const sy = st.waterSurfaceAt(p.cx)
    if (sy == null) continue
    const L = R.lctx
    L.save()
    L.globalAlpha = 0.45
    L.fillStyle = '#0058f8'
    L.fillRect(0, sy, VIEW_W, VIEW_H - sy)
    L.restore()
    R.rect(0, sy, VIEW_W, 1, '#a8e0fc')
    for (let i = 0; i < 8; i++) {
      const x = ((g.t * 1.4 + i * 34) % (VIEW_W + 40)) - 20
      R.rect(x, sy + 6 + Math.sin(g.t / 10 + i) * 2, 12, 1, '#a8e0fc')
    }
  }
}

/** 多层瀑布水幕（远景静态 → 近景流动，带底部泡沫） */
function drawWaterfall(R, g) {
  const L = R.lctx
  const layers = [
    { p: 0.34, w: 30, gap: 88, a: 0.40, top: HUD_H + 4, c1: '#8cc8e8', c2: '#d8f0fc', sp: 3.5 },
    { p: 0.52, w: 20, gap: 106, a: 0.60, top: HUD_H + 2, c1: '#6aa8d8', c2: '#b8e4fc', sp: 5.5 },
    { p: 0.72, w: 13, gap: 140, a: 0.82, top: HUD_H, c1: '#4a88c8', c2: '#e8f8ff', sp: 7.5 },
  ]
  for (const ly of layers) {
    const period = ly.w + ly.gap
    const off = -((g.camX * ly.p) % period)
    const n = Math.ceil(VIEW_W / period) + 2
    L.save()
    L.globalAlpha = ly.a
    for (let i = -1; i < n; i++) {
      const x = off + i * period
      const subW = Math.max(2, Math.floor(ly.w / 4))
      // 主水幕
      L.fillStyle = ly.c1
      L.fillRect(x, ly.top, ly.w, VIEW_H - ly.top)
      // 流动水线
      L.fillStyle = ly.c2
      for (let k = 0; k < 4; k++) {
        const lx = x + 2 + k * subW
        const ph = ((g.t * ly.sp + k * 23 + i * 11) % 44) - 44
        for (let y = ly.top + ph; y < VIEW_H; y += 44) {
          if (y < ly.top) continue
          L.fillRect(lx, y, 2, 18)
        }
      }
      // 底部水花
      for (let k = 0; k < 5; k++) {
        const fx = x + k * (ly.w / 5)
        const fy = VIEW_H - 26 + ((g.t * ly.sp + k * 13) % 12) * 0.6
        L.fillRect(fx, fy, 4, 3)
      }
      // 顶部崖壁（避免水幕从天上掉下来）
      L.fillStyle = '#2c5850'
      L.fillRect(x - 4, HUD_H, ly.w + 8, 5)
    }
    L.restore()
  }
}

/* ============================================================
   玩家
   ============================================================ */
function drawPlayer(g, R, p) {
  const S = R.sprites
  const sx = Math.round(p.x - g.camX)
  const sy = Math.round(p.y)

  // 出生闪烁 / 无敌闪烁
  if (p.spawnT > 0) {
    if ((g.t >> 1) % 2 === 0) return
  } else if (p.invuln > 0 && !p.dead) {
    if ((g.t >> 1) % 2 === 0) return
  }

  const key = poseKey(p.pose, p.aim)
  let sp = S.player[key] || S.player.stand
  if (p.flash > 0 && S.playerShoot[key]) sp = S.playerShoot[key]

  // 水中：只画上半身（裁掉水下部分）
  if (p.inWater) {
    const waterY = g.side.waterSurfaceAt(p.cx)
    if (waterY != null) {
      R.drawSprite(S.player.swim, sx, sy)
      // 水花
      if (Math.abs(p.vx) > 0.4 && g.t % 6 === 0) {
        g.effects.push(new Effect({
          kind: 'spark', x: p.cx, y: waterY, life: 10,
        }))
      }
      drawBarrier(g, R, p, sx, sy)
      return
    }
  }

  R.drawSprite(sp, sx, sy, p.facing < 0)

  // 枪口火焰
  if (p.flash > 0) {
    const fx = sx + (p.facing > 0 ? 14 : -2)
    const fy = sy + (p.prone ? 5 : 9)
    R.rect(fx, fy, 4, 3, '#f8d878')
    R.rect(fx + 1, fy + 1, 2, 1, '#fcfcfc')
  }

  drawBarrier(g, R, p, sx, sy)
}

function drawBarrier(g, R, p, sx, sy) {
  if (p.barrier <= 0) return
  const L = R.lctx
  const cx = Math.round(p.x - g.camX + p.w / 2)
  const cy = Math.round(p.y + p.h / 2)
  const r = 18 + Math.sin(g.t / 4) * 1.5
  L.save()
  L.globalAlpha = 0.55 + Math.sin(g.t / 5) * 0.2
  L.strokeStyle = '#a8e0fc'
  L.lineWidth = 1
  L.beginPath()
  L.arc(cx, cy, r, 0, Math.PI * 2)
  L.stroke()
  L.globalAlpha = 0.16
  L.fillStyle = '#3cbcfc'
  L.fill()
  L.restore()
}

/**
 * 姿态 + 瞄准 → 精灵 key
 * aim: -2 正上 / -1 斜上 / 0 平射 / 1 斜下 / 2 正下
 */
function poseKey(pose, aim) {
  if (pose === 'prone') return 'prone'
  if (pose === 'swim') return 'swim'
  if (pose === 'die') return 'die'
  const isRun = pose.startsWith('run')
  const base = isRun ? 'run' : pose          // stand | jump | fall
  const suf = aim === -2 ? 'Up' : aim === -1 ? 'UpDiag' : aim === 1 ? 'DownDiag' : aim === 2 ? 'Down' : ''
  if (!suf) return isRun ? pose : base       // 跑动平射保留 4 帧动画
  return base + suf
}

/* ============================================================
   敌人
   ============================================================ */
function drawEnemy(g, R, e) {
  const S = R.sprites
  const sx = Math.round(e.x - g.camX)
  const sy = Math.round(e.y)
  if (sx < -40 || sx > VIEW_W + 40) return

  const set = S.enemySets?.[e.type] || S.enemy || S.enemySets?.soldier
  if (!set) return

  if (e.dead) {
    // 死亡：翻滚下坠
    const t = e.deadTimer || 0
    R.drawSprite(set.die, sx, sy + Math.min(20, t * 1.5), t % 10 < 5)
    return
  }

  const key = poseKey(e.pose, e.aim)
  let sp = set[key] || set.stand

  // 中弹闪白
  if (e.flash > 0 && ((g.t >> 1) % 2 === 0)) {
    sp = set.flashWhite
  }
  R.drawSprite(sp, sx, sy, e.facing > 0)

  // 开枪火焰
  if (e.muzzle > 0) {
    const fx = sx + (e.facing > 0 ? 14 : -2)
    R.rect(fx, sy + 9, 4, 3, '#f8d878')
  }
  // 血条（Boss 级敌人）
  if (e.maxHp > 3 && !e.dead) {
    R.rect(sx, sy - 4, e.w, 2, '#000')
    R.rect(sx, sy - 4, Math.round(e.w * (e.hp / e.maxHp)), 2, '#e83820')
  }
}

/* ============================================================
   子弹
   ============================================================ */
function drawBullet(g, R, b) {
  const S = R.sprites
  const sx = Math.round(b.x - g.camX - (b.type === 'laser' ? 6 : 4))
  const sy = Math.round(b.y - 4)
  let sp
  switch (b.type) {
    case 'spread': sp = S.bullet.spread; break
    case 'fire': sp = S.bullet.fire[(b.frame >> 1) & 3]; break
    case 'laser': sp = S.bullet.laser; break
    case 'enemy': sp = S.bullet.enemy; break
    case 'grenade': sp = S.grenade; break
    case 'cannon': sp = S.cannonBall; break
    default: sp = S.bullet.normal
  }
  if (b.type === 'fire') {
    // 火球旋转：用 4 帧循环模拟
    R.drawSprite(sp, sx, sy)
  } else {
    R.drawSprite(sp, sx, sy, b.vx < 0)
  }
}

/* ============================================================
   特效
   ============================================================ */
function drawEffect(g, R, fx) {
  const S = R.sprites
  const sx = Math.round(fx.x - g.camX)
  const sy = Math.round(fx.y)
  if (fx.kind === 'explode' || fx.kind === 'bigExplode') {
    const frames = fx.big ? S.explosionBig : S.explosion
    const f = Math.min(3, fx.frame)
    R.drawSprite(frames[f], sx - 12, sy - 12)
  } else if (fx.kind === 'spark') {
    R.rect(sx, sy, 2, 2, '#a8e0fc')
  } else if (fx.kind === 'score') {
    R.text(fx.text, sx, sy, 'small', '#fcfcfc', 'center')
  }
}

/* ============================================================
   Boss
   ============================================================ */
function drawBoss(g, R, b) {
  const sx = Math.round(b.x - g.camX)
  const sy = Math.round(b.y)
  const L = R.lctx

  if (b.type === 'gate') drawGate(g, R, b, sx, sy)
  else if (b.type === 'wall') drawWall(g, R, b, sx, sy)
  else if (b.type === 'emperor') drawEmperor(g, R, b, sx, sy)

  // 血条
  if (!b.dead && b.phase !== 9) {
    const bw = 80
    const bx = VIEW_W / 2 - bw / 2
    const by = HUD_H + 4
    R.rect(bx - 1, by - 1, bw + 2, 6, '#000')
    R.rect(bx, by, bw, 4, '#3c3c54')
    R.rect(bx, by, Math.round(bw * Math.max(0, b.hp / b.maxHp)), 4, '#e83820')
  }
}

function drawGate(g, R, b, sx, sy) {
  const L = R.lctx
  const w = b.w, h = b.h
  const open = b.phase === 1
  // 门框
  R.rect(sx, sy, w, h, '#3c3c54')
  R.rect(sx + 2, sy + 2, w - 4, h - 4, '#9494b8')
  R.rect(sx + 4, sy + 4, w - 8, h - 8, '#000000')
  // 装甲条纹
  for (let i = 0; i < 5; i++) {
    R.rect(sx + 6, sy + 8 + i * 16, w - 12, 4, '#7c7c7c')
  }
  // 核心（开启时露出）
  const cy = sy + h / 2
  if (open) {
    const pulse = 0.6 + Math.sin(g.t / 5) * 0.4
    R.rect(sx + 8, cy - 14, w - 16, 28, '#000000')
    R.rect(sx + 12, cy - 10, w - 24, 20, `rgba(232,56,32,${pulse})`)
    R.rect(sx + 16, cy - 6, w - 32, 12, `rgba(248,216,120,${pulse})`)
    // 两个炮口
    R.rect(sx - 2, cy - 24, 8, 12, '#7c7c7c')
    R.rect(sx - 2, cy + 12, 8, 12, '#7c7c7c')
    if (b.shootCd < 8) {
      R.rect(sx - 8, cy - 21, 6, 6, '#f8d878')
      R.rect(sx - 8, cy + 15, 6, 6, '#f8d878')
    }
  } else {
    // 关闭：厚装甲
    R.rect(sx + 6, cy - 18, w - 12, 36, '#7c7c7c')
    R.rect(sx + 10, cy - 14, w - 20, 28, '#3c3c54')
    R.rect(sx + 14, cy - 10, w - 28, 20, '#9494b8')
    R.rect(sx + 8, sy + 6, w - 16, 3, '#e83820')
  }
  if (b.flash > 0) {
    L.save(); L.globalAlpha = 0.5; R.rect(sx, sy, w, h, '#fcfcfc'); L.restore()
  }
  if (b.dead) {
    // 爆炸中
    const f = Math.min(3, Math.floor((b.deadTimer || 0) / 8))
    R.drawSprite(R.sprites.explosionBig[f], sx + w / 2 - 12, sy + h / 2 - 12)
  }
}

function drawWall(g, R, b, sx, sy) {
  const w = b.w, h = b.h
  R.rect(sx, sy, w, h, '#000000')
  R.rect(sx + 2, sy + 2, w - 4, h - 4, '#3c3c54')
  R.rect(sx + 4, sy + 4, w - 8, h - 8, '#9494b8')
  // 装甲块
  for (let i = 0; i < 6; i++) {
    R.rect(sx + 6, sy + 6 + i * 15, w - 12, 11, i % 2 ? '#7c7c7c' : '#9494b8')
    R.rect(sx + 6, sy + 6 + i * 15, w - 12, 1, '#000')
  }
  // 三个炮口
  for (const m of b.mouths) {
    const mx = sx + m.ox, my = sy + m.oy
    if (!m.alive) {
      R.rect(mx, my, 16, 16, '#000000')
      R.rect(mx + 2, my + 2, 12, 12, '#3c3c54')
      continue
    }
    R.rect(mx, my, 16, 16, '#000000')
    R.rect(mx + 1, my + 1, 14, 14, '#503000')
    R.rect(mx + 3, my + 3, 10, 10, '#000')
    const glow = m.cd < 14 ? '#f8d878' : '#e83820'
    R.rect(mx + 5, my + 5, 6, 6, glow)
    if (m.cd < 10) R.rect(mx + 6, my + 6, 4, 4, '#fcfcfc')
  }
  // 顶部核心
  const coreY = sy + 6
  R.rect(sx + 14, coreY, w - 28, 8, '#000')
  const r = Math.max(0, b.hp / b.maxHp)
  R.rect(sx + 16, coreY + 2, Math.round((w - 32) * r), 4, '#00a800')
  if (b.flash > 0) {
    R.lctx.save(); R.lctx.globalAlpha = 0.45
    R.rect(sx, sy, w, h, '#fcfcfc'); R.lctx.restore()
  }
  if (b.dead) {
    const f = Math.min(3, Math.floor((b.deadTimer || 0) / 8))
    R.drawSprite(R.sprites.explosionBig[f], sx + w / 2 - 12, sy + h / 2 - 12)
  }
}

function drawEmperor(g, R, b, sx, sy) {
  const L = R.lctx
  const cx = sx + b.w / 2, cy = sy + b.h / 2
  if (b.phase === 9) {
    // 死亡：连续爆炸
    for (let i = 0; i < 4; i++) {
      const f = Math.min(3, Math.floor((b.phaseT + i * 6) / 6))
      if (f > 3) continue
      R.drawSprite(R.sprites.explosionBig[f],
        cx - 12 + Math.sin(i * 2.1) * 18, cy - 12 + Math.cos(i * 1.7) * 16)
    }
    return
  }
  if (b.phase === 0) {
    // 茧
    R.rect(sx + 6, sy + 4, b.w - 12, b.h - 8, '#6844fc')
    R.rect(sx + 10, sy + 8, b.w - 20, b.h - 16, '#a03090')
    R.rect(sx + 14, sy + 14, b.w - 28, b.h - 28, '#f878f8')
    const pulse = Math.sin(g.t / 8) * 2
    R.rect(sx + 18, sy + 20 + pulse, b.w - 36, 8, '#f8d878')
    return
  }
  // 异形皇帝：头 + 眼 + 触手
  const breathe = Math.sin(g.t / 16) * 2
  // 触手
  for (let i = 0; i < b.tentacles; i++) {
    const a = (i / b.tentacles) * Math.PI * 2 + g.t / 40
    const len = 26 + Math.sin(g.t / 12 + i) * 6
    const x0 = cx + Math.cos(a) * 16
    const y0 = cy + Math.sin(a) * 14
    for (let t = 4; t < len; t += 2) {
      const wob = Math.sin(g.t / 8 + t / 5 + i) * 3
      R.rect(
        x0 + Math.cos(a) * t - Math.sin(a) * wob,
        y0 + Math.sin(a) * t + Math.cos(a) * wob + breathe,
        3, 3, i % 2 ? '#a03090' : '#6844fc'
      )
    }
  }
  // 头
  R.rect(sx + 8, sy + 8 + breathe, b.w - 16, b.h - 16, '#401060')
  R.rect(sx + 12, sy + 12 + breathe, b.w - 24, b.h - 24, '#702090')
  // 眼（phase>=1 睁开）
  const eyeH = Math.round(2 + b.eyeOpen * 10)
  R.rect(sx + 16, cy - eyeH / 2 + breathe, b.w - 32, eyeH, '#000')
  if (b.eyeOpen > 0.3) {
    R.rect(sx + 20, cy - eyeH / 2 + 2 + breathe, b.w - 40, eyeH - 4, '#e83820')
    R.rect(sx + 24, cy - 2 + breathe, 8, 4, '#fcfcfc')
  }
  // 嘴部獠牙
  for (let i = 0; i < 5; i++) {
    R.rect(sx + 14 + i * 7, sy + b.h - 18 + breathe, 4, 8, '#fcfcfc')
  }
  if (b.flash > 0) {
    L.save(); L.globalAlpha = 0.5
    R.rect(sx, sy, b.w, b.h, '#fcfcfc'); L.restore()
  }
}

/* ============================================================
   关卡开场信息
   ============================================================ */
function drawStageIntro(g, R) {
  const st = STAGES[g.stageIndex] || g.side?.stage
  const alpha = Math.min(1, g.stageIntroT / 20)
  const L = R.lctx
  L.save()
  L.globalAlpha = alpha
  R.rect(0, 0, VIEW_W, VIEW_H, '#000000')
  R.text(`STAGE ${st.id}`, VIEW_W / 2, 70, 'huge', '#fcfcfc', 'center')
  R.text(st.name, VIEW_W / 2, 92, 'huge', '#f8d878', 'center')
  R.text(st.cnName, VIEW_W / 2, 120, 'small', '#a8e0fc', 'center')
  L.restore()
}
