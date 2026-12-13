/**
 * 游戏主控：状态机、主循环、玩家控制、碰撞、Boss 流程、记分、生命
 *
 * 状态：title → briefing → playing → (stageClear) → next stage → ... → ending
 *       playing 中包含 paused / dying / gameOver
 */

import {
  VIEW_W, VIEW_H, HUD_H, FPS, FRAME_MS, GRAVITY, MAX_FALL, PLAYER,
  WEAPON, WEAPON_COOLDOWN, BULLET_SPEED, SPREAD_SPEED, FIRE_SPEED, LASER_SPEED,
  ENEMY, STAGE_MODE,
} from './constants.js'
import { STAGES, STAGE_COUNT, buildStage, TILE, GRID_H, TT } from './levels.js'
import {
  Player, Bullet, Enemy, Pickup, Effect, aabb, clamp, rand, chance, uid,
  playerShoot, enemyShoot,
} from './entities.js'
import { Renderer } from './render.js'
import { buildSprites } from './sprites.js'
import { InputController } from './input.js'
import { AudioEngine } from './audio.js'
import { BGM_BY_STAGE, BGM_TITLE, BGM_ENDING, BGM_BOSS } from './music.js'
import { SideStage } from './sideStage.js'
import { BaseStage } from './baseStage.js'
import { renderSide } from './renderSide.js'
import { renderBase } from './renderBase.js'
import { renderHUD, renderTitle, renderBriefing, renderPause,
  renderGameOver, renderStageClear, renderEnding, renderContinue } from './renderUI.js'

export const STATE = {
  TITLE: 'title',
  BRIEFING: 'briefing',
  PLAYING: 'playing',
  PAUSED: 'paused',
  STAGE_CLEAR: 'stageClear',
  GAME_OVER: 'gameOver',
  CONTINUE: 'continue',
  ENDING: 'ending',
}

export class ContraGame {
  constructor(canvas, opts = {}) {
    this.canvas = canvas
    this.R = new Renderer(canvas)
    this.audio = new AudioEngine()
    this.input = new InputController()
    this.sprites = buildSprites()
    this.R.setSprites(this.sprites)
    this.levels = STAGES

    this.state = STATE.TITLE
    this.t = 0                 // 全局帧计数
    this.stageIndex = 0
    this.score = 0
    this.hiScore = loadHiScore()
    this.lives = PLAYER.MAX_LIVES
    this.continues = 2
    this.coins = 0
    this.player = null
    this.players = []
    this.enemies = []
    this.bullets = []
    this.effects = []
    this.boss = null
    this.camX = 0
    this.levelW = 0
    this.cols = 0
    this.grid = null
    this.side = null
    this.base = null
    this.stageIntroT = 0
    this.stateT = 0
    this.pauseIdx = 0
    this.continueT = 0
    this.gameOverT = 0
    this.stageClearT = 0
    this.endingT = 0
    this.deathT = 0
    this.running = false
    this.raf = 0
    this._acc = 0
    this._last = 0
    this.frameSkip = 0
    this.onStateChange = opts.onStateChange || null
    this.showFps = false
    this.fps = 60
    this._fpsAcc = 0
    this._fpsN = 0
    this.autoFire = opts.autoFire ?? true
    this.turbo = false
    this.keyboardHint = true

    // Boss 事件钩子（供外部 UI 提示）
    this.onBossStart = () => {
      this.audio.stopBgm()
      this.audio.startBgm(BGM_BOSS)
      this.audio.sfx('bossWarn')
    }
    this.onBossDefeated = () => {
      this.audio.sfx('bigExplode')
      this.R.shake(6, 60)
      this.addScore(5000)
    }
  }

  /* ============================================================
     生命周期
     ============================================================ */

  start() {
    if (this.running) return
    this.running = true
    this.input.attach(window)
    this._last = performance.now()
    const loop = (now) => {
      if (!this.running) return
      this.raf = requestAnimationFrame(loop)
      let dt = now - this._last
      this._last = now
      if (dt > 200) dt = 200      // 切后台回来不要爆炸
      this._acc += dt
      let steps = 0
      while (this._acc >= FRAME_MS && steps < 4) {
        this._acc -= FRAME_MS
        this.step()
        steps++
      }
      this.draw()
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.input.detach()
    this.audio.stopBgm()
  }

  dispose() {
    this.stop()
    this.audio.dispose()
  }

  destroy() { this.dispose() }

  /* ============================================================
     状态切换
     ============================================================ */

  setState(s) {
    this.state = s
    this.stateT = 0
    this.onStateChange?.(s)
  }

  startGame(startStage = 0) {
    this.score = 0
    this.lives = PLAYER.MAX_LIVES
    this.continues = 2
    this.stageIndex = startStage
    this.audio.init()
    this.loadStage(startStage)
    this.setState(STATE.BRIEFING)
  }

  loadStage(idx) {
    this.stageIndex = clamp(idx, 0, STAGE_COUNT - 1)
    const stage = this.levels[this.stageIndex]
    this.enemies = []
    this.bullets = []
    this.effects = []
    this.boss = null
    this.deathT = 0
    this.camX = 0

    if (stage.mode === STAGE_MODE.SIDE) {
      const built = buildStage(this.stageIndex)
      this.grid = built.grid
      this.cols = built.cols
      this.levelW = built.widthPx
      this.side = new SideStage(this, this.stageIndex)
      this.base = null
      this.mode = STAGE_MODE.SIDE
    } else {
      this.grid = null
      this.cols = 0
      this.levelW = VIEW_W
      this.base = new BaseStage(this, this.stageIndex)
      this.side = null
      this.mode = STAGE_MODE.BASE
    }

    // 创建/重置玩家
    const sp = this.mode === STAGE_MODE.SIDE ? this.side.spawnPoint() : this.base.spawnPoint()
    if (!this.player) {
      this.player = new Player(sp.x, sp.y)
      this.players = [this.player]
    }
    this.player.x = sp.x
    this.player.y = sp.y
    this.player.vx = 0
    this.player.vy = 0
    this.player.dead = false
    this.player.deadTimer = 0
    this.player.invuln = PLAYER.INVULN_FRAMES
    this.player.spawnT = 30
    this.player.prone = false
    this.player.h = PLAYER.H_STAND
    this.player.lives = this.lives
    this.player.barrier = 0
    this.player.shootCd = 0
    if (stage.mode === STAGE_MODE.SIDE) this.player.weapon = WEAPON.NORMAL
    this.player.rapid = false

    this.stageIntroT = 110
  }

  nextStage() {
    if (this.stageIndex + 1 >= STAGE_COUNT) {
      this.setState(STATE.ENDING)
      this.endingT = 0
      this.audio.stopBgm()
      this.audio.startBgm(BGM_ENDING)
      return
    }
    this.loadStage(this.stageIndex + 1)
    this.setState(STATE.BRIEFING)
  }

  /* ============================================================
     主步进（固定 60Hz）
     ============================================================ */

  step() {
    this.t++
    this.stateT++
    this.input.sample()
    // 科乐美秘技：上上下下左右左右BA → 30 条命（原版彩蛋）
    if (this.input.konami) {
      this.input.konami = false
      this.lives = Math.max(this.lives, 30)
      this.audio.sfx('1up')
      this.toast = { text: '30 LIVES!', t: 150 }
    }
    if (this.toast && this.toast.t > 0) this.toast.t--

    switch (this.state) {
      case STATE.TITLE: this._stepTitle(); break
      case STATE.BRIEFING: this._stepBriefing(); break
      case STATE.PLAYING: this._stepPlaying(); break
      case STATE.PAUSED: this._stepPaused(); break
      case STATE.STAGE_CLEAR: this._stepStageClear(); break
      case STATE.GAME_OVER: this._stepGameOver(); break
      case STATE.CONTINUE: this._stepContinue(); break
      case STATE.ENDING: this._stepEnding(); break
    }

    this.input.endFrame()
  }

  _stepTitle() {
    if (this.stateT === 1) {
      this.audio.init()
      this.audio.startBgm(BGM_TITLE)
    }
    if (this.input.pressed('start') || this.input.pressed('b') || this.input.pressed('a')) {
      this.audio.sfx('menu')
      this.startGame(this.stageIndex || 0)
    }
  }

  _stepBriefing() {
    if (this.stateT === 1) {
      this.audio.stopBgm()
    }
    // 简报 1.5 秒后开始
    if (this.stateT > 90 || this.input.pressed('start') || this.input.pressed('b')) {
      this.setState(STATE.PLAYING)
      this.audio.startBgm(BGM_BY_STAGE[this.stageIndex] || BGM_TITLE)
    }
  }

  _stepPaused() {
    if (this.input.pressed('start') || this.input.pressed('select')) {
      this.audio.sfx('pause')
      this.setState(STATE.PLAYING)
    }
  }

  _stepStageClear() {
    this.stageClearT++
    if (this.stageClearT > 200) {
      this.stageClearT = 0
      this.nextStage()
    }
  }

  _stepGameOver() {
    this.gameOverT++
    saveHiScore(Math.max(this.hiScore, this.score))
    if (this.gameOverT > 150 && (this.input.pressed('start') || this.input.pressed('b'))) {
      this.setState(STATE.TITLE)
      this.audio.startBgm(BGM_TITLE)
    }
  }

  _stepContinue() {
    this.continueT++
    if (this.continueT > 30) {
      if (this.input.pressed('start') || this.input.pressed('b') || this.input.pressed('a')) {
        if (this.continues > 0) {
          this.continues--
          this.lives = PLAYER.MAX_LIVES
          this.loadStage(this.stageIndex)
          this.setState(STATE.BRIEFING)
        } else {
          this.setState(STATE.GAME_OVER)
          this.gameOverT = 0
          this.audio.stopBgm()
          this.audio.sfx('gameOver')
        }
      }
    }
    // 倒计时 9 秒
    if (this.continueT > 60 * 9) {
      this.setState(STATE.GAME_OVER)
      this.gameOverT = 0
      this.audio.stopBgm()
      this.audio.sfx('gameOver')
    }
  }

  _stepEnding() {
    this.endingT++
    if (this.endingT % 30 === 0) {
      this.effects.push(new Effect({
        kind: 'explode', x: rand(30, VIEW_W - 30), y: rand(HUD_H + 40, VIEW_H - 60),
      }))
    }
    for (const fx of this.effects) fx.update()
    this.effects = this.effects.filter(f => !f.dead)
    if (this.endingT > 60 * 12 || this.input.pressed('start')) {
      saveHiScore(Math.max(this.hiScore, this.score))
      this.setState(STATE.TITLE)
      this.audio.startBgm(BGM_TITLE)
    }
  }

  /* ============================================================
     游戏进行中
     ============================================================ */

  _stepPlaying() {
    const g = this

    // 暂停
    if (this.input.pressed('start')) {
      this.audio.sfx('pause')
      this.setState(STATE.PAUSED)
      return
    }

    if (this.stageIntroT > 0) this.stageIntroT--
    // 开场提示期间：只放特效、不推进战斗（原版开场 1 秒左右也是静止的）
    if (this.stageIntroT > 30) {
      for (const fx of this.effects) fx.update()
      this.effects = this.effects.filter(f => !f.dead)
      return
    }

    // ---- 玩家 ----
    this._updatePlayer()

    // ---- 子弹 ----
    for (const b of this.bullets) {
      b.update(this)
      if (this.mode === STAGE_MODE.BASE && b.friendly && !b.dead) this._baseBulletDrift(b)
    }
    this.bullets = this.bullets.filter(b => !b.dead)

    // ---- 敌人 ----
    for (const e of this.enemies) this._updateEnemy(e)
    this.enemies = this.enemies.filter(e => !e.remove)

    // ---- 特效 ----
    for (const fx of this.effects) fx.update()
    this.effects = this.effects.filter(f => !f.dead)

    // ---- 关卡逻辑 ----
    // 说明：基地关的 update() 在敌人物理之后跑，保证炮台/核心的屏幕投影
    // 与玩家子弹在同一帧内一致（否则会出现「打得中但判定不到」）。
    if (this.mode === STAGE_MODE.SIDE) this.side.update()
    else this.base.update()

    // ---- 碰撞 ----
    this._collide()

    // ---- 过关判定 ----
    if (this.mode === STAGE_MODE.SIDE) {
      if (this.side.finished) this._onStageClear()
    } else if (this.base.finished) {
      this._onStageClear()
    }

    // ---- 死亡处理 ----
    this._updateDeath()
  }

  /**
   * 基地关：玩家子弹向消失点收敛（越远越小、越靠近屏幕中心），
   * 还原 NES 伪 3D 里「射击打向屏幕深处」的观感。
   */
  _baseBulletDrift(b) {
    // 基地关：子弹向「当前最近目标」轻微制导（原版靠走位对准，这里给辅助）
    const tg = this.base?.nearestTargetScreen()
    if (tg) {
      // 轻微制导：向目标方向微调（补偿目标/自身的移动）
      const dx = tg.sx - b.x, dy = tg.sy - b.y
      const d = Math.hypot(dx, dy) || 1
      const sp = Math.hypot(b.vx, b.vy) || 4.2
      b.vx += ((dx / d) * sp - b.vx) * 0.12
      b.vy += ((dy / d) * sp - b.vy) * 0.12
    } else {
      // 无目标：轻微向消失点收拢（透视观感）
      const prog = 1 - Math.max(0, b.life) / (b.maxLife || 90)
      b.x += (VIEW_W / 2 - b.x) * 0.006 * (0.4 + prog)
    }
    // 飞到最远端（接近地平线）即消失
    if (b.y <= HUD_H + 40) b.dead = true
  }

  _onStageClear() {
    if (this.state === STATE.STAGE_CLEAR) return
    this.setState(STATE.STAGE_CLEAR)
    this.stageClearT = 0
    this.audio.stopBgm()
    this.audio.sfx('stageClear')
    // 剩余生命奖励
    this.score += 1000
  }

  /* ---------- 玩家 ---------- */

  _updatePlayer() {
    const p = this.player
    const inp = this.input
    if (!p) return

    if (p.spawnT > 0) p.spawnT--
    if (p.invuln > 0) p.invuln--
    if (p.barrier > 0) p.barrier--
    if (p.shootCd > 0) p.shootCd--
    if (p.flash > 0) p.flash--

    if (p.dead) {
      p.deadTimer++
      p.vy = Math.min(p.vy + GRAVITY, MAX_FALL)
      if (this.mode === STAGE_MODE.SIDE) {
        this.side.moveEntity(p, true)
      } else {
        p.y += p.vy
      }
      p.updatePose()
      return
    }

    // 水面判定
    if (this.mode === STAGE_MODE.SIDE) {
      const ws = this.side.waterSurfaceAt(p.cx)
      const gp = this.side.groundAt(p.cx)
      p.inWater = ws != null && (gp == null || gp > ws + 8) && p.y + p.h > ws + 2
    } else {
      p.inWater = false
    }

    // ---- 水平 ----
    const wantProne = inp.isDown('down') && p.onGround && !p.inWater
    if (wantProne !== p.prone) {
      if (this.mode === STAGE_MODE.SIDE) {
        // 卧倒前确保头顶无阻挡
        const before = p.h
        p.setProne(wantProne)
        const box = p.box()
        if (this.side.solidAt(box.x + 2, box.y) || this.side.solidAt(box.x + box.w - 2, box.y)) {
          p.setProne(!wantProne)
        }
      } else {
        p.setProne(wantProne)
      }
    }

    let speed = inp.isDown('b') || this.autoFire ? PLAYER.RUN_SPEED : PLAYER.WALK_SPEED
    if (p.prone) speed = PLAYER.WALK_SPEED * 0.6
    if (p.inWater) speed *= 0.75

    const left = inp.isDown('left')
    const right = inp.isDown('right')
    let ax = 0
    if (left && !right) { ax = -1; p.facing = -1 }
    else if (right && !left) { ax = 1; p.facing = 1 }

    if (p.inWater) {
      // 水中：浮力 + 可控（游到岸边的台阶处会自动被 step-up 带上岸）
      p.vx += (ax * speed - p.vx) * 0.25
      const up = inp.isDown('a') || inp.isDown('up')
      p.vy += up ? -0.34 : 0.05
      p.vy = clamp(p.vy, -1.5, 1.8)
      if (p.vy > 0 && !up) p.vy = Math.min(p.vy, 0.9)
    } else if (p.onGround) {
      p.vx += (ax * speed - p.vx) * 0.35
      if (Math.abs(p.vx) < 0.02) p.vx = 0
    } else if (p.inWater) {
      // 水中：不进入跳跃/重力分支（上面已处理）
    } else {
      // 空中：可微调（重力统一在下面的「下落」里施加一次，避免双倍重力）
      p.vx += ax * PLAYER.AIR_ACCEL
      p.vx = clamp(p.vx, -PLAYER.RUN_SPEED * 1.15, PLAYER.RUN_SPEED * 1.15)
      // 松开跳跃键减速上升（可变跳跃高度）
      if (p.vy < 0 && !inp.isDown('a')) p.vy += 0.16
    }

    // 郊狼时间：刚离开地面的几帧内仍允许起跳（避免「明明按了跳跃却掉坑」）
    if (p.onGround) p.coyote = PLAYER.COYOTE_FRAMES
    else if (p.coyote > 0) p.coyote--
    // 跳跃（地面 / 郊狼时间内均可）
    if (!p.inWater && (p.onGround || p.coyote > 0) && inp.pressed('a')) {
      p.vy = PLAYER.JUMP_VELOCITY
      p.onGround = false
      p.coyote = 0
      p.setProne(false)
      this.audio.sfx('jump')
    }

    // 下落（重力只在这里施加一次）
    if (!p.inWater) {
      p.vy = Math.min(p.vy + (p.onGround ? 0 : GRAVITY), MAX_FALL)
    }

    // ---- 瞄准（8 向）：-2 正上 / -1 斜上 / 0 平射 / 1 斜下 / 2 正下 ----
    const moving = Math.abs(p.vx) > 0.15 || left || right
    if (inp.isDown('up')) p.aim = moving ? -1 : -2
    else if (inp.isDown('down')) p.aim = p.prone ? 0 : (moving ? 1 : 2)
    else p.aim = 0

    // ---- 移动 / 碰撞 ----
    const wasAir = !p.onGround
    if (this.mode === STAGE_MODE.SIDE) {
      const landed = this.side.moveEntity(p, inp.isDown('down'))
      if (landed && wasAir) this.audio.sfx('land')
      // 贴地时吸附小落差（防止被 1px 边缘卡住）
      if (!p.inWater && p.onGround && !inp.isDown('down')) this.side.snapDownSlope(p)
      // 掉进深坑 / 落水判定
      const gp = this.side.groundAt(p.cx)
      if (!p.inWater && gp === null && p.y > VIEW_H + 20) {
        this.killPlayer(p, true)
      }
      if (p.y > VIEW_H + 40) this.killPlayer(p, true)
      // 保险：万一从网格缝隙掉出世界，直接按坠亡处理（不至于无限下坠）
      if (p.y > VIEW_H + 400) { p.vy = 0; p.y = VIEW_H + 40 }
      // 站地检测（走下坡）
      if (p.vy === 0 && !this.side.groundCheck(p) && !p.inWater) {
        p.onGround = false
      }
    } else {
      // 基地关：屏幕空间移动，无重力（伪 3D 里玩家只左右/上下移动）
      p.x = clamp(p.x + p.vx, 8, VIEW_W - 20)
      p.y = clamp(p.y + (p.vy || 0) * 0.4, HUD_H + 90, VIEW_H - 34)
      p.vx *= 0.8
      p.vy *= 0.8
      p.onGround = true
    }

    p.animT += Math.abs(p.vx) > 0.1 ? 1 : 0
    p.updatePose()

    // ---- 射击 ----
    const firing = inp.isDown('b') || (this.autoFire && inp.isDown('b')) || this.turbo
    if (firing && !p.dead) {
      if (this.mode === STAGE_MODE.SIDE) playerShoot(p, this)
      else playerShoot(p, this)   // 基地关同样发射，只是命中判定不同
    }
  }

  _updateDeath() {
    const p = this.player
    if (!p.dead) return
    if (p.deadTimer > 70) {
      p.deadTimer = 0
      this.lives--
      if (this.lives <= 0) {
        this.setState(STATE.CONTINUE)
        this.continueT = 0
        this.audio.stopBgm()
        this.audio.sfx('gameOver')
      } else {
        // 重生
        const sp = this.mode === STAGE_MODE.SIDE ? this.side.respawnPoint() : this.base.spawnPoint()
        p.x = sp.x
        p.y = sp.y
        p.vx = 0
        p.vy = 0
        p.dead = false
        p.spawnT = 40
        p.invuln = PLAYER.INVULN_FRAMES
        p.weapon = WEAPON.NORMAL
        p.barrier = 0
        p.setProne(false)
        p.h = PLAYER.H_STAND
      }
    }
  }

  /* ---------- 敌人 ---------- */

  spawnEnemyAt(type, x, opt = {}) {
    const groundY = this.mode === STAGE_MODE.SIDE ? (this.side.groundAt(x + 8) ?? VIEW_H - 40) : VIEW_H - 60
    const e = new Enemy({
      type, x, y: groundY - 24, hp: opt.hp ?? 1, prone: opt.prone,
      facing: -1,
    })
    e.state = 'walk'
    if (type === ENEMY.SHOOTER) {
      e.state = 'shoot'
      e.hp = opt.hp ?? 3
      e.facing = -1
    }
    if (type === ENEMY.JUMPER) {
      e.hp = opt.hp ?? 2
      e.jumpCd = rand(20, 60)
    }
    if (type === ENEMY.SCOUT) {
      e.hp = opt.hp ?? 1
      e.facing = -1
    }
    this.enemies.push(e)
    return e
  }

  spawnEnemyFromRight(type, opt = {}) {
    const x = this.camX + VIEW_W + 12
    return this.spawnEnemyAt(type, x, opt)
  }

  spawnEnemyFromLeft(type, opt = {}) {
    const x = this.camX - 12
    const e = this.spawnEnemyAt(type, x, opt)
    e.facing = 1
    return e
  }

  nearestPlayer(x, y) {
    let best = null, bd = 1e9
    for (const p of this.players) {
      if (p.dead) continue
      const d = Math.hypot(p.cx - x, p.cy - y)
      if (d < bd) { bd = d; best = p }
    }
    return best
  }

  _updateEnemy(e) {
    if (e.remove) return
    if (e.dead) {
      e.deadTimer = (e.deadTimer || 0) + 1
      e.y += 1.2
      if (e.deadTimer > 40) e.remove = true
      return
    }
    if (e.flash > 0) e.flash--
    if (e.hitCd > 0) e.hitCd--
    if (e.muzzle > 0) e.muzzle--
    e.animT++
    e.t = (e.t || 0) + 1

    const p = this.nearestPlayer(e.cx, e.cy)
    if (!p) return

    // 瞄准姿态：按玩家相对位置决定敌人举枪方向（渲染用）
    const dxP = p.cx - e.cx, dyP = p.cy - e.cy
    if (dyP < -14) e.aim = Math.abs(dxP) < 26 ? -2 : -1
    else if (dyP > 14) e.aim = Math.abs(dxP) < 26 ? 2 : 1
    else e.aim = 0

    // 屏幕外较远的敌人缓慢活动
    const onScreen = e.x > this.camX - 30 && e.x < this.camX + VIEW_W + 30

    switch (e.type) {
      case ENEMY.SOLDIER: this._soldierAI(e, p, onScreen); break
      case ENEMY.SCOUT: this._scoutAI(e, p, onScreen); break
      case ENEMY.JUMPER: this._jumperAI(e, p, onScreen); break
      case ENEMY.SHOOTER: this._shooterAI(e, p, onScreen); break
    }

    // 物理
    if (this.mode === STAGE_MODE.SIDE) {
      if (!e.onGround) e.vy = Math.min(e.vy + GRAVITY, MAX_FALL)
      this.side.moveEntity(e)
      const gp = this.side.groundAt(e.cx)
      if (gp === null && e.y > VIEW_H + 20) e.remove = true
    }
    e.updatePose()
  }

  _soldierAI(e, p, onScreen) {
    // 步兵：朝玩家走 / 停下开枪
    e.shootCd--
    const dx = p.cx - e.cx
    const dist = Math.abs(dx)
    if (dist > 8) {
      e.facing = dx > 0 ? 1 : -1
    }
    if (onScreen && dist < 130) {
      // 进入射程：停下射击
      if (e.shootCd <= 0 && dist < 110) {
        e.shootCd = rand(50, 110)
        e.muzzle = 6
        enemyShoot(e, this, p.cx, p.cy)
      }
      e.vx *= 0.82
    } else {
      e.vx += (e.facing * 0.55 - e.vx) * 0.12
    }
    // 偶尔跳跃（追击）
    if (e.onGround && onScreen && chance(0.006) && Math.abs(dx) > 40) {
      e.vy = -3.6
      e.onGround = false
    }
  }

  _scoutAI(e, p, onScreen) {
    // 侦察兵：快速跑动，靠近时扔手雷
    e.facing = p.cx > e.cx ? 1 : -1
    e.vx += (e.facing * 1.15 - e.vx) * 0.14
    e.grenadeCd--
    if (onScreen && e.grenadeCd <= 0 && Math.abs(p.cx - e.cx) < 140) {
      e.grenadeCd = rand(120, 220)
      // 手雷：抛物线
      const dx = p.cx - e.cx
      const t = 42
      this.bullets.push(new Bullet({
        x: e.cx, y: e.y + 6,
        vx: dx / t, vy: -2.6,
        type: 'grenade', friendly: false, gravity: 0.13,
        w: 8, h: 8, life: 200,
      }))
      this.audio.sfx('enemyShot')
    }
  }

  _jumperAI(e, p, onScreen) {
    // 跳跃兵：周期性大跳，向玩家方向
    e.jumpCd = (e.jumpCd || 0) - 1
    if (e.onGround) {
      e.vx *= 0.86
      if (onScreen && e.jumpCd <= 0) {
        e.jumpCd = rand(40, 90)
        e.facing = p.cx > e.cx ? 1 : -1
        e.vy = -5.2
        e.vx = e.facing * 1.5
        e.onGround = false
      }
    }
  }

  _shooterAI(e, p, onScreen) {
    // 固定炮手（蹲/站）：瞄准射击
    e.facing = p.cx > e.cx ? 1 : -1
    e.vx = 0
    e.shootCd--
    if (onScreen && e.shootCd <= 0 && Math.abs(p.cx - e.cx) < 150) {
      e.shootCd = rand(60, 130)
      e.muzzle = 6
      enemyShoot(e, this, p.cx, p.cy)
    }
  }

  /* ---------- 碰撞 ---------- */

  _collide() {
    const g = this

    // ---- 玩家子弹 vs 敌人 / Boss / 基地目标 ----
    for (const b of this.bullets) {
      if (!b.friendly || b.dead) continue
      const bb = b.box()

      if (this.mode === STAGE_MODE.SIDE) {
        // Boss
        if (this.side?.boss && !this.side.boss.dead) {
          if (aabb(bb, this.side.boss.box())) {
            const killed = this.side.boss.hurt(b.damage, b.y)
            this.audio.sfx('hit')
            this.effects.push(new Effect({ kind: 'spark', x: b.x, y: b.y }))
            if (killed === 'mouth') {
              this.audio.sfx('explode')
              this.effects.push(new Effect({ kind: 'explode', x: b.x, y: b.y }))
              this.addScore(500)
            } else if (killed) {
              this.audio.sfx('bigExplode')
              this.R.shake(4, 40)
              this.effects.push(new Effect({ kind: 'bigExplode', x: this.side.boss.x + 20, y: this.side.boss.y + 40, big: true }))
              this.addScore(3000)
            }
            if (!b.pierce) b.dead = true
          }
        }
        // 敌人
        for (const e of this.enemies) {
          if (e.dead || e.remove) continue
          if (!aabb(bb, e.box())) continue
          this.audio.sfx('hit')
          const killed = e.hurt(b.damage, this)
          if (killed) {
            this.audio.sfx('explode')
            this.effects.push(new Effect({ kind: 'explode', x: e.cx, y: e.cy }))
            this.addScore(100)
            // 掉落道具概率
            if (chance(0.06)) this._dropCapsule(e.cx, e.cy)
          }
          if (!b.pierce) { b.dead = true; break }
        }
        // 子弹撞地形
        if (!b.dead && b.type !== 'laser' && this.side.solidAt(b.x, b.y)) {
          // 火球反弹
          if (b.type === 'fire' && (b.bounces || 0) < 3) {
            b.bounces = (b.bounces || 0) + 1
            b.vy = -2.2
            b.vx *= 0.8
          } else {
            b.dead = true
            this.effects.push(new Effect({ kind: 'spark', x: b.x, y: b.y }))
          }
        }
      } else {
        // 基地关：3D 命中
        const hit = this.base.hitTest(b)
        if (hit) {
          if (hit.kind === 'core') {
            if (hit.ref.open === false) {
              // 核心关闭：弹开
              this.effects.push(new Effect({ kind: 'spark', x: b.x, y: b.y }))
              b.dead = true
              continue
            }
            hit.ref.hurt(b.damage)
            this.audio.sfx('hit')
            this.effects.push(new Effect({ kind: 'spark', x: b.x, y: b.y }))
            if (hit.ref.dead) {
              this.audio.sfx('bigExplode')
              this.R.shake(5, 50)
              this.addScore(2000)
              this.effects.push(new Effect({ kind: 'bigExplode', x: b.x, y: b.y, big: true }))
            }
            b.dead = true
          } else if (hit.kind === 'turret') {
            hit.ref.hp -= b.damage
            hit.ref.flash = 4
            this.audio.sfx('hit')
            this.effects.push(new Effect({ kind: 'spark', x: b.x, y: b.y }))
            if (hit.ref.hp <= 0) {
              hit.ref.dead = true
              this.audio.sfx('explode')
              this.effects.push(new Effect({ kind: 'explode', x: b.x, y: b.y }))
              this.addScore(150)
            }
            b.dead = true
          } else if (hit.kind === 'gunship') {
            hit.ref.hp -= b.damage
            hit.ref.flash = 4
            this.audio.sfx('hit')
            if (hit.ref.hp <= 0) {
              hit.ref.dead = true
              this.audio.sfx('explode')
              this.effects.push(new Effect({ kind: 'explode', x: b.x, y: b.y }))
              this.addScore(300)
            }
            b.dead = true
          }
        }
        // 飞出屏幕消失（向消失点飞时 y 变小）
        if (b.y < HUD_H + 30) b.dead = true
      }
    }

    // ---- 敌方子弹 vs 玩家 ----
    for (const p of this.players) {
      if (p.dead || p.invuln > 0 || p.barrier > 0 || p.spawnT > 0) continue
      if (this.mode === STAGE_MODE.BASE) continue   // 基地关在下面单独处理
      const hb = p.hitBox()
      for (const b of this.bullets) {
        if (b.friendly || b.dead) continue
        if (aabb(b.box(), hb)) {
          b.dead = true
          this.killPlayer(p)
          break
        }
      }
    }

    // ---- 敌人接触玩家 ----
    if (this.mode === STAGE_MODE.SIDE) {
      for (const p of this.players) {
        if (p.dead || p.invuln > 0 || p.barrier > 0 || p.spawnT > 0) continue
        const hb = p.hitBox()
        for (const e of this.enemies) {
          if (e.dead || e.remove) continue
          if (aabb(hb, e.box())) { this.killPlayer(p); break }
        }
      }
    } else {
      this.base.checkBulletHitPlayer()
    }
  }

  _dropCapsule(x, y) {
    const pool = [WEAPON.SPREAD, WEAPON.MACHINE, WEAPON.FIRE, WEAPON.LASER, WEAPON.RAPID, WEAPON.BARRIER]
    const w = pool[Math.floor(Math.random() * pool.length)]
    const pk = new Pickup({ x, y: y - 8, kind: 'capsule', weapon: w })
    // 敌方掉落属于「波次外道具」，直接挂到关卡的道具表
    if (this.side) this.side.pickupList.push(pk)
    else if (this.base) this.base.pickupList.push(pk)
  }

  collectPickup(pk, p) {
    if (pk.kind === 'capsule') {
      p.weapon = pk.weapon
      this.audio.sfx('weaponGet')
      this.addScore(1000)
    } else if (pk.kind === 'eagle') {
      this.audio.sfx('weaponGet')
      this.addScore(2000)
    } else if (pk.kind === 'life') {
      this.lives++
      this.audio.sfx('1up')
    }
  }

  addScore(n) {
    this.score += n
    if (this.score > this.hiScore) this.hiScore = this.score
  }

  /** 玩家死亡（force = 掉坑/落水，无尸体动画直接判定） */
  killPlayer(p, force = false) {
    if (p.dead || p.spawnT > 0) return
    if (p.barrier > 0) { p.barrier = 0; return }
    if (p.invuln > 0 && !force) return
    p.dead = true
    p.deadTimer = 0
    p.vy = force ? 2 : -3.2
    p.vx = -p.facing * 0.8
    this.audio.sfx('playerDie')
    this.effects.push(new Effect({ kind: 'explode', x: p.cx, y: p.cy }))
    this.R.shake(3, 20)
  }

  /* ============================================================
     绘制
     ============================================================ */

  draw() {
    const R = this.R
    R.begin()
    R.clear('#000000')

    switch (this.state) {
      case STATE.TITLE:
        renderTitle(this, R)
        break
      case STATE.BRIEFING:
        this._drawWorld()
        renderBriefing(this, R)
        break
      case STATE.PLAYING:
      case STATE.PAUSED:
        this._drawWorld()
        renderHUD(this, R)
        if (this.state === STATE.PAUSED) renderPause(this, R)
        break
      case STATE.STAGE_CLEAR:
        this._drawWorld()
        renderHUD(this, R)
        renderStageClear(this, R)
        break
      case STATE.CONTINUE:
        this._drawWorld()
        renderHUD(this, R)
        renderContinue(this, R)
        break
      case STATE.GAME_OVER:
        this._drawWorld()
        renderGameOver(this, R)
        break
      case STATE.ENDING:
        renderEnding(this, R)
        break
    }

    R.end()
  }

  _drawWorld() {
    if (this.mode === STAGE_MODE.SIDE && this.side) renderSide(this, this.R)
    else if (this.base) renderBase(this, this.R)
  }

  /* ============================================================
     外部控制（UI 按钮 / 调试）
     ============================================================ */

  press(action, down = true) { this.input.setVirtual(action, down) }

  togglePause() {
    if (this.state === STATE.PLAYING) { this.audio.sfx('pause'); this.setState(STATE.PAUSED) }
    else if (this.state === STATE.PAUSED) this.setState(STATE.PLAYING)
  }

  toggleMute() { this.audio.setMuted(!this.audio.muted) }

  toggleCrt() { this.R.crtOn = !this.R.crtOn }

  resize(cw, ch) { return this.R.resize(cw, ch) }
}

/* ============================================================
   最高分持久化
   ============================================================ */
const HI_KEY = 'contra_hiscore'

function loadHiScore() {
  try { return parseInt(localStorage.getItem(HI_KEY) || '0', 10) || 0 } catch { return 0 }
}

function saveHiScore(v) {
  try { localStorage.setItem(HI_KEY, String(v)) } catch { /* ignore */ }
}
