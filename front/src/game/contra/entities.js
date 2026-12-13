/**
 * 实体定义：玩家、敌人、子弹、道具、爆炸、Boss
 * 只负责状态与逐帧更新，渲染在 render.js
 */

import {
  VIEW_W, VIEW_H, HUD_H, GRAVITY, MAX_FALL, PLAYER, WEAPON,
  WEAPON_COOLDOWN, BULLET_SPEED, SPREAD_SPEED, FIRE_SPEED, LASER_SPEED,
  ENEMY, STAGE_MODE,
} from './constants.js'
import { TILE, GRID_H, TT } from './levels.js'

export const WATER_Y = VIEW_H - 40   // 水面基准（横向关）

/* ============================================================
   工具
   ============================================================ */
let _uid = 1
export const uid = () => _uid++
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const rand = (a, b) => a + Math.random() * (b - a)
export const chance = (p) => Math.random() < p

/* ============================================================
   玩家
   ============================================================ */
export class Player {
  constructor(x, y, idx = 0) {
    this.id = uid()
    this.idx = idx
    this.x = x
    this.y = y
    this.w = PLAYER.W
    this.h = PLAYER.H_STAND
    this.vx = 0
    this.vy = 0
    this.facing = 1
    this.onGround = false
    this.inWater = false
    this.prone = false
    this.dead = false
    this.deadTimer = 0
    this.jumpHold = false
    this.animT = 0
    this.pose = 'stand'
    this.aim = 0          // -1 上, 0 平, 1 下(卧倒射)
    this.shootCd = 0
    this.flash = 0
    this.invuln = 0
    this.barrier = 0      // B 护罩剩余帧
    this.weapon = WEAPON.NORMAL
    this.rapid = false
    this.lives = PLAYER.MAX_LIVES
    this.spawnT = 0
    this.fireAngle = 0
    this.coyote = 0        // 郊狼时间剩余帧
  }

  get cx() { return this.x + this.w / 2 }
  get cy() { return this.y + this.h / 2 }
  get bottom() { return this.y + this.h }

  box() {
    return { x: this.x, y: this.y, w: this.w, h: this.h }
  }

  hitBox() {
    // 受击判定略小于显示
    if (this.prone) return { x: this.x, y: this.y, w: this.w, h: 14 }
    return { x: this.x + 1, y: this.y + 2, w: this.w - 2, h: this.h - 3 }
  }

  updatePose() {
    if (this.dead) { this.pose = 'die'; return }
    if (this.inWater) { this.pose = 'swim'; return }
    if (this.prone) { this.pose = 'prone'; return }
    if (!this.onGround) { this.pose = this.vy < 0 ? 'jump' : 'fall'; return }
    if (Math.abs(this.vx) < 0.08) { this.pose = 'stand'; return }
    const f = Math.floor(this.animT / 5) % 4
    this.pose = ['run0', 'run1', 'run2', 'run3'][f]
  }

  setProne(v) {
    if (this.prone === v) return
    if (v && this.inWater) return
    const oldH = this.h
    this.prone = v
    this.h = v ? PLAYER.H_PRONE : PLAYER.H_STAND
    if (v) this.y += oldH - this.h   // 卧倒时保持脚底不变
    else this.y -= this.h - oldH
  }
}

/* ============================================================
   子弹
   ============================================================ */
export class Bullet {
  constructor(o) {
    this.id = uid()
    this.x = o.x
    this.y = o.y
    this.vx = o.vx
    this.vy = o.vy
    this.type = o.type            // normal|spread|fire|laser|enemy|grenade|cannon
    this.friendly = o.friendly !== false
    this.damage = o.damage ?? 1
    this.life = o.life ?? 90
    this.w = o.w ?? 6
    this.h = o.h ?? 4
    this.dead = false
    this.pierce = o.pierce ?? false   // 激光穿透
    this.spin = o.spin ?? 0
    this.frame = 0
    this.gravity = o.gravity ?? 0
    this.homing = o.homing ?? 0
    this.trail = []
    this.maxLife = this.life
  }

  update(g) {
    this.frame++
    if (this.gravity) this.vy += this.gravity
    this.x += this.vx
    this.y += this.vy
    this.life--
    if (this.life <= 0) this.dead = true
    if (this.x < g.camX - 40 || this.x > g.camX + VIEW_W + 40) this.dead = true
    if (this.y < HUD_H - 20 || this.y > VIEW_H + 30) this.dead = true
    // 火球：沿地面滚动 / 旋转
    if (this.type === 'fire' && this.gravity) {
      this.spin += 0.35
    }
  }

  box() { return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h } }
}

/* ============================================================
   敌人基类
   ============================================================ */
export class Enemy {
  constructor(o) {
    this.id = uid()
    this.type = o.type || ENEMY.SOLDIER
    this.x = o.x
    this.y = o.y
    this.w = o.w ?? (this.type === ENEMY.BOSS ? 48 : 14)
    this.h = o.h ?? (this.type === ENEMY.BOSS ? 40 : 24)
    this.vx = 0
    this.vy = 0
    this.hp = o.hp ?? 1
    this.maxHp = this.hp
    this.facing = o.facing ?? -1
    this.dead = false
    this.remove = false
    this.onGround = false
    this.animT = 0
    this.shootCd = o.shootCd ?? rand(40, 100)
    this.prone = !!o.prone
    this.flash = 0
    this.inWater = false
    this.state = o.state || 'walk'
    this.stateT = 0
    this.pose = 'stand'
    this.z = o.z ?? 0              // 基地关深度
    this.baseX = o.x
    this.patrolMin = o.patrolMin
    this.patrolMax = o.patrolMax
    this.grenadeCd = rand(60, 140)
    this.spawnT = 0
    this.aim = 0
    this.phase = 0
    this.phaseT = 0
    this.hitCd = 0
  }

  get cx() { return this.x + this.w / 2 }
  get cy() { return this.y + this.h / 2 }

  box() { return { x: this.x, y: this.y, w: this.w, h: this.h } }

  hurt(dmg, g) {
    if (this.dead) return false
    this.hp -= dmg
    this.flash = 4
    if (this.hp <= 0) {
      this.dead = true
      this.deadTimer = 24
      return true
    }
    return false
  }

  updatePose() {
    if (this.dead) { this.pose = 'die'; return }
    if (this.prone) { this.pose = 'prone'; return }
    if (!this.onGround) { this.pose = this.vy < 0 ? 'jump' : 'fall'; return }
    if (Math.abs(this.vx) < 0.05) { this.pose = 'stand'; return }
    const f = Math.floor(this.animT / 6) % 4
    this.pose = ['run0', 'run1', 'run2', 'run3'][f]
  }

  /** 朝玩家瞄准（8 方向） */
  aimAt(px, py) {
    const dx = px - this.cx
    const dy = py - this.cy
    const dist = Math.hypot(dx, dy) || 1
    return { dx: dx / dist, dy: dy / dist, dist }
  }
}

/* ============================================================
   道具（胶囊 / 老鹰 / 补给）
   ============================================================ */
export class Pickup {
  constructor(o) {
    this.id = uid()
    this.x = o.x
    this.y = o.y
    this.kind = o.kind            // capsule | eagle | life
    this.weapon = o.weapon || WEAPON.MACHINE
    this.vx = o.vx ?? 0
    this.vy = o.vy ?? -1.2
    this.w = 16
    this.h = 16
    this.dead = false
    this.t = 0
    this.bob = Math.random() * 6
  }

  update(g) {
    this.t++
    // 胶囊下落 + 轻微弹跳
    this.vy += 0.12
    if (this.vy > 2.4) this.vy = 2.4
    this.x += this.vx
    this.y += this.vy
    const ground = g.groundAt(this.x + 8)
    if (ground !== null && this.y + 16 >= ground) {
      this.y = ground - 16
      this.vy *= -0.35
      if (Math.abs(this.vy) < 0.4) { this.vy = 0; this.bob += 0.12 }
    }
    if (this.y > VIEW_H + 40) this.dead = true
  }

  box() { return { x: this.x, y: this.y, w: this.w, h: this.h } }
}

/* ============================================================
   爆炸 / 特效
   ============================================================ */
export class Effect {
  constructor(o) {
    this.id = uid()
    this.x = o.x
    this.y = o.y
    this.kind = o.kind || 'explode'   // explode|bigExplode|spark|smoke|score
    this.t = 0
    this.life = o.life ?? 24
    this.text = o.text
    this.dead = false
    this.frame = 0
    this.big = o.big || false
  }
  update() {
    this.t++
    if (this.kind === 'explode' || this.kind === 'bigExplode') {
      this.frame = Math.floor(this.t / 4)
      if (this.frame > 3) this.dead = true
    } else if (this.kind === 'score') {
      if (this.t > this.life) this.dead = true
    } else {
      if (this.t > this.life) this.dead = true
    }
  }
}

/* ============================================================
   Boss（横向关末尾）
   ============================================================ */

/** 1 关：Enemy Gate（钢铁大门，两个炮口） */
export class GateBoss {
  constructor(x, y) {
    this.id = uid()
    this.type = 'gate'
    this.x = x
    this.y = y
    this.w = 40
    this.h = 88
    this.hp = 40
    this.maxHp = 40
    this.dead = false
    this.remove = false
    this.t = 0
    this.shootCd = 70
    this.flash = 0
    this.openT = 0
    this.phaseT = 0
    this.phase = 0   // 0 关闭 1 开启射击 2 摧毁
  }
  box() { return { x: this.x, y: this.y, w: this.w, h: this.h } }
  hurt(dmg) {
    if (this.dead) return false
    // 只有开启（露出核心）时才受伤
    if (this.phase !== 1) { this.flash = 3; return false }
    this.hp -= dmg
    this.flash = 4
    if (this.hp <= 0) { this.dead = true; this.phase = 2; this.openT = 0; return true }
    return false
  }
}

/** 3/5 关：Defense Wall（壁垒，带多个炮口 + 核心） */
export class WallBoss {
  constructor(x, y) {
    this.id = uid()
    this.type = 'wall'
    this.x = x
    this.y = y
    this.w = 56
    this.h = 96
    this.hp = 60
    this.maxHp = 60
    this.dead = false
    this.remove = false
    this.t = 0
    this.shootCd = 50
    this.flash = 0
    this.mouths = [
      { ox: 8, oy: 64, hp: 12, alive: true, cd: 90 },
      { ox: 28, oy: 40, hp: 14, alive: true, cd: 110 },
      { ox: 8, oy: 20, hp: 12, alive: true, cd: 130 },
    ]
    this.coreOpen = false
    this.phaseT = 0
  }
  box() { return { x: this.x, y: this.y, w: this.w, h: this.h } }
  hurt(dmg, hitY) {
    if (this.dead) return false
    this.flash = 4
    // 命中嘴部优先扣嘴，否则扣主体
    const localY = hitY - this.y
    let best = null, bestD = 1e9
    for (const m of this.mouths) {
      if (!m.alive) continue
      const d = Math.abs(m.oy + 8 - localY)
      if (d < bestD) { bestD = d; best = m }
    }
    if (best && bestD < 14) {
      best.hp -= dmg
      if (best.hp <= 0) { best.alive = false; return 'mouth' }
      return false
    }
    this.hp -= dmg
    if (this.hp <= 0) { this.dead = true; return true }
    return false
  }
}

/** 8 关：异形皇帝 Emperor（多阶段） */
export class EmperorBoss {
  constructor(x, y) {
    this.id = uid()
    this.type = 'emperor'
    this.x = x
    this.y = y
    this.w = 56
    this.h = 56
    this.hp = 120
    this.maxHp = 120
    this.dead = false
    this.remove = false
    this.t = 0
    this.phase = 0        // 0 茧形态 1 苏醒 2 战斗 3 最终狂暴
    this.phaseT = 0
    this.flash = 0
    this.shootCd = 60
    this.vx = 0
    this.vy = 0
    this.eyeOpen = 0
    this.laserCharge = 0
    this.tentacles = 6
    this.defeated = false
  }
  box() { return { x: this.x, y: this.y, w: this.w, h: this.h } }
  hurt(dmg) {
    if (this.dead || this.phase < 1) { this.flash = 3; return false }
    this.hp -= dmg
    this.flash = 5
    if (this.hp <= 0) { this.dead = true; this.phase = 9; this.phaseT = 0; return true }
    return false
  }
}

/* ============================================================
   基地关核心（需要摧毁的能源核）
   ============================================================ */
export class Core {
  constructor(x, z, hp) {
    this.id = uid()
    this.x = x
    this.z = z
    this.hp = hp
    this.maxHp = hp
    this.dead = false
    this.t = 0
    this.flash = 0
    this.w = 48
    this.h = 48
  }
  hurt(d) {
    if (this.dead) return false
    this.hp -= d
    this.flash = 4
    if (this.hp <= 0) { this.dead = true; return true }
    return false
  }
}

/* ============================================================
   射击逻辑（玩家开火）
   ============================================================ */
export function playerShoot(p, g) {
  const weapon = p.weapon
  const cd = WEAPON_COOLDOWN[weapon] ?? 8
  if (p.shootCd > 0) return false
  p.shootCd = cd
  p.flash = 3

  const sx = p.cx + p.facing * 8
  const sy = p.y + (p.prone ? 6 : 10)
  const audio = g.audio

  // 瞄准方向（8 向）：-2 正上 / -1 斜上 / 0 平射 / 1 斜下 / 2 正下
  let dx = p.facing, dy = 0
  const aimDir = p.aim || 0
  if (aimDir === -2) { dx = 0; dy = -1 }
  else if (aimDir === -1) { dx = 0.72 * p.facing; dy = -0.72 }
  else if (aimDir === 1) { dx = 0.72 * p.facing; dy = 0.72 }
  else if (aimDir === 2) { dx = 0; dy = 1 }
  const baseAng = Math.atan2(dy, dx)

  // 基地关（伪 3D）：子弹朝屏幕深处飞 —— 向上的分量为主，横向几乎不变
  // （原版里靠左右移动来对准目标，所以横向速度要压掉）
  const base = g.mode === STAGE_MODE.BASE
  const VY_BASE = -1.6
  // 基地关：轻微自动对准最近目标（原版靠左右移动对准，这里给一点辅助）
  let aim = null
  if (base && g.base) {
    const tg = g.base.nearestTargetScreen()
    if (tg) aim = tg
  }
  const mk = (vx, vy, extra = {}) => {
    let nvx = vx
    let nvy = vy
    if (base) {
      nvy = vy + VY_BASE
      if (aim) {
        // 在「到达目标屏幕高度」的那一刻横向对准目标 x
        const frames = Math.max(4, (sy - aim.sy) / Math.abs(nvy || 3))
        nvx = clamp((aim.sx - sx) / frames, -5.5, 5.5)
      } else {
        nvx = vx * 0.12
      }
    }
    const b = new Bullet({
      x: sx, y: sy,
      vx: nvx,
      vy: nvy,
      type: weapon, ...extra,
    })
    g.bullets.push(b)
    return b
  }

  switch (weapon) {
    case WEAPON.NORMAL:
    case WEAPON.MACHINE:
    case WEAPON.RAPID: {
      const sp = BULLET_SPEED
      mk(dx * sp, dy * sp)
      audio?.sfx('shoot')
      break
    }
    case WEAPON.SPREAD: {
      // 五向扇形（沿当前瞄准方向展开）
      const angs = [-0.42, -0.2, 0, 0.2, 0.42]
      for (const a of angs) {
        const vx = Math.cos(baseAng + a) * SPREAD_SPEED
        const vy = Math.sin(baseAng + a) * SPREAD_SPEED
        mk(vx, vy)
      }
      audio?.sfx('spread')
      break
    }
    case WEAPON.FIRE: {
      // 火球：抛物线 + 旋转，落地后滚一段
      const b = mk(dx * FIRE_SPEED * 1.2, dy * FIRE_SPEED * 1.2 - 1.6, {
        gravity: 0.16, w: 8, h: 8, damage: 2, spin: 0,
      })
      b.bounces = 0
      audio?.sfx('fire')
      break
    }
    case WEAPON.LASER: {
      mk(dx * LASER_SPEED, dy * LASER_SPEED, { w: 12, h: 5, damage: 3, pierce: true })
      audio?.sfx('laser')
      break
    }
    case WEAPON.BARRIER: {
      mk(dx * BULLET_SPEED, dy * BULLET_SPEED)
      audio?.sfx('shoot')
      break
    }
    default:
      mk(dx * BULLET_SPEED, dy * BULLET_SPEED)
  }
  return true
}

/** 敌人开火 */
export function enemyShoot(e, g, tx, ty) {
  const sx = e.cx + e.facing * 6
  const sy = e.y + (e.prone ? 8 : 9)
  const a = e.aimAt(tx, ty)
  const sp = 2.6
  g.bullets.push(new Bullet({
    x: sx, y: sy, vx: a.dx * sp, vy: a.dy * sp,
    type: 'enemy', friendly: false, w: 6, h: 4, life: 140,
  }))
  g.audio?.sfx('enemyShot')
}

/* ============================================================
   碰撞工具
   ============================================================ */
export function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  )
}

export function pointInBox(px, py, b) {
  return px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h
}
