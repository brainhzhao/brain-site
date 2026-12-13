/**
 * 基地关渲染（伪 3D）：透视房间、炮台、核心、通道门
 */

import { VIEW_W, VIEW_H, HUD_H, WEAPON } from './constants.js'
import { project, HORIZON_Y, FLOOR_Y } from './baseStage.js'
import { C } from './sprite.js'

export function renderBase(g, R) {
  const st = g.base
  const S = R.sprites
  const L = R.lctx

  // 背景：黑暗
  R.clear('#000000')
  // 天花板渐变
  const grd = L.createLinearGradient(0, HUD_H, 0, HORIZON_Y)
  grd.addColorStop(0, '#050510')
  grd.addColorStop(1, '#1c1c3c')
  L.fillStyle = grd
  L.fillRect(0, HUD_H, VIEW_W, HORIZON_Y - HUD_H)

  // 地板渐变
  const g2 = L.createLinearGradient(0, HORIZON_Y, 0, VIEW_H)
  g2.addColorStop(0, '#2c2c4c')
  g2.addColorStop(1, '#0c0c1c')
  L.fillStyle = g2
  L.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y)

  // 消失点光晕
  const glow = L.createRadialGradient(VIEW_W / 2, HORIZON_Y, 2, VIEW_W / 2, HORIZON_Y, 90)
  glow.addColorStop(0, 'rgba(120,160,255,0.35)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  L.fillStyle = glow
  L.fillRect(VIEW_W / 2 - 90, HORIZON_Y - 60, 180, 120)

  // 透视网格（地板 / 天花板 / 侧墙）
  drawPerspectiveGrid(g, R, st)

  // 侧墙上的管道 / 灯（随 z 推进移动）
  drawWallDecor(g, R, st)

  // 远端通道门
  drawExit(g, R, st)

  // 核心
  if (st.room?.core && !st.room.core.dead) drawCore(g, R, st, st.room.core)

  // 炮台（按 z 从远到近绘制，保证遮挡正确）
  const turrets = [...(st.room?.turrets || [])]
    .filter(t => !t.dead)
    .map(t => ({ t, z: t.z - st.z }))
    .sort((a, b) => b.z - a.z)
  for (const { t, z } of turrets) drawTurret(g, R, t, z)

  for (const s of (st.room?.gunships || [])) {
    if (s.dead) continue
    drawGunship(g, R, s, s.z - st.z)
  }

  // 敌人子弹（3D 生成，屏幕空间飞行）
  for (const b of g.bullets) {
    if (b.friendly) continue
    drawEnemyBullet(g, R, b)
  }

  // 玩家子弹（从下往上飞，向消失点收缩）
  for (const b of g.bullets) {
    if (!b.friendly) continue
    drawPlayerBullet(g, R, b)
  }

  // 玩家
  drawPlayer3D(g, R, g.player)

  // 特效
  for (const fx of g.effects) {
    if (fx.kind === 'explode' || fx.kind === 'bigExplode') {
      const frames = fx.big ? S.explosionBig : S.explosion
      R.drawSprite(frames[Math.min(3, fx.frame)], fx.x - 12, fx.y - 12)
    } else if (fx.kind === 'spark') {
      R.rect(fx.x, fx.y, 2, 2, '#a8e0fc')
    }
  }

  // 房间提示
  if (st.messageT > 0) {
    const a = Math.min(1, st.messageT / 20)
    L.save(); L.globalAlpha = a
    R.text(st.message, VIEW_W / 2, HUD_H + 24, 'huge', '#f8d878', 'center')
    L.restore()
  }
}

/* ---------- 透视结构 ---------- */
function drawPerspectiveGrid(g, R, st) {
  const L = R.lctx
  const dz = 40
  const z0 = Math.floor(st.z / dz) * dz

  // 地板横线
  for (let i = 12; i >= 0; i--) {
    const z = z0 + i * dz
    if (z - st.z < -30) continue
    const pr = project(0, z - st.z)
    if (pr.sy < HORIZON_Y) continue
    L.strokeStyle = `rgba(148,148,184,${0.12 + 0.3 * (1 - i / 12)})`
    L.lineWidth = 1
    L.beginPath()
    L.moveTo(0, Math.round(pr.sy) + 0.5)
    L.lineTo(VIEW_W, Math.round(pr.sy) + 0.5)
    L.stroke()
  }

  // 天花板横线
  for (let i = 12; i >= 0; i--) {
    const z = z0 + i * dz
    if (z - st.z < -30) continue
    const pr = project(0, z - st.z)
    const cy = HORIZON_Y - (pr.sy - HORIZON_Y) * 0.72
    if (cy > HORIZON_Y) continue
    L.strokeStyle = `rgba(120,120,180,${0.08 + 0.18 * (1 - i / 12)})`
    L.beginPath()
    L.moveTo(0, Math.round(cy) + 0.5)
    L.lineTo(VIEW_W, Math.round(cy) + 0.5)
    L.stroke()
  }

  // 纵向透视线（左右墙）
  for (let k = -3; k <= 3; k++) {
    const xw = k * 110
    const a = project(xw, 0)
    const b = project(xw, 520)
    L.strokeStyle = 'rgba(120,120,180,0.14)'
    L.beginPath()
    L.moveTo(a.sx, HORIZON_Y + (FLOOR_Y - HORIZON_Y) * a.s)
    L.lineTo(b.sx, HORIZON_Y + (FLOOR_Y - HORIZON_Y) * b.s)
    L.stroke()
  }

  // 侧墙（梯形填充）
  for (const side of [-1, 1]) {
    const near = project(side * 150, 0)
    const far = project(side * 150, 520)
    const ny1 = HORIZON_Y + (FLOOR_Y - HORIZON_Y) * near.s
    const ny2 = HORIZON_Y - (FLOOR_Y - HORIZON_Y) * near.s * 0.72
    const fy1 = HORIZON_Y + (FLOOR_Y - HORIZON_Y) * far.s
    const fy2 = HORIZON_Y - (FLOOR_Y - HORIZON_Y) * far.s * 0.72
    L.fillStyle = 'rgba(28,28,60,0.85)'
    L.beginPath()
    L.moveTo(near.sx, ny1)
    L.lineTo(near.sx, ny2)
    L.lineTo(far.sx, fy2)
    L.lineTo(far.sx, fy1)
    L.closePath()
    L.fill()
  }
}

function drawWallDecor(g, R, st) {
  const L = R.lctx
  const dz = 60
  const z0 = Math.floor(st.z / dz) * dz
  for (let i = 10; i >= 0; i--) {
    const z = z0 + i * dz
    const rel = z - st.z
    if (rel < -40 || rel > 600) continue
    const pr = project(0, rel)
    const s = pr.s
    if (s < 0.05) continue
    // 左右壁灯
    for (const side of [-1, 1]) {
      const p = project(side * 150, rel)
      const y = HORIZON_Y - (FLOOR_Y - HORIZON_Y) * s * 0.35
      const sz = Math.max(1, Math.round(4 * s))
      const blink = ((g.t / 20 + i) | 0) % 3 !== 0
      L.fillStyle = blink ? '#f8d878' : '#a07830'
      L.fillRect(Math.round(p.sx - sz / 2), Math.round(y), sz, sz)
    }
    // 地面管道
    const y = HORIZON_Y + (FLOOR_Y - HORIZON_Y) * s
    L.fillStyle = `rgba(60,60,84,${0.3 + 0.4 * s})`
    L.fillRect(0, Math.round(y), VIEW_W, Math.max(1, Math.round(2 * s)))
  }
}

function drawExit(g, R, st) {
  const L = R.lctx
  const rel = Math.max(6, (st.roomDepth || 340) - st.z)
  const pr = project(0, rel)
  const s = pr.s
  const w = Math.max(6, Math.round(120 * s))
  const h = Math.max(8, Math.round(90 * s))
  const x = VIEW_W / 2 - w / 2
  const y = HORIZON_Y - h * 0.35
  // 门框
  L.fillStyle = '#000000'
  L.fillRect(x - 2, y - 2, w + 4, h + 4)
  L.fillStyle = '#3c3c54'
  L.fillRect(x, y, w, h)
  L.fillStyle = '#9494b8'
  L.fillRect(x + 2, y + 2, w - 4, h - 4)
  // 门内光
  const open = st.room?.cleared
  L.fillStyle = open ? '#f8d878' : '#1c1c3c'
  L.fillRect(x + 6, y + 6, w - 12, h - 12)
  if (open) {
    const pulse = 0.5 + Math.sin(g.t / 6) * 0.5
    L.save()
    L.globalAlpha = 0.5 + pulse * 0.4
    L.fillStyle = '#fcfcfc'
    L.fillRect(x + 8, y + 8, w - 16, h - 16)
    L.restore()
  } else {
    // 关闭：X 形封锁
    L.strokeStyle = '#e83820'
    L.lineWidth = Math.max(1, Math.round(2 * s))
    L.beginPath()
    L.moveTo(x + 6, y + 6); L.lineTo(x + w - 6, y + h - 6)
    L.moveTo(x + w - 6, y + 6); L.lineTo(x + 6, y + h - 6)
    L.stroke()
  }
}

/* ---------- 3D 物件 ---------- */
function drawTurret(g, R, t, z) {
  const L = R.lctx
  const pr = project(t.x, z, 0)
  const s = pr.s
  if (s <= 0.04) return
  const w = Math.max(2, Math.round(16 * s))
  const h = Math.max(2, Math.round(16 * s))
  const x = Math.round(pr.sx - w / 2)
  const y = Math.round(pr.sy - h)

  const S = R.sprites
  if (w >= 8) {
    R.drawSprite(S.turret, x, y)
  } else {
    L.fillStyle = '#9494b8'
    L.fillRect(x, y, w, h)
    L.fillStyle = '#3c3c54'
    L.fillRect(x + Math.round(w * 0.2), y + Math.round(h * 0.2), Math.max(1, Math.round(w * 0.6)), Math.max(1, Math.round(h * 0.6)))
  }
  // 开火闪光
  if (t.open > 4) {
    const fw = Math.max(2, Math.round(8 * s))
    L.fillStyle = '#f8d878'
    L.fillRect(Math.round(pr.sx - fw / 2), y + Math.round(h * 0.3), fw, Math.max(1, Math.round(fw * 0.6)))
  }
  if (t.flash > 0) {
    L.save(); L.globalAlpha = 0.6
    L.fillStyle = '#fcfcfc'; L.fillRect(x, y, w, h); L.restore()
  }
  // 血条
  if (t.hp < t.maxHp && w > 8) {
    const bw = w
    L.fillStyle = '#000'; L.fillRect(x, y - 3, bw, 2)
    L.fillStyle = '#e83820'; L.fillRect(x, y - 3, Math.round(bw * (t.hp / t.maxHp)), 2)
  }
}

function drawCore(g, R, st, c) {
  const L = R.lctx
  const z = c.z - st.z
  const pr = project(c.x, z, 0)
  const s = pr.s
  if (s <= 0.03) return
  const w = Math.max(3, Math.round(c.w * s))
  const h = Math.max(3, Math.round(c.h * s))
  const cx = Math.round(pr.sx)
  const cy = Math.round(pr.sy - h * 0.5)

  // 外壳
  L.fillStyle = '#000000'
  L.fillRect(cx - w / 2 - 1, cy - h / 2 - 1, w + 2, h + 2)
  L.fillStyle = '#3c3c54'
  L.fillRect(cx - w / 2, cy - h / 2, w, h)
  L.fillStyle = '#9494b8'
  L.fillRect(cx - w / 2 + 1, cy - h / 2 + 1, w - 2, h - 2)

  // 能量核心（开合）
  const open = ((c.t / 50) | 0) % 2 === 0
  const iw = Math.max(1, Math.round((w - 6) * 0.8))
  const ih = Math.max(1, Math.round((h - 6) * 0.8))
  if (open) {
    const pulse = 0.6 + Math.sin(g.t / 4) * 0.4
    L.fillStyle = `rgba(232,56,32,${pulse})`
    L.fillRect(cx - iw / 2, cy - ih / 2, iw, ih)
    L.fillStyle = `rgba(248,216,120,${pulse * 0.9})`
    L.fillRect(cx - iw / 4, cy - ih / 4, iw / 2, ih / 2)
  } else {
    L.fillStyle = '#1c1c3c'
    L.fillRect(cx - iw / 2, cy - ih / 2, iw, ih)
  }
  if (c.flash > 0) {
    L.save(); L.globalAlpha = 0.6
    L.fillStyle = '#fcfcfc'
    L.fillRect(cx - w / 2, cy - h / 2, w, h); L.restore()
  }
  // 血条
  const bw = Math.max(20, w)
  L.fillStyle = '#000'; L.fillRect(cx - bw / 2, cy - h / 2 - 6, bw, 3)
  L.fillStyle = '#e83820'; L.fillRect(cx - bw / 2, cy - h / 2 - 6, Math.round(bw * (c.hp / c.maxHp)), 3)
}

function drawGunship(g, R, s, z) {
  const L = R.lctx
  const pr = project(s.x, z, 10)
  const sc = pr.s
  if (sc <= 0.04) return
  const w = Math.max(3, Math.round(16 * sc))
  const h = Math.max(2, Math.round(12 * sc))
  const x = Math.round(pr.sx - w / 2)
  const y = Math.round(pr.sy - h)
  if (w >= 10) R.drawSprite(R.sprites.gunShip, x, y)
  else {
    L.fillStyle = '#9494b8'; L.fillRect(x, y, w, h)
    L.fillStyle = '#3c3c54'; L.fillRect(x + 1, y + 2, Math.max(1, w - 2), Math.max(1, h - 4))
  }
  if (s.flash > 0) {
    L.save(); L.globalAlpha = 0.6; L.fillStyle = '#fcfcfc'
    L.fillRect(x, y, w, h); L.restore()
  }
}

/* ---------- 子弹 ---------- */
function drawPlayerBullet(g, R, b) {
  const L = R.lctx
  // 玩家子弹在 3D 场景里向消失点飞：用屏幕空间 + 收缩表现
  const prog = 1 - Math.max(0, b.life) / (b.maxLife || 90)
  const shrink = 1 - prog * 0.55
  const w = Math.max(1, Math.round(5 * shrink))
  const h = Math.max(1, Math.round(3 * shrink))
  L.fillStyle = b.type === 'laser' ? '#a8e0fc' : (b.type === 'spread' ? '#f8d878' : '#fcfcfc')
  L.fillRect(Math.round(b.x - w / 2), Math.round(b.y - h / 2), w, h)
  if (b.type === 'laser') {
    L.fillStyle = '#3cbcfc'
    L.fillRect(Math.round(b.x - w / 2), Math.round(b.y - h / 2 - 1), w, 1)
  }
}

function drawEnemyBullet(g, R, b) {
  const L = R.lctx
  const pulse = (g.t >> 1) % 2 === 0
  L.fillStyle = pulse ? '#f878f8' : '#fcfcfc'
  L.fillRect(Math.round(b.x - 3), Math.round(b.y - 2), 6, 4)
  L.fillStyle = '#a81000'
  L.fillRect(Math.round(b.x - 3), Math.round(b.y - 2), 6, 1)
}

/* ---------- 玩家 ---------- */
function drawPlayer3D(g, R, p) {
  const L = R.lctx
  const S = R.sprites
  if (p.dead) {
    R.drawSprite(S.player.die, Math.round(p.x), Math.round(p.y))
    return
  }
  if (p.invuln > 0 && (g.t >> 1) % 2 === 0) return
  if (p.spawnT > 0 && (g.t >> 1) % 2 === 0) return

  const key = p.prone ? 'prone' : (p.onGround ? (Math.abs(p.vx) > 0.1 ? 'run0' : 'stand') : 'jump')
  let sp = S.player[key] || S.player.stand
  if (p.flash > 0 && S.playerShoot[key]) sp = S.playerShoot[key]
  R.drawSprite(sp, Math.round(p.x), Math.round(p.y), p.facing < 0)

  if (p.flash > 0) {
    const fx = p.x + (p.facing > 0 ? 14 : -2)
    R.rect(fx, p.y + 9, 4, 3, '#f8d878')
  }
  // 护罩
  if (p.barrier > 0) {
    L.save()
    L.globalAlpha = 0.5 + Math.sin(g.t / 5) * 0.2
    L.strokeStyle = '#a8e0fc'
    L.beginPath()
    L.arc(p.x + 8, p.y + 13, 18, 0, Math.PI * 2)
    L.stroke()
    L.restore()
  }
}
