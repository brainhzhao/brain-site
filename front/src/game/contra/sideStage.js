/**
 * 横向关（1/3/5/8）逻辑：地形碰撞、卷轴、敌人波次、拾取、Boss
 */

import {
  VIEW_W, VIEW_H, HUD_H, GRAVITY, MAX_FALL, PLAYER, WEAPON, ENEMY,
} from './constants.js'
import { TILE, GRID_H, TT } from './levels.js'
import {
  Player, Bullet, Enemy, Pickup, Effect, GateBoss, WallBoss, EmperorBoss,
  playerShoot, enemyShoot, aabb, clamp, rand, chance, uid, WATER_Y,
} from './entities.js'

export class SideStage {
  constructor(g, levelIndex) {
    this.g = g
    this.index = levelIndex
    this.stage = g.levels[levelIndex]
    this.grid = g.grid
    this.cols = g.cols
    this.levelW = g.levelW
    this.camX = 0
    this.waveIdx = 0
    this.finished = false
    this.boss = null
    this.bossTriggered = false
    this.bossTimer = 0
    this.scrollLock = false
    this.pickupList = (this.stage.pickups || []).map(p => new Pickup({
      x: p.x, y: p.y - HUD_H, kind: p.kind, weapon: p.weapon,
    }))
    this.exitX = this.levelW - 40
    this.bossX = this.levelW - 120
    this.bridgePhase = 0
  }

  /* ---------- 地形查询 ---------- */

  tileAt(px, py) {
    const c = Math.floor(px / TILE)
    const r = Math.floor((py - HUD_H) / TILE)
    if (c < 0 || c >= this.cols || r < 0 || r >= GRID_H) return TT.EMPTY
    return this.grid[r * this.cols + c]
  }

  solidAt(px, py) {
    const t = this.tileAt(px, py)
    return t !== TT.EMPTY && t !== TT.WATER && t !== TT.BRIDGE
  }

  /** 水面判定 */
  waterAt(px, py) {
    return this.tileAt(px, py) === TT.WATER
  }

  /** 单向平台（只从上方碰撞，且不含向下穿越） */
  bridgeAt(px, py) {
    return this.tileAt(px, py) === TT.BRIDGE
  }

  /**
   * 某 x 处的地面 y（世界单位，px）。返回 null 表示无地面（深坑）
   * 注意：单向平台（BRIDGE）不算地面，否则会把空中平台当成落脚点
   */
  groundAt(px) {
    const c = Math.floor(px / TILE)
    if (c < 0 || c >= this.cols) return null
    for (let r = 0; r < GRID_H; r++) {
      const t = this.grid[r * this.cols + c]
      if (t !== TT.EMPTY && t !== TT.WATER && t !== TT.BRIDGE) {
        return HUD_H + r * TILE
      }
    }
    return null
  }

  /** 水面 y */
  waterSurfaceAt(px) {
    const c = Math.floor(px / TILE)
    if (c < 0 || c >= this.cols) return null
    for (let r = 0; r < GRID_H; r++) {
      if (this.grid[r * this.cols + c] === TT.WATER) return HUD_H + r * TILE
    }
    return null
  }

  /* ---------- 实体移动 + 碰撞 ---------- */

  /**
   * 把实体沿 vx/vy 移动并与地形碰撞。
   * e 需有 x,y,w,h,vx,vy,onGround；dropThrough=true 时按住下可穿过 BRIDGE
   */
  moveEntity(e, dropThrough = false) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy)) / 4))
    const sx = e.vx / steps
    const sy = e.vy / steps
    const wasGround = !!e.onGround
    let landed = false

    /** 瓦片行吸附：地形网格以 HUD_H 为原点，行 y = HUD_H + r*TILE */
    const snapDown = (footY) => HUD_H + Math.floor((footY - HUD_H) / TILE) * TILE
    const snapUp = (headY) => HUD_H + Math.ceil((headY - HUD_H) / TILE) * TILE

    for (let s = 0; s < steps; s++) {
      // --- X 轴 ---
      if (sx !== 0) {
        e.x += sx
        if (this._collideX(e)) {
          // 尝试自动登上台阶（最多 2 格 = 32px）：原版中矮坎可直接走上
          // 注意：水中（漂浮状态 onGround=false）也必须允许攀登，否则游不回岸上
          const canStep = !dropThrough && (wasGround || e.onGround || e.inWater)
          if (canStep && (this._tryClimb(e, sx > 0 ? 1 : -1) || this._tryStepUp(e, TILE) || this._tryStepUp(e, TILE * 2))) {
            // 已抬升，保留本次位移
          } else {
            e.x -= sx
            e.vx = 0
          }
        }
      }
      // --- Y 轴 ---
      if (sy !== 0) {
        e.y += sy
        const footY = e.y + e.h
        const cx1 = e.x + 2, cx2 = e.x + e.w - 2
        if (sy > 0) {
          // 下落
          let hitBridge = false
          if (!dropThrough) {
            // 只在本帧「跨越」平台顶面时吸附
            hitBridge = (this.bridgeAt(cx1, footY) || this.bridgeAt(cx2, footY)) &&
              !this.bridgeAt(cx1, footY - sy - 1) && !this.bridgeAt(cx2, footY - sy - 1)
          }
          const hitSolid = this.solidAt(cx1, footY) || this.solidAt(cx2, footY)
          if (hitSolid || hitBridge) {
            e.y = snapDown(footY) - e.h
            e.vy = 0
            e.onGround = true
            landed = true
          } else {
            e.onGround = false
          }
        } else {
          // 上升：顶到天花板
          const hitTop = this.solidAt(cx1, e.y) || this.solidAt(cx2, e.y)
          if (hitTop) {
            e.y = snapUp(e.y + 1)
            e.vy = 0
          }
          e.onGround = false
        }
      }
    }
    if (!landed && e.vy > 0) e.onGround = false
    return landed
  }

  /**
   * 走下小台阶时向下吸附（最多 10px），避免被 1px 边缘卡住 / 反复离地弹跳。
   * 只处理「贴地水平移动 + 前方落差很小」的情况。
   */
  snapDownSlope(e) {
    if (e.inWater) return
    if (!e.vx) return
    const dir = Math.sign(e.vx)
    const probeX = dir > 0 ? e.x + e.w + 1 : e.x - 1
    const foot = e.y + e.h
    const gFwd = this.groundAt(probeX)
    if (gFwd == null) return

    // 上坡（前方地面更高）：直接抬到前方地面高度（最多 32px = 2 格）
    if (gFwd < foot && foot - gFwd <= 32) {
      e.y = gFwd - e.h
      e.onGround = true
      e.vy = 0
      return
    }
    // 下坡（前方地面略低）：贴紧地面，避免反复离地
    if (gFwd > foot && gFwd - foot <= 10) {
      e.y = gFwd - e.h
      e.onGround = true
      e.vy = 0
    }
  }

  _collideX(e) {
    const top = e.y + 2
    const bot = e.y + e.h - 1
    const y0 = Math.floor(top)
    const y1 = Math.floor(bot)
    const left = e.x
    const right = e.x + e.w - 1
    for (let y = y0; y <= y1; y += 4) {
      if (this.solidAt(left, y) || this.solidAt(right, y)) return true
    }
    return false
  }

  /**
   * 台阶辅助：被 X 方向挡住时，尝试抬高 h 像素后是否能站住。
   * 只在抬高后「脚下有实心地面」且「身体不再与地形重叠」时成功。
   */
  _tryStepUp(e, h) {
    const oy = e.y
    e.y = oy - h
    if (!this._collideX(e) && this.groundCheck(e)) return true
    e.y = oy
    return false
  }

  /**
   * 攀爬辅助：被 X 方向挡住时，直接对齐到「前方那一列的地面顶部」。
   * 主要用于从水里爬上岸（岸高出水面 1~2 格，脚下探测点还在水列里，
   * 所以 _tryStepUp 的 groundCheck 会失败）。
   */
  _tryClimb(e, dir) {
    const probeX = dir > 0 ? e.x + e.w + 1 : e.x - 1
    const gFwd = this.groundAt(probeX)
    if (gFwd == null) return false
    const foot = e.y + e.h
    const rise = foot - gFwd
    if (rise <= 2 || rise > 48) return false   // 落差太小交给 snapDownSlope，太高则爬不上去
    const oy = e.y
    e.y = gFwd - e.h
    if (!this._collideX(e)) { e.vy = 0; e.onGround = true; return true }
    e.y = oy
    return false
  }

  /** 站在地面检查（防止走下坡时悬空） */
  groundCheck(e) {
    const foot = e.y + e.h + 1
    const cx1 = e.x + 2, cx2 = e.x + e.w - 2
    const solid = this.solidAt(cx1, foot) || this.solidAt(cx2, foot)
    const bridge = this.bridgeAt(cx1, foot) || this.bridgeAt(cx2, foot)
    if (solid || bridge) return true
    // 悬崖外则贴地
    return false
  }

  /* ---------- 主更新 ---------- */

  update() {
    const g = this.g
    this._updateWaves()
    this._updatePickups()
    this._updateBoss()
    this._updateCamera()
  }

  _updateWaves() {
    const g = this.g
    const waves = this.stage.waves || []
    const trigger = this.camX + VIEW_W - 16
    while (this.waveIdx < waves.length && trigger >= waves[this.waveIdx].x) {
      const w = waves[this.waveIdx]
      for (const s of w.spawns) {
        if (s.from === 'left') g.spawnEnemyFromLeft(s.t, s)
        else if (s.from === 'right') g.spawnEnemyFromRight(s.t, s)
        else g.spawnEnemyAt(s.t, s.x, s)
      }
      this.waveIdx++
    }
  }

  _updatePickups() {
    const g = this.g
    for (const p of this.pickupList) {
      if (p.collected) continue
      p.update({ groundAt: (x) => this.groundAt(x) })
      for (const pl of g.players) {
        if (pl.dead || pl.spawnT > 0) continue
        if (aabb(p.box(), pl.hitBox())) {
          g.collectPickup(p, pl)
          p.collected = true
          break
        }
      }
    }
    this.pickupList = this.pickupList.filter(p => !p.collected)
  }

  _updateBoss() {
    const g = this.g
    if (!this.stage.bossAtEnd) return

    // 触发 Boss：玩家接近关卡末段
    if (!this.bossTriggered && g.player.x > this.levelW - 200) {
      this.bossTriggered = true
      this.scrollLock = true
      this.maxCamX = this.levelW - VIEW_W
      const type = this.stage.bossAtEnd
      // Boss 固定在「卷轴锁定时的屏幕右侧」，与玩家可见位置一致
      const bx = this.maxCamX + VIEW_W - 72
      const groundY = (this.groundAt(bx + 20) ?? VIEW_H - 24) - 88
      if (type === 'gate') {
        this.boss = new GateBoss(bx, groundY)
      } else if (type === 'wall') {
        this.boss = new WallBoss(bx - 8, groundY - 8)
      } else if (type === 'emperor') {
        this.boss = new EmperorBoss(bx - 24, groundY - 40)
      }
      g.boss = this.boss
      g.onBossStart?.(this.boss)
    }

    const b = this.boss
    if (!b) return
    b.t++
    if (b.flash > 0) b.flash--
    if (b.dead) {
      b.deadTimer = (b.deadTimer || 0) + 1
      if (b.deadTimer === 1) g.onBossDefeated?.(b)
      if (b.deadTimer > 90) {
        this.finished = true
        g.boss = null
      }
      return
    }

    // Boss 行为
    if (b.type === 'gate') this._gateAI(b)
    else if (b.type === 'wall') this._wallAI(b)
    else if (b.type === 'emperor') this._emperorAI(b)
  }

  _gateAI(b) {
    const g = this.g
    // 周期：关闭 60 帧 → 开启 90 帧（露出核心，可攻击）
    b.phaseT++
    if (b.phase === 0) {
      if (b.phaseT > 50) { b.phase = 1; b.phaseT = 0; g.audio?.sfx('bossWarn') }
    } else if (b.phase === 1) {
      b.shootCd--
      if (b.shootCd <= 0) {
        b.shootCd = 26
        this._bossSpread(b, 3, 2.2)
      }
      if (b.phaseT > 100) { b.phase = 0; b.phaseT = 0 }
    }
  }

  _wallAI(b) {
    const g = this.g
    b.phaseT++
    for (const m of b.mouths) {
      if (!m.alive) continue
      m.cd--
      if (m.cd <= 0) {
        m.cd = 70 + Math.floor(Math.random() * 50)
        const mx = b.x + m.ox, my = b.y + m.oy
        const pl = g.nearestPlayer(mx, my)
        if (pl) {
          const a = { dx: pl.cx - mx, dy: pl.cy - my }
          const d = Math.hypot(a.dx, a.dy) || 1
          g.bullets.push(new Bullet({
            x: mx, y: my, vx: (a.dx / d) * 2.4, vy: (a.dy / d) * 2.4,
            type: 'enemy', friendly: false, life: 150,
          }))
          g.audio?.sfx('enemyShot')
        }
      }
    }
  }

  _emperorAI(b) {
    const g = this.g
    b.phaseT++
    if (b.phase === 0) {
      // 茧：蠕动
      if (b.phaseT > 90) { b.phase = 1; b.phaseT = 0; g.audio?.sfx('bossWarn') }
      return
    }
    if (b.phase === 1) {
      // 苏醒：眼睛睁开
      b.eyeOpen = Math.min(1, b.eyeOpen + 0.02)
      if (b.phaseT > 60) { b.phase = 2; b.phaseT = 0 }
      return
    }
    if (b.phase === 2 || b.phase === 3) {
      // 战斗：左右游走 + 吐激光 + 召唤小怪
      const speed = b.phase === 3 ? 1.6 : 1.0
      b.x += Math.sin(b.t / 40) * speed * 0.6
      b.y = HUD_H + 80 + Math.sin(b.t / 26) * 12
      b.x = clamp(b.x, this.levelW - 220, this.levelW - 40)

      b.shootCd--
      if (b.shootCd <= 0) {
        b.shootCd = b.phase === 3 ? 26 : 44
        const pl = g.nearestPlayer(b.cx, b.cy)
        if (pl) {
          // 三连发扇形
          for (let i = -1; i <= 1; i++) {
            const ang = Math.atan2(pl.cy - b.cy, pl.cx - b.cx) + i * 0.22
            g.bullets.push(new Bullet({
              x: b.x + b.w / 2, y: b.y + b.h / 2,
              vx: Math.cos(ang) * 2.8, vy: Math.sin(ang) * 2.8,
              type: 'enemy', friendly: false, life: 160,
            }))
          }
          g.audio?.sfx('enemyShot')
        }
      }
      // 阶段 3：周期性召唤跳虫
      if (b.phase === 3 && b.phaseT % 150 === 0) {
        g.spawnEnemyAt(ENEMY.JUMPER, b.x - 30, {})
      }
      if (b.phase === 2 && b.hp < b.maxHp * 0.45) {
        b.phase = 3
        b.phaseT = 0
        g.audio?.sfx('bossWarn')
      }
    }
  }

  _bossSpread(b, n, sp) {
    const g = this.g
    for (let i = 0; i < n; i++) {
      const ang = Math.PI * 0.25 + (i / (n - 1)) * Math.PI * 0.5
      g.bullets.push(new Bullet({
        x: b.x + 4, y: b.y + b.h / 2,
        vx: -Math.cos(ang) * sp, vy: Math.sin(ang - Math.PI / 2) * sp * 1.2,
        type: 'enemy', friendly: false, life: 160, w: 7, h: 7,
      }))
    }
    g.audio?.sfx('enemyShot')
  }

  _updateCamera() {
    const g = this.g
    const p = g.player
    // 相机跟随：玩家保持在屏幕左侧 1/3 ~ 1/2
    const targetX = p.x - VIEW_W * 0.42
    const maxX = Math.max(0, this.levelW - VIEW_W)
    let nx = clamp(targetX, 0, maxX)
    // 只前进不后退（经典卷轴）
    if (this.bossTriggered) {
      this.camX = clamp(targetX, this.camX, maxX)
    } else {
      this.camX = Math.max(this.camX, nx)
      this.camX = Math.min(this.camX, maxX)
    }
    g.camX = this.camX
    // 玩家不能走出相机左边界
    const minX = this.camX + 2
    if (p.x < minX) p.x = minX
    const maxPx = this.camX + VIEW_W - p.w - 2
    if (p.x > maxPx) p.x = maxPx
  }

  /* ---------- 玩家出生点 ---------- */
  spawnPoint() {
    return { x: 24, y: (this.groundAt(24) ?? VIEW_H - 40) - PLAYER.H_STAND }
  }

  respawnPoint() {
    const x = Math.max(24, this.camX + 20)
    const groundTop = this.groundAt(x + 6)
    return { x, y: (groundTop ?? VIEW_H - 60) - PLAYER.H_STAND - 4 }
  }
}
