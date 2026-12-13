/**
 * UI 渲染：标题、简报、HUD、暂停、通关、Game Over、结局
 */

import { VIEW_W, VIEW_H, HUD_H, WEAPON, PLAYER } from './constants.js'
import { STAGES } from './levels.js'

const WEAPON_LABEL = {
  [WEAPON.NORMAL]: 'N',
  [WEAPON.MACHINE]: 'M',
  [WEAPON.SPREAD]: 'S',
  [WEAPON.FIRE]: 'F',
  [WEAPON.LASER]: 'L',
  [WEAPON.RAPID]: 'R',
  [WEAPON.BARRIER]: 'B',
}

/* ============================================================
   HUD
   ============================================================ */
export function renderHUD(g, R) {
  // 顶部条
  R.rect(0, 0, VIEW_W, HUD_H, '#000000')
  R.rect(0, HUD_H - 1, VIEW_W, 1, '#3c3c54')

  // 1P 分数
  R.text('1P', 4, 3, 'huge', '#e83820')
  const scoreStr = String(g.score).padStart(6, '0')
  R.text(scoreStr, 4, 11, 'huge', '#fcfcfc')

  // HI
  R.text('HI', 60, 3, 'huge', '#e83820')
  R.text(String(g.hiScore).padStart(6, '0'), 60, 11, 'huge', '#f8d878')

  // 生命（小兵图标）
  R.text('P', 130, 3, 'huge', '#e83820')
  for (let i = 0; i < Math.min(6, g.lives); i++) {
    const x = 138 + i * 9
    R.rect(x, 3, 7, 7, '#0058f8')
    R.rect(x + 1, 4, 5, 3, '#f8b800')
    R.rect(x + 2, 8, 3, 2, '#0058f8')
  }

  // 武器图标（单字母，与原版一致）
  const wl = WEAPON_LABEL[g.player?.weapon] || 'N'
  R.text('W', 200, 3, 'huge', '#e83820')
  R.text(wl, 203, 11, 'huge', '#58d854')

  // 关卡
  R.text(`ST ${g.stageIndex + 1}`, 224, 3, 'huge', '#3cbcfc')

  // Boss 血条（由 renderSide 绘制）

  // 秘技提示（30 LIVES!）
  if (g.toast && g.toast.t > 0) {
    const blink = g.toast.t > 30 || Math.floor(g.toast.t / 6) % 2 === 0
    if (blink) {
      const tw = g.toast.text.length * 8
      R.rect(VIEW_W / 2 - tw / 2 - 3, HUD_H + 40, tw + 6, 14, '#000000')
      R.text(g.toast.text, VIEW_W / 2, HUD_H + 43, 'huge', '#f8d878', 'center')
    }
  }
}

/* ============================================================
   标题
   ============================================================ */
export function renderTitle(g, R) {
  const L = R.lctx
  const t = g.t

  // 背景：星空 + 远山剪影
  L.fillStyle = '#0000a8'
  L.fillRect(0, 0, VIEW_W, VIEW_H)
  const grd = L.createLinearGradient(0, 0, 0, VIEW_H)
  grd.addColorStop(0, '#000000')
  grd.addColorStop(0.5, '#0000a8')
  grd.addColorStop(1, '#6844fc')
  L.fillStyle = grd
  L.fillRect(0, 0, VIEW_W, VIEW_H)

  // 星
  for (let i = 0; i < 50; i++) {
    const x = (i * 71) % VIEW_W
    const y = (i * 37 + Math.floor(i / 12) * 13) % (VIEW_H - 60)
    const on = ((t / 25 + i) | 0) % 3 !== 0
    L.fillStyle = on ? '#fcfcfc' : '#7c7c7c'
    L.fillRect(x, y, 1, 1)
  }

  // 远山剪影
  L.fillStyle = '#1c1c3c'
  L.beginPath()
  L.moveTo(0, VIEW_H)
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = VIEW_H - 40 - Math.sin(x / 40) * 22 - Math.sin(x / 13) * 8
    L.lineTo(x, y)
  }
  L.lineTo(VIEW_W, VIEW_H)
  L.closePath()
  L.fill()

  // 头盔剪影
  R.drawSprite(g.sprites.helmet, VIEW_W / 2 - 20, 44 + Math.sin(t / 30) * 2)

  // 标题字
  const bob = Math.sin(t / 22) * 1
  R.text('CONTRA', VIEW_W / 2, 92 + bob, 'huge', '#e83820', 'center')
  R.text('CONTRA', VIEW_W / 2, 91 + bob, 'huge', '#f8d878', 'center')

  R.text('魂 斗 罗', VIEW_W / 2, 108, 'small', '#a8e0fc', 'center')

  // 闪烁提示
  if ((t >> 4) % 2 === 0) {
    R.text('PRESS START', VIEW_W / 2, 132, 'huge', '#fcfcfc', 'center')
  }
  R.text('ENTER / J / SPACE', VIEW_W / 2, 148, 'small', '#7c7c7c', 'center')

  R.text(`HI-SCORE  ${String(g.hiScore).padStart(6, '0')}`, VIEW_W / 2, 168, 'small', '#f8d878', 'center')
  R.text('(C) 1987 KONAMI  REIMAGINED', VIEW_W / 2, 200, 'small', '#3c3c54', 'center')

  // 关卡选择提示
  R.text('SELECT STAGE: [ / ]', VIEW_W / 2, 182, 'small', '#9494b8', 'center')
}

/* ============================================================
   简报（关卡开始前）
   ============================================================ */
export function renderBriefing(g, R) {
  const st = STAGES[g.stageIndex]
  const L = R.lctx
  // 半透明黑幕
  L.save()
  L.globalAlpha = 0.55
  L.fillStyle = '#000000'
  L.fillRect(0, 0, VIEW_W, VIEW_H)
  L.restore()

  R.text(`STAGE ${st.id}`, VIEW_W / 2, 60, 'huge', '#fcfcfc', 'center')
  R.text(st.name, VIEW_W / 2, 78, 'huge', '#f8d878', 'center')
  R.text(st.cnName, VIEW_W / 2, 96, 'small', '#a8e0fc', 'center')

  // 地图缩略（简易进度条）
  R.rect(40, 116, 176, 4, '#3c3c54')
  const seg = 176 / 8
  for (let i = 0; i < 8; i++) {
    R.rect(40 + i * seg, 116, seg - 2, 4, i <= g.stageIndex ? '#e83820' : '#3c3c54')
  }
  R.text('MISSION', VIEW_W / 2, 130, 'small', '#9494b8', 'center')

  const lines = briefingText(st.id)
  lines.forEach((l, i) => {
    R.text(l, VIEW_W / 2, 146 + i * 10, 'small', '#a8e0fc', 'center')
  })
}

function briefingText(id) {
  switch (id) {
    case 1: return ['DESTROY THE ENEMY BASE', 'AND THE GATE CANNON']
    case 2: return ['INFILTRATE THE BASE', 'DESTROY ALL TURRETS AND CORES']
    case 3: return ['CROSS THE WATERFALL', 'BREAK THROUGH THE DEFENSE WALL']
    case 4: return ['ADVANCE INTO BASE 2', 'ELIMINATE ALL DEFENSES']
    case 5: return ['FIGHT THROUGH THE SNOW', 'AND REACH THE FINAL BASE']
    case 6: return ['BASE 3 : DEEP DEFENSE', 'SURVIVE THE TURRET STORM']
    case 7: return ['FINAL BASE', 'DESTROY THE ALIEN CORE']
    case 8: return ["ENTER THE ALIEN'S LAIR", 'DEFEAT THE EMPEROR']
    default: return ['']
  }
}

/* ============================================================
   暂停
   ============================================================ */
export function renderPause(g, R) {
  const L = R.lctx
  L.save()
  L.globalAlpha = 0.6
  L.fillStyle = '#000000'
  L.fillRect(0, 0, VIEW_W, VIEW_H)
  L.restore()
  if ((g.t >> 4) % 2 === 0) {
    R.text('PAUSE', VIEW_W / 2, VIEW_H / 2 - 6, 'huge', '#fcfcfc', 'center')
  }
  R.text('START / ESC TO RESUME', VIEW_W / 2, VIEW_H / 2 + 12, 'small', '#9494b8', 'center')
}

/* ============================================================
   通关
   ============================================================ */
export function renderStageClear(g, R) {
  const L = R.lctx
  L.save()
  L.globalAlpha = 0.5
  L.fillStyle = '#000000'
  L.fillRect(0, 0, VIEW_W, VIEW_H)
  L.restore()
  const st = STAGES[g.stageIndex]
  R.text('STAGE CLEAR!', VIEW_W / 2, 76, 'huge', '#58d854', 'center')
  R.text(`STAGE ${st.id} ${st.name}`, VIEW_W / 2, 94, 'small', '#f8d878', 'center')
  R.text(`BONUS ${g.lives} x 1000`, VIEW_W / 2, 112, 'small', '#a8e0fc', 'center')
  if ((g.t >> 4) % 2 === 0 && g.stageClearT > 120) {
    R.text('NEXT STAGE...', VIEW_W / 2, 136, 'huge', '#fcfcfc', 'center')
  }
}

/* ============================================================
   Continue
   ============================================================ */
export function renderContinue(g, R) {
  const L = R.lctx
  L.save()
  L.globalAlpha = 0.65
  L.fillStyle = '#000000'
  L.fillRect(0, 0, VIEW_W, VIEW_H)
  L.restore()
  const left = Math.max(0, 9 - Math.floor(g.continueT / 60))
  R.text('CONTINUE?', VIEW_W / 2, 70, 'huge', '#e83820', 'center')
  R.text(`${left}`, VIEW_W / 2, 92, 'huge', '#fcfcfc', 'center')
  if ((g.t >> 3) % 2 === 0) {
    R.text('PRESS START', VIEW_W / 2, 118, 'huge', '#f8d878', 'center')
  }
  R.text(`REST: ${g.continues}`, VIEW_W / 2, 140, 'small', '#9494b8', 'center')
}

/* ============================================================
   Game Over
   ============================================================ */
export function renderGameOver(g, R) {
  const L = R.lctx
  L.fillStyle = '#000000'
  L.fillRect(0, 0, VIEW_W, VIEW_H)
  R.text('GAME OVER', VIEW_W / 2, 80, 'huge', '#e83820', 'center')
  R.text(`SCORE ${String(g.score).padStart(6, '0')}`, VIEW_W / 2, 104, 'small', '#fcfcfc', 'center')
  R.text(`HI ${String(g.hiScore).padStart(6, '0')}`, VIEW_W / 2, 118, 'small', '#f8d878', 'center')
  if (g.gameOverT > 150 && (g.t >> 4) % 2 === 0) {
    R.text('PRESS START', VIEW_W / 2, 144, 'huge', '#fcfcfc', 'center')
  }
}

/* ============================================================
   通关结局
   ============================================================ */
export function renderEnding(g, R) {
  const L = R.lctx
  const t = g.endingT

  // 渐变天空（黎明）
  const grd = L.createLinearGradient(0, 0, 0, VIEW_H)
  const p = Math.min(1, t / 400)
  grd.addColorStop(0, mix('#000000', '#0058f8', p))
  grd.addColorStop(0.6, mix('#200040', '#f07800', p))
  grd.addColorStop(1, mix('#400060', '#f8d878', p))
  L.fillStyle = grd
  L.fillRect(0, 0, VIEW_W, VIEW_H)

  // 太阳
  if (t > 200) {
    const sy = VIEW_H - 60 - Math.min(40, (t - 200) / 6)
    L.fillStyle = '#f8d878'
    L.beginPath()
    L.arc(VIEW_W / 2, sy, 22, 0, Math.PI * 2)
    L.fill()
  }

  // 地面
  L.fillStyle = '#005800'
  L.fillRect(0, VIEW_H - 60, VIEW_W, 60)
  L.fillStyle = '#00a800'
  L.fillRect(0, VIEW_H - 60, VIEW_W, 4)

  // 直升机（从左飞过）
  const hx = -60 + t * 0.8
  if (t > 120) drawHelicopter(R, hx, 60 + Math.sin(t / 20) * 4)

  // 士兵剪影（1P）
  if (t > 60) {
    const px = VIEW_W / 2 - 8
    R.drawSprite(g.sprites.player.stand, px, VIEW_H - 60 - 24)
  }

  // 文字
  if (t > 40) {
    R.text('CONGRATULATIONS!', VIEW_W / 2, 44, 'huge', '#fcfcfc', 'center')
  }
  if (t > 90) {
    R.text('YOU HAVE DESTROYED', VIEW_W / 2, 80, 'small', '#f8d878', 'center')
    R.text('THE ALIEN EMPEROR', VIEW_W / 2, 92, 'small', '#f8d878', 'center')
  }
  if (t > 150) {
    R.text('AND SAVED THE EARTH', VIEW_W / 2, 104, 'small', '#a8e0fc', 'center')
  }
  if (t > 220) {
    R.text(`FINAL SCORE ${String(g.score).padStart(6, '0')}`, VIEW_W / 2, 130, 'small', '#fcfcfc', 'center')
  }
  if (t > 300 && (t >> 4) % 2 === 0) {
    R.text('PRESS START', VIEW_W / 2, 152, 'huge', '#e83820', 'center')
  }

  // 特效（烟花）
  for (const fx of g.effects) {
    if (fx.kind === 'explode') {
      R.drawSprite(g.sprites.explosion[Math.min(3, fx.frame)], fx.x - 12, fx.y - 12)
    }
  }
}

function drawHelicopter(R, x, y) {
  const L = R.lctx
  // 机身
  L.fillStyle = '#3c3c54'
  L.fillRect(x, y, 34, 12)
  L.fillStyle = '#9494b8'
  L.fillRect(x + 2, y + 2, 30, 8)
  // 尾
  L.fillStyle = '#3c3c54'
  L.fillRect(x + 32, y + 3, 18, 4)
  L.fillRect(x + 48, y, 4, 10)
  // 螺旋桨
  const spin = Math.floor(R.lctx ? (Date.now() / 40) % 2 : 0)
  L.fillStyle = '#7c7c7c'
  L.fillRect(x + 14, y - 4, 2, 4)
  if (spin === 0) {
    L.fillRect(x - 8, y - 6, 44, 2)
  } else {
    L.fillRect(x + 6, y - 6, 16, 2)
  }
  L.fillStyle = '#a8e0fc'
  L.fillRect(x + 22, y + 3, 8, 5)
}

function mix(a, b, p) {
  const pa = hexToRgb(a), pb = hexToRgb(b)
  return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * p)},${Math.round(pa[1] + (pb[1] - pa[1]) * p)},${Math.round(pa[2] + (pb[2] - pa[2]) * p)})`
}

function hexToRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
}
