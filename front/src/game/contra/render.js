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
      c.fillStyle = 'rgba(0,0,0,0.16)'
      const step = Math.max(2, Math.round(this.scale))
      for (let y = 0; y < h; y += step) c.fillRect(0, y, w, Math.max(1, Math.floor(step / 3)))
      // 暗角
      const grd = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72)
      grd.addColorStop(0, 'rgba(0,0,0,0)')
      grd.addColorStop(1, 'rgba(0,0,0,0.42)')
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
      L.translate(px + sprite.width, py)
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
      for (let i = 0; i < 26; i++) {
        const x = (i * 97) % VIEW_W
        const y = HUD_H + ((i * 53) % 70)
        const on = ((t / 30 + i) | 0) % 2 === 0
        L.fillStyle = on ? '#fcfcfc' : '#a8a8c0'
        L.fillRect(x, y, 1, 1)
      }
    }
  }

  /** 远景视差山脉 / 树 */
  drawParallax(theme, camX, t) {
    const L = this.lctx
    const S = this.sprites
    if (!S) return
    if (theme.bg === 'jungle' || theme.bg === 'waterfall') {
      const px = -(camX * 0.28) % 512
      for (let i = -1; i < 4; i++) {
        const x = px + i * 180
        this.drawSprite(S.palm, x, VIEW_H - 96)
        this.drawSprite(S.palm2, x + 92, VIEW_H - 104)
      }
      // 远山
      const mx = -(camX * 0.14) % 320
      for (let i = -1; i < 4; i++) {
        const x = mx + i * 130
        L.fillStyle = '#285028'
        L.beginPath()
        L.moveTo(x, VIEW_H - 40)
        L.lineTo(x + 60, VIEW_H - 110)
        L.lineTo(x + 130, VIEW_H - 40)
        L.closePath()
        L.fill()
      }
    } else if (theme.bg === 'snow') {
      const px = -(camX * 0.28) % 400
      for (let i = -1; i < 4; i++) {
        this.drawSprite(S.pine, px + i * 120, VIEW_H - 88)
        this.drawSprite(S.pine, px + i * 120 + 56, VIEW_H - 96)
      }
    } else if (theme.bg === 'alien') {
      // 异形背景：触手状柱体
      const px = -(camX * 0.2) % 200
      for (let i = -1; i < 3; i++) {
        const x = px + i * 100
        L.fillStyle = '#601050'
        L.fillRect(x, VIEW_H - 120, 24, 120)
        L.fillStyle = '#902080'
        L.fillRect(x + 4, VIEW_H - 120, 16, 96)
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
