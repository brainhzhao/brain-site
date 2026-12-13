/**
 * 魂斗罗（NES 版）核心常量
 * 所有数值以「内部逻辑分辨率」为基准：256 x 240
 */
/** 内部逻辑分辨率：512×448（2 倍于 NES 的 256×224，画质更细腻） */
export const VIEW_W = 512
export const VIEW_H = 448
/** 状态栏高度（顶部 HUD 区域，与 NES 版一致） */
export const HUD_H = 24

/** 逻辑帧率（NES NTSC ≈ 60.0988Hz），这里取整 60 */
export const FPS = 60
export const FRAME_MS = 1000 / FPS

/** 重力与物理（像素 / 帧^2，内部用定点小数计算） */
export const GRAVITY = 0.25
export const MAX_FALL = 4.6

/** 玩家 */
export const PLAYER = {
  WALK_SPEED: 1.15,
  RUN_SPEED: 2.05,
  JUMP_VELOCITY: -5.2,
  /** 郊狼时间：离开地面后仍可起跳的宽限帧（手感优化） */
  COYOTE_FRAMES: 6,
  MAX_LIVES: 3,
  INVULN_FRAMES: 96,
  W: 12,
  H_STAND: 26,
  H_PRONE: 14,
  H_WATER: 20,
  /** 空中水平控制（NES 版空中可控） */
  AIR_ACCEL: 0.22,
}

/** 武器类型 */
export const WEAPON = {
  NORMAL: 'normal',   // 普通单发
  MACHINE: 'machine', // M 连发
  SPREAD: 'spread',   // S 五向散弹
  FIRE: 'fire',       // F 火球（旋转）
  LASER: 'laser',     // L 激光
  RAPID: 'rapid',     // R 射速提升
  BARRIER: 'barrier', // B 无敌护罩
}

/** 各武器冷却帧（命中间隔） */
export const WEAPON_COOLDOWN = {
  [WEAPON.NORMAL]: 8,
  [WEAPON.MACHINE]: 5,
  [WEAPON.SPREAD]: 10,
  [WEAPON.FIRE]: 12,
  [WEAPON.LASER]: 14,
  [WEAPON.RAPID]: 4,
  [WEAPON.BARRIER]: 10,
}

/** 子弹速度 */
export const BULLET_SPEED = 4.2
export const SPREAD_SPEED = 3.6
export const FIRE_SPEED = 2.6
export const LASER_SPEED = 6.0

/** 关卡模式 */
export const STAGE_MODE = {
  SIDE: 'side',    // 横向卷轴（第 1、3、5 关）
  BASE: 'base',    // 3D 伪纵深基地（第 2、4、6、7、8 关）
}

/** 敌人类型 */
export const ENEMY = {
  SOLDIER: 'soldier',     // 步兵（会开枪 / 会跑）
  SCOUT: 'scout',         // 侦察兵（跑动扔手雷）
  JUMPER: 'jumper',       // 跳跃兵
  SHOOTER: 'shooter',     // 固定炮台（蹲/站）
  TURRET: 'turret',       // 墙壁炮台（基地关）
  BOSS: 'boss',           // Boss
}

/** NES 调色板（近似） */
export const NES_PALETTE = {
  black: '#000000',
  white: '#fcfcfc',
  gray: '#7c7c7c',
  dkgray: '#3c3c54',
  red: '#e83820',
  dkred: '#a81000',
  orange: '#f07800',
  yellow: '#f8d878',
  green: '#00a800',
  dkgreen: '#005800',
  ltgreen: '#58d854',
  blue: '#3cbcfc',
  dkblue: '#0058f8',
  navy: '#0000a8',
  purple: '#6844fc',
  pink: '#f878f8',
  skin: '#f8b800',
  brown: '#503000',
  lgblue: '#a8e0fc',
  steel: '#9494b8',
}
