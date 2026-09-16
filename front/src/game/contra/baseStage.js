/**
 * 基地关（2/4/6/7）：伪 3D 纵深关卡
 *
 * 表现方式还原 NES：玩家在屏幕中央下方可左右移动 / 跳跃 / 卧倒，
 * 敌人（炮台、核心）从屏幕深处向近处推进（z 由大到小），
 * 投影为 scale = FOCAL / (FOCAL + z)，越远越小。
 * 射线命中判定：把准星/子弹投影到屏幕，与敌人屏幕矩形做 AABB。
 */

import { VIEW_W, VIEW_H, HUD_H, WEAPON, ENEMY } from './constants.js'
import {
  Bullet, Enemy, Effect, Core, aabb, clamp, rand, chance,
} from './entities.js'

export const FOCAL = 190
export const HORIZON_Y = HUD_H + 74  // 地平线（消失点）
export const FLOOR_Y = VIEW_H - 24   // 近端地面

/** 把 (x, z) 投影到屏幕 */
export function project(x, z, yOff = 0) {
  const s = FOCAL / (FOCAL + Math.max(1, z))
  return {
    sx: VIEW_W / 2 + x * s,
    sy: HORIZON_Y + (FLOOR_Y - HORIZON_Y) * s - yOff * s,
    s,
  }
}

/** 屏幕坐标反投影到世界 x/z（已知屏幕 y） */
export function unproject(sx, sy) {
  const s = (sy - HORIZON_Y) / (FLOOR_Y - HORIZON_Y)
  if (s <= 0.02) return { x: 0, z: 400, s: 0.02 }
  const z = FOCAL / s - FOCAL
  const x = (sx - VIEW_W / 2) / s
  return { x, z, s }
}

export class BaseStage {
  constructor(g, levelIndex) {
    this.g = g
    this.index = levelIndex
    this.stage = g.levels[levelIndex]
    this.rooms = this.stage.rooms || []
    this.roomIdx = 0
    this.room = this.rooms[0] ? this._makeRoom(this.rooms[0]) : null
    this.camX = 0
    this.finished = false
    this.advanceT = 0
    this.message = ''
    this.messageT = 0
    this.z = 0                   // 已推进深度（0 → ROOM_DEPTH）
    this.roomDepth = 340         // 房间总深度（走完即进入下一房间）
    this.t = 0
    this.exitGlow = 0
  }

  _makeRoom(cfg) {
    const room = {
      name: cfg.name,
      turrets: [],
      core: cfg.core ? new Core(cfg.core.x, cfg.core.z, cfg.core.hp) : null,
      cleared: !cfg.core && cfg.turrets.length === 0,
      hatchOpen: false,
      gunships: [],
    }
    for (const t of cfg.turrets) {
      if (t === 'gunship' || t.type === 'gunship') {
        room.gunships.push({
          x: typeof t === 'string' ? rand(-100, 100) : (t.x ?? rand(-100, 100)),
          z: typeof t === 'string' ? 300 : (t.z ?? 300),
          hp: 6, maxHp: 6, t: 0, cd: rand(60, 130), dead: false, flash: 0,
          vx: typeof t === 'string' ? 0 : 0,
        })
        continue
      }
      room.turrets.push({
        x: t.x, z: t.z, type: t.type || 'turret', dir: t.dir ?? 2,
        hp: t.type === 'heavy' ? 8 : 4, maxHp: t.type === 'heavy' ? 8 : 4,
        flash: 0, cd: rand(40, 120), dead: false, open: 0, t: 0,
        baseZ: t.z,
      })
    }
    return room
  }

  /* ---------- 更新 ---------- */

  update() {
    const g = this.g
    this.t++
    if (this.messageT > 0) this.messageT--

    const r = this.room
    if (!r) return

    // 房间推进：清空后快速前进到通道；未清空则缓慢逼近，在「停止线」前停下
    // 停止线 = 最近目标前方 40 单位（保证目标留在屏幕内可打）
    if (r.cleared) {
      this.z += 1.8
      if (this.z >= this.roomDepth) this._nextRoom()
    } else {
      const stopZ = Math.max(0, this._nearestZ(r) - 40)
      this.z = Math.min(stopZ, this.z + 0.35)
    }

    this._updateTurrets(r)
    this._updateCore(r)
    this._updateGunships(r)
  }

  _nextRoom() {
    this.roomIdx++
    if (this.roomIdx >= this.rooms.length) {
      this.finished = true
      return
    }
    this.room = this._makeRoom(this.rooms[this.roomIdx])
    this.z = 0
    this.showMessage(`ROOM ${this.room.name}`)
    const g = this.g
    g.audio?.sfx('coin')
  }

  /** 房间内最近（剩余深度最小）的存活目标深度；无目标则取房间尽头 */
  _nearestZ(r) {
    let m = this.roomDepth
    for (const t of r.turrets) if (!t.dead) m = Math.min(m, t.z)
    for (const s of r.gunships) if (!s.dead) m = Math.min(m, s.z)
    if (r.core && !r.core.dead) m = Math.min(m, r.core.z)
    return m
  }

  showMessage(m) {
    this.message = m
    this.messageT = 90
  }

  _updateTurrets(r) {
    const g = this.g
    for (const t of r.turrets) {
      if (t.dead) continue
      t.t++
      if (t.flash > 0) t.flash--
      // 屏幕位置（相对房间 z）
      const z = t.z - this.z
      if (z < -20) { t.dead = true; continue }   // 已越过玩家
      if (z > 420) continue                       // 太远不活动

      // 开火节奏：接近时变快
      t.cd--
      if (t.cd <= 0) {
        t.cd = clamp(90 - (300 - z) * 0.16, 26, 110) + rand(0, 20)
        t.open = 8
        this._turretFire(t, z)
      }
      if (t.open > 0) t.open--
    }
    // 清理
    r.turrets = r.turrets.filter(t => !t.dead || t.t < 60)
    const aliveTurrets = r.turrets.filter(t => !t.dead).length
    const aliveGuns = r.gunships.filter(x => !x.dead).length
    if (aliveTurrets === 0 && aliveGuns === 0 && !r.core && !r.cleared) {
      r.cleared = true
      r.hatchOpen = true
      this.showMessage('GO!')
      g.audio?.sfx('stageClear')
    } else if (aliveTurrets === 0 && aliveGuns === 0 && r.core?.dead && !r.cleared) {
      r.cleared = true
      r.hatchOpen = true
      this.showMessage('CORE DESTROYED')
      g.audio?.sfx('stageClear')
    }
  }

  _turretFire(t, z) {
    const g = this.g
    const p = g.player
    if (!p || p.dead) return
    const pr = project(t.x, z, 6)
    const a = { dx: p.cx - pr.sx, dy: p.cy - pr.sy }
    const d = Math.hypot(a.dx, a.dy) || 1
    const sp = 2.3
    g.bullets.push(new Bullet({
      x: pr.sx, y: pr.sy,
      vx: (a.dx / d) * sp, vy: (a.dy / d) * sp,
      type: 'enemy', friendly: false, life: 200, w: 6, h: 6,
      is3d: true, srcZ: z,
    }))
    g.audio?.sfx('enemyShot')
  }

  _updateCore(r) {
    const g = this.g
    const c = r.core
    if (!c || c.dead) return
    c.t++
    if (c.flash > 0) c.flash--
    const z = c.z - this.z
    // 核心周期性开合（开时可伤）
    c.open = ((c.t / 50) | 0) % 2 === 0
    if (z < 300 && z > 20 && c.t % 40 === 0) {
      // 核心发射旋转弹幕
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + c.t / 30
        const pr = project(c.x, z, 16)
        g.bullets.push(new Bullet({
          x: pr.sx, y: pr.sy,
          vx: Math.cos(ang) * 1.9, vy: Math.sin(ang) * 1.9,
          type: 'enemy', friendly: false, life: 220, w: 6, h: 6, is3d: true, srcZ: z,
        }))
      }
      g.audio?.sfx('enemyShot')
    }
  }

  _updateGunships(r) {
    const g = this.g
    for (const s of r.gunships) {
      if (s.dead) continue
      s.t++
      if (s.flash > 0) s.flash--
      const z = s.z - this.z
      if (z < -20) { s.dead = true; continue }
      s.x += Math.sin(s.t / 40) * 0.7
      s.cd--
      if (s.cd <= 0 && z > 0 && z < 400) {
        s.cd = 80
        const pr = project(s.x, z, 6)
        const p = g.player
        if (p) {
          const a = { dx: p.cx - pr.sx, dy: p.cy - pr.sy }
          const d = Math.hypot(a.dx, a.dy) || 1
          g.bullets.push(new Bullet({
            x: pr.sx, y: pr.sy,
            vx: (a.dx / d) * 2.6, vy: (a.dy / d) * 2.6,
            type: 'enemy', friendly: false, life: 200, is3d: true, srcZ: z,
          }))
          g.audio?.sfx('enemyShot')
        }
      }
    }
  }

  /* ---------- 命中检测：玩家子弹 vs 3D 目标 ---------- */

  /** 返回被击中的目标 {kind, ref, z} 或 null */
  hitTest(bullet) {
    const r = this.room
    if (!r) return null
    const bz = 90   // 子弹飞行所在的近似 z（玩家所在深度）

    /**
     * 伪 3D 命中：子弹在屏幕上是一条射线，若只用当前位置做 AABB，
     * 高速上升时会「穿过」细小的炮台判定框。这里同时做一次预测判定：
     * 算出子弹飞到目标屏幕高度那一帧的 x，落在目标宽度内即视为命中。
     */
    const predictive = (pr, w) => {
      const tCross = (bullet.y - pr.sy) / Math.abs(bullet.vy || 1.6)
      if (tCross < 0 || tCross > Math.max(1, bullet.life)) return false
      const px = bullet.x + bullet.vx * tCross
      return Math.abs(px - pr.sx) <= Math.max(9, w / 2 + 3)
    }

    // 核心优先
    if (r.core && !r.core.dead) {
      const z = r.core.z - this.z
      const pr = project(r.core.x, z, 16)
      const w = r.core.w * pr.s, h = r.core.h * pr.s
      const box = { x: pr.sx - w / 2, y: pr.sy - h, w, h }
      if (aabb(bullet.box(), box) || predictive(pr, w)) return { kind: 'core', ref: r.core, z }
    }
    for (const t of r.turrets) {
      if (t.dead) continue
      const z = t.z - this.z
      if (z < -10 || z > 500) continue
      const pr = project(t.x, z, 6)
      const w = Math.max(14, 22 * pr.s), h = Math.max(12, 20 * pr.s)
      const box = { x: pr.sx - w / 2, y: pr.sy - h, w, h }
      if (aabb(bullet.box(), box) || predictive(pr, w)) return { kind: 'turret', ref: t, z }
    }
    for (const s of r.gunships) {
      if (s.dead) continue
      const z = s.z - this.z
      if (z < -10 || z > 500) continue
      const pr = project(s.x, z, 6)
      const w = 22 * pr.s, h = 16 * pr.s
      const box = { x: pr.sx - w / 2, y: pr.sy - h, w, h }
      if (aabb(bullet.box(), box) || predictive(pr, w)) return { kind: 'gunship', ref: s, z }
    }
    return null
  }

  /** 3D 子弹 vs 玩家的伤害判定 */
  checkBulletHitPlayer() {
    const g = this.g
    for (const p of g.players) {
      if (p.dead || p.invuln > 0 || p.barrier > 0) continue
      const hb = p.hitBox()
      for (const b of g.bullets) {
        if (b.friendly || b.dead) continue
        if (aabb(b.box(), hb)) {
          b.dead = true
          g.killPlayer(p)
          return
        }
      }
    }
  }

  /**
   * 最近存活目标的屏幕位置（供基地关子弹做轻微自动对准）。
   * 原版里玩家靠左右移动对准；这里给一点辅助，避免「明明对准了却打不中」。
   */
  nearestTargetScreen() {
    const r = this.room
    if (!r) return null
    let best = null, bz = 1e9
    const consider = (x, z, yOff, alive) => {
      if (!alive) return
      const d = z
      if (d < 0 || d > 460) return
      if (d >= bz) return
      bz = d
      best = { ...project(x, d, yOff), z: d }
    }
    for (const t of r.turrets) consider(t.x, t.z - this.z, 6, !t.dead)
    for (const s of r.gunships) consider(s.x, s.z - this.z, 6, !s.dead)
    if (r.core) consider(r.core.x, r.core.z - this.z, 16, !r.core.dead)
    return best
  }

  spawnPoint() {
    return { x: VIEW_W / 2 - 8, y: VIEW_H - 60 }
  }
}
