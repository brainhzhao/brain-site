/**
 * 输入管理：键盘 / 手柄 / 虚拟摇杆（移动端触控）
 * 对外只暴露 NES 语义动作：left right up down a(跳) b(射) start select
 */

export const ACTIONS = ['left', 'right', 'up', 'down', 'a', 'b', 'start', 'select']

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  KeyK: 'a', KeyX: 'a', KeyL: 'a',        // A 键 = 跳
  KeyJ: 'b', KeyZ: 'b', Space: 'b',        // B 键 = 射击
  Enter: 'start', NumpadEnter: 'start',
  ShiftRight: 'select', ShiftLeft: 'select', Tab: 'select',
}

/** 需要阻止浏览器默认行为的键（防止页面滚动） */
const PREVENT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab', 'Enter',
])

/** 科乐美秘技：上上下下左右左右 B A（原版 30 条命） */
const KONAMI = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a']

export class InputController {
  constructor() {
    this.down = Object.create(null)
    this.prev = Object.create(null)
    this.virtual = Object.create(null)   // 触屏 / 虚拟按钮
    this.enabled = true
    this._seq = []
    /** 本帧是否刚输入完秘技（由 game 消费后清零） */
    this.konami = false
    this._onKeyDown = this._onKeyDown.bind(this)
    this._onKeyUp = this._onKeyUp.bind(this)
    this._onBlur = this._onBlur.bind(this)
  }

  attach(target = window) {
    this._target = target
    target.addEventListener('keydown', this._onKeyDown, { passive: false })
    target.addEventListener('keyup', this._onKeyUp)
    window.addEventListener('blur', this._onBlur)
  }

  detach() {
    if (!this._target) return
    this._target.removeEventListener('keydown', this._onKeyDown)
    this._target.removeEventListener('keyup', this._onKeyUp)
    window.removeEventListener('blur', this._onBlur)
    this._target = null
  }

  _onKeyDown(e) {
    if (!this.enabled) return
    const act = KEYMAP[e.code]
    if (PREVENT.has(e.code)) e.preventDefault()
    if (!act) return
    if (!e.repeat) {
      this.down[act] = true
      this._feedSecret(act)
    }
  }

  /** 秘技序列匹配（虚拟手柄也会走 setVirtual，这里只处理键盘） */
  _feedSecret(act) {
    this._seq.push(act)
    if (this._seq.length > KONAMI.length) this._seq.shift()
    if (this._seq.length === KONAMI.length && KONAMI.every((k, i) => this._seq[i] === k)) {
      this.konami = true
      this._seq.length = 0
    }
  }

  _onKeyUp(e) {
    const act = KEYMAP[e.code]
    if (PREVENT.has(e.code)) e.preventDefault()
    if (!act) return
    this.down[act] = false
  }

  _onBlur() {
    for (const a of ACTIONS) { this.down[a] = false; this.virtual[a] = false }
  }

  /** 虚拟按钮（移动端） */
  setVirtual(action, pressed) {
    this.virtual[action] = !!pressed
    if (pressed) this._feedSecret(action)
  }

  clearVirtual() {
    for (const a of ACTIONS) this.virtual[a] = false
  }

  /** 每帧开头调用：采样手柄 + 合并虚拟输入 */
  sample() {
    const pad = this._gamepad()
    if (pad) {
      const dz = 0.45
      const ax = pad.axes[0] ?? 0
      const ay = pad.axes[1] ?? 0
      this.down.left = ax < -dz || pad.buttons[14]?.pressed
      this.down.right = ax > dz || pad.buttons[15]?.pressed
      this.down.up = ay < -dz || pad.buttons[12]?.pressed
      this.down.down = ay > dz || pad.buttons[13]?.pressed
      this.down.b = pad.buttons[2]?.pressed || pad.buttons[0]?.pressed || pad.buttons[7]?.pressed
      this.down.a = pad.buttons[1]?.pressed || pad.buttons[3]?.pressed || pad.buttons[5]?.pressed
      this.down.start = pad.buttons[9]?.pressed
      this.down.select = pad.buttons[8]?.pressed
    }
  }

  _gamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null
    const pads = navigator.getGamepads()
    for (const p of pads) if (p && p.connected) return p
    return null
  }

  isDown(a) {
    return !!(this.down[a] || this.virtual[a])
  }

  /** 本帧刚按下（上升沿） */
  pressed(a) {
    return this.isDown(a) && !this._wasDown(a)
  }

  _wasDown(a) {
    return !!(this.prev[a])
  }

  /** 每帧末尾调用：保存上一帧状态 */
  endFrame() {
    for (const a of ACTIONS) this.prev[a] = this.isDown(a)
  }

  /** 清空所有（暂停 / 死亡 / 切场景时） */
  reset() {
    for (const a of ACTIONS) { this.down[a] = false; this.prev[a] = false }
  }
}
