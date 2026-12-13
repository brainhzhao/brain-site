/**
 * 关卡碰撞数据访问层
 *
 * 数据来源：NES 魂斗罗原版关卡位图（maps/stageN_png.js），
 * 由 tools 按 16x8 的 cell 采样生成 solid / water 两个位平面。
 *
 * 对外提供统一的「世界坐标 → 是否实心 / 是否水」查询，
 * 横向关（1/5/6/7/8）与纵向关（2/3/4）都走这套接口。
 */

import STAGE_COLLISION, { CELL_W, CELL_H } from './stageCollision.js'
import { HUD_H } from '../constants.js'

const cache = Object.create(null)

/** 解码 base64 → Uint8Array */
function b64(str) {
  const bin = atob(str)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** 取得某关的解码后网格（含缓存） */
export function getStageCollision(stageId) {
  if (cache[stageId]) return cache[stageId]
  const d = STAGE_COLLISION[stageId]
  if (!d) return null
  const g = {
    w: d.w,
    h: d.h,
    cols: d.cols,
    rows: d.rows,
    cw: CELL_W,
    ch: CELL_H,
    solid: b64(d.solid),
    water: b64(d.water),
  }
  cache[stageId] = g
  return g
}

/** bit 平面取值 */
function bit(plane, i) {
  return (plane[i >> 3] >> (i & 7)) & 1
}

/**
 * 世界坐标查询。
 * 说明：位图的 y=0 对应游戏画面的 y=HUD_H（HUD 下方第一行），
 * 因为原版位图是「整屏」截图，HUD 已经在画面顶部之外。
 */
export function cellAt(grid, px, py) {
  if (!grid) return 0
  const c = Math.floor(px / grid.cw)
  const r = Math.floor((py - HUD_H) / grid.ch)
  if (c < 0 || c >= grid.cols) return 0
  if (r < 0) return 0
  if (r >= grid.rows) return 0
  const i = r * grid.cols + c
  if (bit(grid.solid, i)) return 1
  if (bit(grid.water, i)) return 2
  return 0
}

export function solidAt(grid, px, py) { return cellAt(grid, px, py) === 1 }
export function waterAt(grid, px, py) { return cellAt(grid, px, py) === 2 }

/** 某 x 处最高的实心顶面 y（世界坐标）；没有则返回 null */
export function surfaceAt(grid, px, fromY = HUD_H) {
  if (!grid) return null
  const c = Math.floor(px / grid.cw)
  if (c < 0 || c >= grid.cols) return null
  const r0 = Math.max(0, Math.floor((fromY - HUD_H) / grid.ch))
  for (let r = r0; r < grid.rows; r++) {
    const i = r * grid.cols + c
    if (bit(grid.solid, i)) return HUD_H + r * grid.ch
  }
  return null
}

/** 某 x 处水面 y */
export function waterSurfaceAt(grid, px) {
  if (!grid) return null
  const c = Math.floor(px / grid.cw)
  if (c < 0 || c >= grid.cols) return null
  for (let r = 0; r < grid.rows; r++) {
    const i = r * grid.cols + c
    if (bit(grid.water, i)) return HUD_H + r * grid.ch
  }
  return null
}

export { CELL_W, CELL_H }
