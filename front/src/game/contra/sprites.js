/**
 * 精灵缓存：把所有程序化 PixBuf 一次性转成离屏 canvas
 */

import * as SP from './sprite.js'
import { WEAPON } from './constants.js'
import { TT } from './levels.js'

const P2 = { uniform: SP.C.u, uniformDark: SP.C.B, uniformHi: SP.C.v, band: SP.C.r, skin: SP.C.s, hair: SP.C.h, gun: SP.C.g }

/**
 * 姿态表：key → { pose, aim }
 * aim: -2 正上 / -1 斜上 45° / 0 平射 / 1 斜下 45° / 2 正下
 */
const POSES = {
  stand: { pose: 'stand', aim: 0 },
  run0: { pose: 'run0', aim: 0 },
  run1: { pose: 'run1', aim: 0 },
  run2: { pose: 'run2', aim: 0 },
  run3: { pose: 'run3', aim: 0 },
  jump: { pose: 'jump', aim: 0 },
  fall: { pose: 'fall', aim: 0 },
  prone: { pose: 'prone', aim: 0 },
  swim: { pose: 'swim', aim: 0 },
  die: { pose: 'die', aim: 0 },
  standUp: { pose: 'stand', aim: -2 },
  runUp: { pose: 'run0', aim: -2 },
  jumpUp: { pose: 'jump', aim: -2 },
  fallUp: { pose: 'fall', aim: -2 },
  standUpDiag: { pose: 'stand', aim: -1 },
  runUpDiag: { pose: 'run0', aim: -1 },
  jumpUpDiag: { pose: 'jump', aim: -1 },
  fallUpDiag: { pose: 'fall', aim: -1 },
  standDownDiag: { pose: 'stand', aim: 1 },
  runDownDiag: { pose: 'run0', aim: 1 },
  jumpDownDiag: { pose: 'jump', aim: 1 },
  fallDownDiag: { pose: 'fall', aim: 1 },
  standDown: { pose: 'stand', aim: 2 },
  jumpDown: { pose: 'jump', aim: 2 },
  fallDown: { pose: 'fall', aim: 2 },
}

/** 按配色生成一整套姿态（含 flash 变体） */
function buildHumanSet(base, extra = {}) {
  const set = {}
  for (const k in POSES) {
    const { pose, aim } = POSES[k]
    set[k] = SP.humanoid({ ...base, ...extra, pose, aim }).toCanvas()
  }
  set.flashWhite = whiten(set.stand)
  return set
}

export function buildSprites() {
  const S = {}

  /* ---- 玩家（1P：蓝衣红头带） ---- */
  S.player = buildHumanSet(P2)
  S.playerShoot = buildHumanSet(P2, { flash: true })

  /* ---- 敌人：按兵种区分外观 ---- */
  S.enemySets = {
    // 步兵：绿军装 + 钢盔
    soldier: buildHumanSet({
      uniform: SP.C.N, uniformDark: SP.C.G, uniformHi: SP.C.l, band: SP.C.k,
      skin: SP.C.s, hair: SP.C.k, gun: SP.C.G, helmet: true,
    }),
    // 侦察兵：暗红紧身衣 + 黄头巾（跑动、扔雷）
    scout: buildHumanSet({
      uniform: SP.C.R, uniformDark: SP.C.k, uniformHi: SP.C.m, band: SP.C.y,
      skin: SP.C.s, hair: SP.C.h, gun: SP.C.g,
    }),
    // 跳跃兵：钢甲 + 喷射背包
    jumper: buildHumanSet({
      uniform: SP.C.j, uniformDark: SP.C.G, uniformHi: SP.C.w, band: SP.C.o,
      skin: SP.C.s, hair: SP.C.k, gun: SP.C.g, pack: 'jet',
    }),
    // 固定炮手：深蓝制服 + 钢盔 + 机枪
    shooter: buildHumanSet({
      uniform: SP.C.u, uniformDark: SP.C.B, uniformHi: SP.C.v, band: SP.C.g,
      skin: SP.C.s, hair: SP.C.k, gun: SP.C.G, helmet: true, gunType: 'mg',
    }),
  }
  // 兼容旧引用
  S.enemy = S.enemySets.soldier
  S.scout = S.enemySets.scout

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
  S.bigTree = [0, 1].map(i => SP.bigTree(i).toCanvas())

  /* ---- 地表 / 场景点缀（按主题程序化铺设） ---- */
  S.deco = {
    grass: [0, 1, 2].map(i => SP.grassTuft(i).toCanvas()),
    bush: [0, 1, 2].map(i => SP.bush(i).toCanvas()),
    rock: [0, 1, 2].map(i => SP.rockDeco(i).toCanvas()),
    snow: [0, 1, 2].map(i => SP.snowMound(i).toCanvas()),
    pod: [0, 1, 2].map(i => SP.alienPod(i).toCanvas()),
    spike: [0, 1, 2].map(i => SP.stalactite(i).toCanvas()),
  }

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
