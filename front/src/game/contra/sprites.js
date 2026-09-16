/**
 * 精灵缓存：把所有程序化 PixBuf 一次性转成离屏 canvas
 */

import * as SP from './sprite.js'
import { WEAPON } from './constants.js'
import { TT } from './levels.js'

const P2 = { uniform: SP.C.u, band: SP.C.r }      // 1P：蓝衣红头带（Bill）
const P2B = { uniform: SP.C.R, band: SP.C.y }     // 备选配色

export function buildSprites() {
  const S = {}

  /* ---- 玩家（1P） ---- */
  S.player = {}
  S.playerShoot = {}
  const poses = {
    stand: 'stand', run0: 'run0', run1: 'run1', run2: 'run2', run3: 'run3',
    jump: 'jump', fall: 'fall', prone: 'prone', swim: 'swim', die: 'die',
    standUp: 'stand', runUp: 'run0', jumpUp: 'jump',
  }
  for (const k in poses) {
    const pose = poses[k]
    const aim = (k === 'standUp' || k === 'runUp' || k === 'jumpUp') ? -1 : 0
    S.player[k] = SP.humanoid({ ...P2, pose, aim }).toCanvas()
    S.playerShoot[k] = SP.humanoid({ ...P2, pose, aim, flash: true }).toCanvas()
  }

  /* ---- 敌人（士兵：绿衣） ---- */
  S.enemy = {}
  const E = { uniform: SP.C.N, band: SP.C.k, skin: SP.C.s, hair: SP.C.k, gun: SP.C.G }
  for (const k in poses) {
    const pose = poses[k]
    const aim = (k === 'standUp' || k === 'runUp' || k === 'jumpUp') ? -1 : 0
    S.enemy[k] = SP.humanoid({ ...E, pose, aim }).toCanvas()
  }
  S.enemy.flashWhite = SP.humanoid({ ...E, pose: 'stand', aim: 0 }).toCanvas()
  // 闪白版本：把非透明像素替换为白色
  S.enemy.flashWhite = whiten(S.enemy.stand)

  /* ---- 侦察兵（跑动，红衣） ---- */
  S.scout = {}
  const SC = { uniform: SP.C.R, band: SP.C.y, skin: SP.C.s, hair: SP.C.h, gun: SP.C.g }
  for (const k in poses) {
    const pose = poses[k]
    const aim = (k === 'standUp' || k === 'runUp' || k === 'jumpUp') ? -1 : 0
    S.scout[k] = SP.humanoid({ ...SC, pose, aim }).toCanvas()
  }
  S.scout.flashWhite = whiten(S.scout.stand)

  /* ---- 子弹 ---- */
  S.bullet = {
    normal: SP.bulletSprite('normal').toCanvas(),
    spread: SP.bulletSprite('spread').toCanvas(),
    laser: SP.bulletSprite('laser').toCanvas(),
    enemy: SP.bulletSprite('enemy').toCanvas(),
    fire: [0, 1, 2, 3].map(i => SP.bulletSprite('fire', i).toCanvas()),
  }
  S.grenade = SP.grenade().toCanvas()
  S.cannonBall = SP.cannonBall().toCanvas()

  /* ---- 爆炸 ---- */
  S.explosion = [0, 1, 2, 3].map(i => SP.explosion(i).toCanvas())
  S.explosionBig = [0, 1, 2, 3].map(i => SP.explosion(i).toCanvas())

  /* ---- 道具 ---- */
  S.capsules = {}
  for (const w of [WEAPON.MACHINE, WEAPON.SPREAD, WEAPON.FIRE, WEAPON.LASER, WEAPON.RAPID, WEAPON.BARRIER]) {
    S.capsules[w] = [
      SP.capsule(weaponLetter(w), 0).toCanvas(),
      SP.capsule(weaponLetter(w), 1).toCanvas(),
    ]
  }
  S.eagle = [SP.eagle(0).toCanvas(), SP.eagle(1).toCanvas()]

  /* ---- 基地关 ---- */
  S.turret = SP.turretSprite(2).toCanvas()
  S.gunShip = SP.gunShip().toCanvas()

  /* ---- 瓦片（top：表面，body：内部） ---- */
  S.tiles = {
    [TT.GROUND]: {
      top: SP.tileJungleGround().toCanvas(),
      body: SP.tileJungleDirt().toCanvas(),
    },
    [TT.DIRT]: {
      top: SP.tileJungleDirt().toCanvas(),
      body: SP.tileJungleDirt().toCanvas(),
    },
    [TT.ROCK]: { top: SP.tileRock().toCanvas(), body: SP.tileRock().toCanvas() },
    [TT.METAL]: { top: SP.tileMetal().toCanvas(), body: SP.tileMetal().toCanvas() },
    [TT.SNOW]: { top: SP.tileSnow().toCanvas(), body: SP.tileSnow().toCanvas() },
    [TT.ICE]: { top: SP.tileIce().toCanvas(), body: SP.tileIce().toCanvas() },
    [TT.FLESH]: { top: SP.tileAlien().toCanvas(), body: SP.tileAlien().toCanvas() },
    [TT.WATER]: { top: SP.tileWater().toCanvas(), body: SP.tileWater().toCanvas() },
    [TT.BRIDGE]: { top: SP.tileMetal().toCanvas(), body: SP.tileMetal().toCanvas() },
  }

  /* ---- 背景装饰 ---- */
  S.palm = SP.palmTree(0).toCanvas()
  S.palm2 = SP.palmTree(1).toCanvas()
  S.pine = SP.pineTree(0).toCanvas()

  /* ---- 标题大标志（程序化绘制的 "CONTRA" 字样在 renderUI 里用字体，这里画个头盔剪影） ---- */
  S.helmet = buildHelmet().toCanvas()

  return S
}

function weaponLetter(w) {
  return { [WEAPON.MACHINE]: 'M', [WEAPON.SPREAD]: 'S', [WEAPON.FIRE]: 'F', [WEAPON.LASER]: 'L', [WEAPON.RAPID]: 'R', [WEAPON.BARRIER]: 'B' }[w] || 'M'
}

/** 把画布所有不透明像素变白（中弹闪白） */
function whiten(srcCanvas) {
  const cv = document.createElement('canvas')
  cv.width = srcCanvas.width
  cv.height = srcCanvas.height
  const ctx = cv.getContext('2d')
  ctx.drawImage(srcCanvas, 0, 0)
  const img = ctx.getImageData(0, 0, cv.width, cv.height)
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] > 0) {
      img.data[i] = 252; img.data[i + 1] = 252; img.data[i + 2] = 252
    }
  }
  ctx.putImageData(img, 0, 0)
  return cv
}

/** 标题画面用的士兵头盔剪影（40x40） */
function buildHelmet() {
  const b = new SP.PixBuf(40, 40)
  const c = SP.C.j, d = SP.C.G, k = SP.C.k, y = SP.C.y
  // 头盔
  b.rect(6, 6, 28, 22, c)
  b.frame(6, 6, 28, 22, k)
  b.rect(8, 8, 24, 6, d)
  b.hline(8, 9, 24, c)
  // 护目镜
  b.rect(9, 16, 22, 8, k)
  b.rect(11, 18, 8, 4, SP.C.b)
  b.rect(21, 18, 8, 4, SP.C.b)
  b.rect(11, 18, 8, 1, SP.C.w)
  b.rect(21, 18, 8, 1, SP.C.w)
  // 头带
  b.hline(6, 14, 28, y)
  b.vline(4, 12, 6, y)
  b.vline(35, 12, 6, y)
  // 面罩下沿
  b.rect(8, 28, 24, 8, d)
  b.rect(12, 30, 16, 4, k)
  return b
}
