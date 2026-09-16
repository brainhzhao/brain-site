/**
 * NES 风格音效引擎 —— WebAudio 程序化合成，无外部音频文件。
 * 2A03 芯片有两路方波(占空比可调)、一路三角波(贝斯)、一路噪声(打击/爆炸)。
 * 这里用 OscillatorNode + 自定义噪声 buffer 近似还原。
 */

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.muted = false
    this.volume = 0.35
    this._noiseBuf = null
    this._bgmTimer = null
    this._bgmStep = 0
    this._bgmSeq = null
    this._ready = false
  }

  /** 必须在用户手势后调用 */
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    this.ctx = new AC()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : this.volume
    // 轻微低通，模拟老式扬声器
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 12000
    this.master.connect(lp)
    lp.connect(this.ctx.destination)
    this._buildNoise()
    this._ready = true
  }

  _buildNoise() {
    const len = this.ctx.sampleRate * 1.0
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const d = buf.getChannelData(0)
    // 2A03 噪声是 LFSR 伪随机，这里做「金属感」噪声
    let reg = 1
    for (let i = 0; i < len; i++) {
      const bit = (reg ^ (reg >> 1)) & 1
      reg = (reg >> 1) | (bit << 14)
      d[i] = (reg & 1) ? 0.85 : -0.85
    }
    this._noiseBuf = buf
  }

  setMuted(m) {
    this.muted = m
    if (this.master) this.master.gain.value = m ? 0 : this.volume
  }

  setVolume(v) {
    this.volume = v
    if (this.master && !this.muted) this.master.gain.value = v
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0 }

  /* ---------- 基础发声单元 ---------- */

  /** 方波（占空比 duty: 0.125/0.25/0.5/0.75 模拟 2A03） */
  _pulse(freq, dur, { duty = 0.5, vol = 0.3, decay = 0, slide = 0, delay = 0 } = {}) {
    if (!this._ready) return
    const t0 = this.t + delay
    const osc = this.ctx.createOscillator()
    // 用 PeriodicWave 构造占空比可调的方波
    const n = 32
    const real = new Float32Array(n)
    const imag = new Float32Array(n)
    for (let i = 1; i < n; i++) {
      // 傅里叶：占空比 d 的方波
      real[i] = (2 / (i * Math.PI)) * Math.sin(Math.PI * i * duty)
      imag[i] = 0
    }
    const wave = this.ctx.createPeriodicWave(real, imag, { disableNormalization: false })
    osc.setPeriodicWave(wave)
    osc.frequency.setValueAtTime(freq, t0)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur)

    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005)
    if (decay) {
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    } else {
      g.gain.setValueAtTime(vol, t0 + dur * 0.7)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    }
    osc.connect(g); g.connect(this.master)
    osc.start(t0); osc.stop(t0 + dur + 0.02)
  }

  /** 三角波（贝斯 / 低音） */
  _tri(freq, dur, { vol = 0.35, delay = 0, slide = 0 } = {}) {
    if (!this._ready) return
    const t0 = this.t + delay
    const osc = this.ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, t0)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g); g.connect(this.master)
    osc.start(t0); osc.stop(t0 + dur + 0.02)
  }

  /** 噪声（爆炸 / 脚步 / 打击） */
  _noise(dur, { vol = 0.3, delay = 0, lp = 4000, hp = 0, decay = true } = {}) {
    if (!this._ready || !this._noiseBuf) return
    const t0 = this.t + delay
    const src = this.ctx.createBufferSource()
    src.buffer = this._noiseBuf
    src.loop = true
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(lp, t0)
    f.frequency.exponentialRampToValueAtTime(Math.max(120, lp * 0.15), t0 + dur)
    let node = src
    node.connect(f)
    if (hp) {
      const hpf = this.ctx.createBiquadFilter()
      hpf.type = 'highpass'
      hpf.frequency.value = hp
      f.connect(hpf)
      node = hpf
    } else {
      node = f
    }
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, t0)
    if (decay) g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    else { g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur) }
    node.connect(g); g.connect(this.master)
    src.start(t0); src.stop(t0 + dur + 0.02)
  }

  /* ---------- 游戏音效 ---------- */

  sfx(name) {
    if (!this._ready || this.muted) return
    switch (name) {
      case 'shoot':       // 普通/M 枪：短促下滑方波
        this._pulse(880, 0.06, { duty: 0.25, vol: 0.22, slide: -600, decay: true })
        this._noise(0.05, { vol: 0.12, lp: 6000 })
        break
      case 'spread':      // 散弹：更闷
        this._pulse(520, 0.08, { duty: 0.5, vol: 0.2, slide: -300, decay: true })
        this._noise(0.07, { vol: 0.14, lp: 3200 })
        break
      case 'laser':       // 激光：高频长滑音
        this._pulse(1600, 0.16, { duty: 0.125, vol: 0.18, slide: -1200, decay: true })
        break
      case 'fire':        // 火球：噪声为主
        this._noise(0.14, { vol: 0.22, lp: 1400, hp: 200 })
        this._pulse(180, 0.12, { duty: 0.5, vol: 0.12, slide: -80 })
        break
      case 'enemyShot':
        this._pulse(420, 0.07, { duty: 0.5, vol: 0.14, slide: -160 })
        break
      case 'jump':
        this._pulse(300, 0.1, { duty: 0.5, vol: 0.18, slide: 340 })
        break
      case 'land':
        this._noise(0.05, { vol: 0.1, lp: 900 })
        break
      case 'explode':     // 小爆炸
        this._noise(0.34, { vol: 0.42, lp: 2600, hp: 60 })
        this._tri(90, 0.3, { vol: 0.26, slide: -50 })
        break
      case 'bigExplode':  // Boss / 大门爆炸
        this._noise(0.9, { vol: 0.55, lp: 3000, hp: 40 })
        this._tri(70, 0.8, { vol: 0.32, slide: -40 })
        this._pulse(140, 0.5, { duty: 0.5, vol: 0.14, slide: -90, delay: 0.06 })
        break
      case 'hit':         // 敌人中弹
        this._noise(0.06, { vol: 0.18, lp: 5000, hp: 400 })
        break
      case 'playerDie':   // 玩家死亡：下行琶音
        this._pulse(520, 0.5, { duty: 0.5, vol: 0.3, slide: -420 })
        this._pulse(260, 0.55, { duty: 0.25, vol: 0.2, slide: -180, delay: 0.05 })
        this._noise(0.5, { vol: 0.2, lp: 1800 })
        break
      case 'powerup':     // 吃胶囊
        [660, 880, 1100, 1320].forEach((f, i) =>
          this._pulse(f, 0.08, { duty: 0.5, vol: 0.24, delay: i * 0.045 }))
        break
      case 'weaponGet':   // 老鹰 + 火力升级
        [523, 659, 784, 1047, 1319].forEach((f, i) =>
          this._pulse(f, 0.11, { duty: 0.25, vol: 0.26, delay: i * 0.06 }))
        break
      case '1up':
        [784, 1047, 1319, 1568].forEach((f, i) =>
          this._pulse(f, 0.13, { duty: 0.5, vol: 0.24, delay: i * 0.08 }))
        break
      case 'coin':
        this._pulse(988, 0.07, { duty: 0.5, vol: 0.2 })
        this._pulse(1319, 0.14, { duty: 0.5, vol: 0.2, delay: 0.07 })
        break
      case 'menu':
        this._pulse(660, 0.05, { duty: 0.5, vol: 0.2 })
        break
      case 'pause':
        this._pulse(440, 0.08, { duty: 0.25, vol: 0.22 })
        this._pulse(330, 0.1, { duty: 0.25, vol: 0.22, delay: 0.08 })
        break
      case 'stageClear':  // 过关小旋律
        [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]].forEach(([f, d]) =>
          this._pulse(f, 0.16, { duty: 0.5, vol: 0.24, delay: d }))
        break
      case 'gameOver':
        [[392, 0], [349, 0.2], [311, 0.4], [262, 0.6]].forEach(([f, d]) =>
          this._pulse(f, 0.22, { duty: 0.5, vol: 0.28, delay: d }))
        this._tri(130, 0.9, { vol: 0.2, delay: 0.6, slide: -40 })
        break
      case 'bossWarn':    // 警报
        for (let i = 0; i < 3; i++) {
          this._pulse(880, 0.1, { duty: 0.5, vol: 0.26, delay: i * 0.2 })
          this._pulse(660, 0.1, { duty: 0.5, vol: 0.26, delay: i * 0.2 + 0.1 })
        }
        break
      default:
        break
    }
  }

  /* ---------- BGM ---------- */

  /**
   * 极简 BGM 序列器。seq: { bpm, bass:[note...], lead:[note...] }
   * note 为 MIDI 音高数字，null 表示休止。
   */
  startBgm(seq) {
    this.stopBgm()
    if (!this._ready) return
    this._bgmSeq = seq
    this._bgmStep = 0
    const stepMs = (60000 / seq.bpm) / 2  // 八分音符
    this._bgmTimer = setInterval(() => this._bgmTick(), stepMs)
  }

  stopBgm() {
    if (this._bgmTimer) { clearInterval(this._bgmTimer); this._bgmTimer = null }
    this._bgmSeq = null
  }

  _bgmTick() {
    if (!this._ready || this.muted || !this._bgmSeq) return
    const s = this._bgmSeq
    const i = this._bgmStep
    this._bgmStep = (this._bgmStep + 1) % 64
    const bass = s.bass[i % s.bass.length]
    if (bass) {
      this._tri(midiToFreq(bass), (60000 / s.bpm) / 1000 * 0.42, { vol: 0.16 })
    }
    const lead = s.lead[i % s.lead.length]
    if (lead) {
      this._pulse(midiToFreq(lead), (60000 / s.bpm) / 1000 * 0.4, {
        duty: 0.25, vol: 0.1,
      })
    }
    if (s.drum && s.drum[i % s.drum.length]) {
      this._noise(0.05, { vol: 0.1, lp: 3000 })
    }
  }

  dispose() {
    this.stopBgm()
    if (this.ctx) { this.ctx.close(); this.ctx = null; this._ready = false }
  }
}

export function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12)
}
