/**
 * 渲染层 —— 全部用 Canvas 2D 绘制像素精灵（imageSmoothingEnabled = false）。
 * 先画到 256x224 的离屏画布，再整数倍放大到屏幕，保证 NES 硬像素质感。
 */

import { VIEW_W, VIEW_H, HUD_H, WEAPON } from './constants.js'
import { TILE, GRID_H, TT } from './levels.js'
import { C } from './sprite.js'
import { hugeText, smallText } from './font.js'

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    // 离屏低分辨率画布
    this.low = document.createElement('canvas')
    this.low.width = VIEW_W
    this.low.height = VIEW_H
    this.lctx = this.low.getContext('2d', { alpha: false })
    this.lctx.imageSmoothingEnabled = false
    this.scale = 3
    this.offsetX = 0
    this.offsetY = 0
    this.shakeT = 0
    this.shakeMag = 0
    this.sprites = null
    this.scanlines = true
    this.crtOn = true
    this._vig = null
  }

  setSprites(s) { this.sprites = s }

  /** 依据容器尺寸计算整数倍缩放 */
  resize(cw, ch) {
    const s = Math.max(1, Math.min(Math.floor(cw / VIEW_W), Math.floor(ch / VIEW_H)))
    const exact = Math.min(cw / VIEW_W, ch / VIEW_H)
    // 若精确缩放 > 3.2 倍则用非整数以获得更大画面，但保持像素过滤关闭
    if (exact > s + 0.35) {
      this.scale = +exact.toFixed(3)
    } else {
      this.scale = s
    }
    const w = Math.round(VIEW_W * this.scale)
    const h = Math.round(VIEW_H * this.scale)
    this.canvas.width = w
    this.canvas.height = h
    this.canvas.style.width = w + 'px'
    this.canvas.style.height = h + 'px'
    this.offsetX = Math.round((cw - w) / 2)
    this.offsetY = Math.round((ch - h) / 2)
    this.ctx.imageSmoothingEnabled = false
    return { w, h }
  }

  shake(mag, frames = 12) {
    this.shakeMag = Math.max(this.shakeMag, mag)
    this.shakeT = Math.max(this.shakeT, frames)
  }

  begin() {
    this.lctx.imageSmoothingEnabled = false
    // 逻辑坐标系 ×2 映射到内部画布：所有既有绘制代码无需改动坐标
    this.lctx.setTransform(2, 0, 0, 2, 0, 0)
    if (this.shakeT > 0) {
      this.shakeT--
      this._sx = (Math.random() - 0.5) * this.shakeMag * 2
      this._sy = (Math.random() - 0.5) * this.shakeMag * 2
      if (this.shakeT <= 0) this.shakeMag = 0
    } else {
      this._sx = 0
      this._sy = 0
    }
    this.lctx.save()
    this.lctx.translate(Math.round(this._sx), Math.round(this._sy))
  }

  end() {
    this.lctx.restore()
    // 放大到主画布
    const ctx = this.ctx
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    ctx.drawImage(this.low, 0, 0, VIEW_W, VIEW_H, 0, 0, this.canvas.width, this.canvas.height)
    if (this.crtOn) this._crt(ctx)
  }

  /** CRT 扫描线 + 暗角 */
  _crt(ctx) {
    const w = this.canvas.width, h = this.canvas.height
    if (!this._scanCv || this._scanCv.height !== h || this._scanCv.width !== w) {
      const cv = document.createElement('canvas')
      cv.width = w; cv.height = h
      const c = cv.getContext('2d')
      c.fillStyle = 'rgba(0,0,0,0.11)'          // 扫描线（更轻，画面更亮）
      const step = Math.max(2, Math.round(this.scale))
      for (let y = 0; y < h; y += step) c.fillRect(0, y, w, Math.max(1, Math.floor(step / 3)))
      // 暗角
      const grd = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78)
      grd.addColorStop(0, 'rgba(0,0,0,0)')
      grd.addColorStop(1, 'rgba(0,0,0,0.30)')
      c.fillStyle = grd
      c.fillRect(0, 0, w, h)
      this._scanCv = cv
    }
    ctx.drawImage(this._scanCv, 0, 0)
  }

  /* ---------- 基础绘制 ---------- */

  clear(color = '#000') {
    this.lctx.fillStyle = color
    this.lctx.fillRect(-8, -8, VIEW_W + 16, VIEW_H + 16)
  }

  drawSprite(sprite, x, y, flipX = false) {
    if (!sprite) return
    const L = this.lctx
    const px = Math.round(x), py = Math.round(y)
    if (flipX) {
      L.save()
      // 精灵画布是逻辑尺寸的 2 倍（见 PixBuf.toCanvas），翻转时右缘对齐逻辑坐标
      L.translate(px + sprite.width / 2, py)
      L.scale(-1, 1)
      L.drawImage(sprite, 0, 0)
      L.restore()
    } else {
      L.drawImage(sprite, px, py)
    }
  }

  rect(x, y, w, h, color) {
    this.lctx.fillStyle = color
    this.lctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  outline(x, y, w, h, color) {
    const L = this.lctx
    L.strokeStyle = color
    L.lineWidth = 1
    L.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1)
  }

  text(str, x, y, size = 'small', color = '#fff', align = 'left') {
    const L = this.lctx
    const font = size === 'huge' ? hugeText : smallText
    const glyphs = font(str)
    let w = 0
    for (const g of glyphs) w += g.w + 1
    w = Math.max(0, w - 1)
    let ox = x
    if (align === 'center') ox = Math.round(x - w / 2)
    else if (align === 'right') ox = Math.round(x - w)
    for (const g of glyphs) {
      for (let j = 0; j < g.rows.length; j++) {
        const row = g.rows[j]
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '#') {
            L.fillStyle = color
            L.fillRect(ox + i, Math.round(y) + j, 1, 1)
          }
        }
      }
      ox += g.w + 1
    }
    return w
  }

  textWidth(str, size = 'small') {
    const font = size === 'huge' ? hugeText : smallText
    let w = 0
    for (const g of font(str)) w += g.w + 1
    return Math.max(0, w - 1)
  }

  /* ---------- 背景 ---------- */

  drawSky(theme, t) {
    const L = this.lctx
    const s = theme.sky
    const grd = L.createLinearGradient(0, HUD_H, 0, VIEW_H)
    grd.addColorStop(0, s.top)
    grd.addColorStop(0.55, s.mid)
    grd.addColorStop(1, s.bot)
    L.fillStyle = grd
    L.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H)
    if (theme.sky.stars) {
      // 星星（缓慢闪烁）
      for (let i = 0; i < 34; i++) {
        const x = (i * 97) % VIEW_W
        const y = HUD_H + ((i * 53) % 74)
        const on = ((t / 30 + i) | 0) % 2 === 0
        L.fillStyle = on ? '#fcfcfc' : '#a8a8c0'
        L.fillRect(x, y, 1, 1)
        if (i % 9 === 0) {
          L.fillStyle = 'rgba(252,252,252,0.35)'
          L.fillRect(x - 1, y, 3, 1)
          L.fillRect(x, y - 1, 1, 3)
        }
      }
    }
    if (theme.sky.moon) {
      // 月亮（带环形山）
      const mx = 196, my = HUD_H + 26
      L.fillStyle = 'rgba(252,252,252,0.14)'
      L.fillRect(mx - 12, my - 12, 24, 24)
      L.fillStyle = '#f8f8d8'
      L.fillRect(mx - 7, my - 7, 14, 14)
      L.fillStyle = '#d8d8b0'
      L.fillRect(mx - 3, my - 4, 4, 4)
      L.fillRect(mx + 2, my + 1, 3, 3)
      L.fillRect(mx - 5, my + 3, 2, 2)
    }
  }

  /**
   * 三层视差背景：云(0.08) → 远山(0.14) → 中景(0.32) → 近景(0.55)
   * 每层按主题取不同素材，营造纵深。
   */
  drawParallax(theme, camX, t) {
    const L = this.lctx
    const S = this.sprites
    if (!S) return
    const bg = theme.bg

    /* ---------- 云（最远） ---------- */
    if (theme.sky.clouds !== false) {
      const cxp = -(camX * 0.08) % 340
      for (let i = -1; i < 3; i++) {
        const x = cxp + i * 128 + 18
        const y = HUD_H + 12 + ((i * 37) % 34)
        this._cloud(x, y, 1 + (i % 2))
      }
    }

    /* ---------- 远山（0.14） ---------- */
    const farColors = {
      jungle: ['#1c4020', '#285028'],
      waterfall: ['#1c4038', '#2c5850'],
      snow: ['#28345c', '#3c4c78'],
      alien: ['#3c1040', '#501860'],
      base: ['#101024', '#1c1c38'],
    }[bg] || ['#204028', '#2c5038']
    const mx = -(camX * 0.14) % 300
    for (let i = -1; i < 4; i++) {
      const x = mx + i * 120
      const peak = 60 + ((i * 47) % 40)
      L.fillStyle = farColors[0]
      L.beginPath()
      L.moveTo(x, VIEW_H - 30)
      L.lineTo(x + 52, VIEW_H - 30 - peak)
      L.lineTo(x + 116, VIEW_H - 30)
      L.closePath()
      L.fill()
      L.fillStyle = farColors[1]
      L.beginPath()
      L.moveTo(x + 52, VIEW_H - 30 - peak)
      L.lineTo(x + 116, VIEW_H - 30)
      L.lineTo(x + 86, VIEW_H - 30)
      L.closePath()
      L.fill()
      // 雪顶
      if (bg === 'snow') {
        L.fillStyle = '#a8d8f8'
        L.fillRect(x + 44, VIEW_H - 30 - peak + 2, 16, 3)
      }
    }

    /* ---------- 中景（0.32） ---------- */
    const midX = -(camX * 0.32)
    if (bg === 'jungle' || bg === 'waterfall') {
      for (let i = -1; i < 4; i++) {
        const x = ((midX + i * 96) % (96 * 5) + 96 * 5) % (96 * 5) - 96
        this.drawSprite(S.bigTree[i & 1], x, VIEW_H - 116)
      }
      // 树冠带
      L.fillStyle = '#185018'
      L.fillRect(0, VIEW_H - 74, VIEW_W, 14)
      for (let i = 0; i < 26; i++) {
        const x = ((-(camX * 0.32) + i * 13) % (VIEW_W + 26) + VIEW_W + 26) % (VIEW_W + 26) - 13
        L.fillStyle = i % 2 ? '#206020' : '#185018'
        L.fillRect(x, VIEW_H - 78, 12, 6)
      }
    } else if (bg === 'snow') {
      const px = ((midX) % 220 + 220) % 220 - 60
      for (let i = -1; i < 4; i++) {
        this.drawSprite(S.pine, px + i * 74, VIEW_H - 100)
        this.drawSprite(S.pine, px + i * 74 + 34, VIEW_H - 92)
      }
    } else if (bg === 'alien') {
      const px = ((midX) % 180 + 180) % 180 - 60
      for (let i = -1; i < 3; i++) {
        const x = px + i * 90
        const wob = Math.sin((t + i * 60) / 40) * 2
        L.fillStyle = '#4c1044'
        L.fillRect(x, VIEW_H - 130 + wob, 26, 130)
        L.fillStyle = '#7c2070'
        L.fillRect(x + 5, VIEW_H - 126 + wob, 16, 110)
        L.fillStyle = '#f878f8'
        L.fillRect(x + 9, VIEW_H - 118 + wob, 8, 4)
      }
    }

    /* ---------- 近景（0.55） ---------- */
    const nx = -(camX * 0.55)
    const D = S.deco
    if (!D) return
    if (bg === 'jungle' || bg === 'waterfall') {
      const period = 150
      for (let i = -1; i < 3; i++) {
        const x = ((nx + i * period) % (period * 3) + period * 3) % (period * 3) - period
        this.drawSprite(S.palm, x, VIEW_H - 92)
        this.drawSprite(D.bush[(i + 3) % 3], x + 40, VIEW_H - 46)
        this.drawSprite(D.rock[i % 3], x + 76, VIEW_H - 30)
      }
    } else if (bg === 'snow') {
      const period = 120
      for (let i = -1; i < 3; i++) {
        const x = ((nx + i * period) % (period * 3) + period * 3) % (period * 3) - period
        this.drawSprite(D.snow[(i + 3) % 3], x, VIEW_H - 38)
        this.drawSprite(D.rock[(i + 1) % 3], x + 56, VIEW_H - 28)
      }
    } else if (bg === 'alien') {
      const period = 110
      for (let i = -1; i < 3; i++) {
        const x = ((nx + i * period) % (period * 3) + period * 3) % (period * 3) - period
        this.drawSprite(D.pod[(i + 3) % 3], x + 8, VIEW_H - 44)
        this.drawSprite(D.pod[(i + 1) % 3], x + 58, VIEW_H - 36)
      }
    }
  }

  /** 像素云 */
  _cloud(x, y, scale = 1) {
    const L = this.lctx
    L.fillStyle = 'rgba(252,252,252,0.5)'
    L.fillRect(x, y + 3 * scale, 30 * scale, 4 * scale)
    L.fillRect(x + 5 * scale, y, 18 * scale, 4 * scale)
    L.fillRect(x + 10 * scale, y - 2 * scale, 10 * scale, 3 * scale)
    L.fillStyle = 'rgba(168,224,252,0.35)'
    L.fillRect(x + 2 * scale, y + 6 * scale, 24 * scale, 2 * scale)
  }

  /** 天气 / 氛围粒子（绘制在实体之上） */
  drawWeather(theme, camX, t) {
    const L = this.lctx
    const kind = theme.weather
    if (!kind) return
    const H = VIEW_H - HUD_H
    if (kind === 'snow') {
      for (let i = 0; i < 54; i++) {
        const r = ((i * 9301 + 49297) % 233280) / 233280
        const x = (((r * VIEW_W) + Math.sin((t + i * 30) / 26) * 7) % VIEW_W + VIEW_W) % VIEW_W
        const y = HUD_H + ((t * (0.45 + (i % 4) * 0.2) + i * 41) % H)
        L.fillStyle = (i % 6 === 0) ? '#fcfcfc' : '#a8e0fc'
        L.fillRect(x | 0, y | 0, 1, (i % 9 === 0) ? 2 : 1)
      }
    } else if (kind === 'firefly') {
      for (let i = 0; i < 24; i++) {
        const x = (((i * 137 + t * 0.32) % (VIEW_W + 40)) + VIEW_W + 40) % (VIEW_W + 40) - 20
        const y = HUD_H + 26 + ((i * 23) % 118) + Math.sin((t + i * 50) / 40) * 18
        if (((t / 24 + i) | 0) % 3 === 0) continue
        L.fillStyle = 'rgba(248,216,120,0.30)'
        L.fillRect((x | 0) - 1, (y | 0) - 1, 4, 4)
        L.fillStyle = '#f8d878'
        L.fillRect(x | 0, y | 0, 2, 2)
      }
    } else if (kind === 'mist') {
      L.save()
      L.globalAlpha = 0.16
      for (let i = 0; i < 6; i++) {
        const y = HUD_H + 30 + i * 30
        const x = ((t * (0.5 + i * 0.22) + i * 90) % (VIEW_W + 90)) - 90
        L.fillStyle = '#d8f0fc'
        L.fillRect(x, y, 76, 3)
      }
      L.restore()
    } else if (kind === 'spore') {
      for (let i = 0; i < 28; i++) {
        const x = (((i * 97 + Math.sin((t + i * 40) / 30) * 12) % VIEW_W) + VIEW_W) % VIEW_W
        const y = HUD_H + ((i * 67 + t * 0.28) % H)
        L.fillStyle = (i % 3 === 0) ? '#f878f8' : '#6844fc'
        L.fillRect(x | 0, y | 0, 1, 1)
      }
    }
  }
}

/* ============================================================
   精灵缓存：把所有 PixBuf 转成离屏 canvas
   ============================================================ */
export function buildSpriteCache(builders) {
  const cache = {}
  for (const k in builders) {
    const v = builders[k]
    if (v && v.toCanvas) cache[k] = v.toCanvas()
    else if (Array.isArray(v)) cache[k] = v.map(b => (b && b.toCanvas ? b.toCanvas() : null))
    else if (v && typeof v === 'object') {
      cache[k] = {}
      for (const k2 in v) cache[k][k2] = v[k2] && v[k2].toCanvas ? v[k2].toCanvas() : null
    }
  }
  return cache
}
