<template>
  <div class="scene" :style="sceneStyle">
    <div class="sky"></div>
    <div class="moon"></div>
    <div class="moon-glow"></div>

    <div class="falling-layer">
      <div
        v-for="item in fallingPetals"
        :key="`fall-${item.id}`"
        class="petal-wrap falling-anim"
        :style="{
          left: item.x + '%',
          animationDelay: item.delay + 's',
          animationDuration: item.dur + 's',
          '--drift': item.drift + 'px'
        }"
      >
        <div
          class="petal"
          :style="{
            width: item.w + 'px',
            height: item.h + 'px',
            background: item.bg,
            borderRadius: item.br,
            transform: `rotate(${item.rot}deg)`,
            opacity: item.opa
          }"
        ></div>
      </div>
    </div>

    <div v-if="showGround" class="ground-layer">
      <div
        v-for="item in groundPetals"
        :key="`ground-${item.id}`"
        class="ground-petal ground-in"
        :style="{
          left: item.x + '%',
          bottom: item.bottom + 'px',
          animationDelay: item.delay + 's'
        }"
      >
        <div
          class="petal"
          :style="{
            width: item.w + 'px',
            height: item.h + 'px',
            background: item.bg,
            borderRadius: item.br,
            transform: `rotate(${item.rot}deg)`,
            opacity: item.opa
          }"
        ></div>
      </div>
    </div>
    <div v-if="showGround" class="ground-haze"></div>

    <div v-if="showFinal" class="final-layer">
      <div class="title-wrap">
        <div class="fade-up" style="animation-delay: 0.18s"><span class="title-rose">🌹</span></div>
        <div class="fade-up" style="animation-delay: 0.62s"><span class="title-main">{{ titleText }}</span></div>
        <div class="fade-up" style="animation-delay: 1.08s"><span class="title-sub">{{ subText }}</span></div>
        <div class="fade-up" style="animation-delay: 1.48s"><span class="title-sub2">{{ subText2 }}</span></div>
      </div>

      <div class="ambient-layer">
        <div
          v-for="item in ambientPetals"
          :key="`ambient-${item.id}`"
          class="petal-wrap ambient-anim"
          :style="{
            left: item.x + '%',
            animationDelay: item.delay + 's',
            animationDuration: item.dur + 's',
            '--drift': item.drift + 'px'
          }"
        >
          <div
            class="petal"
            :style="{
              width: item.w + 'px',
              height: item.h + 'px',
              background: item.bg,
              borderRadius: item.br,
              transform: `rotate(${item.rot}deg)`,
              opacity: item.opa
            }"
          ></div>
        </div>
      </div>

      <div class="dot-layer">
        <div
          v-for="item in glowDots"
          :key="`dot-${item.id}`"
          class="dot dot-fade"
          :style="{
            left: item.left + '%',
            top: item.top + '%',
            width: item.size + 'px',
            height: item.size + 'px',
            animationDelay: item.delay + 's',
            animationDuration: item.dur + 's',
            opacity: item.opa
          }"
        ></div>
      </div>
    </div>

    <div class="bottom-bar" :class="{ 'bar-show': showReplay }">
      <div class="bar-actions">
        <button class="action-btn replay-btn" type="button" @click="onReplay">再看一次</button>
        <button class="action-btn galaxy-btn" type="button" @click="goSolarSystem">3D太阳系</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const PETAL_COLORS = [
  ['#b0134a', '#f06292', '136deg'],
  ['#c2185b', '#f48fb1', '142deg'],
  ['#8e0e46', '#ec407a', '128deg'],
  ['#d81b60', '#f8bbd0', '144deg']
]

const PETAL_SHAPES = [
  { br: '82% 0 56% 0', rotate: 0 },
  { br: '0 82% 0 56%', rotate: 0 },
  { br: '76% 0 62% 0', rotate: 12 },
  { br: '0 76% 0 62%', rotate: -10 }
]

const fallingPetals = ref([])
const groundPetals = ref([])
const ambientPetals = ref([])
const glowDots = ref([])
const showGround = ref(false)
const showFinal = ref(false)
const showReplay = ref(false)

const titleText = ref('For You')
const subText = ref('今晚的风，也偏爱玫瑰')
const subText2 = ref('愿你被温柔包围')

const router = useRouter()
const timers = []
const unitPx = ref(0.5)
let resizeTimer = null

const sceneStyle = computed(() => ({
  '--u': `${unitPx.value}px`
}))

function updateUnit() {
  const layoutWidth = Math.min(window.innerWidth, 520)
  unitPx.value = layoutWidth / 750
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function rand(a, b) {
  return a + Math.random() * (b - a)
}

function rpx(value) {
  return unitPx.value * value
}

function clearTimers() {
  timers.forEach((t) => clearTimeout(t))
  timers.length = 0
}

function makePetal(id, min, max) {
  const color = pick(PETAL_COLORS)
  const shape = pick(PETAL_SHAPES)
  const w = Math.round(rpx(rand(min, max)))
  return {
    id,
    w,
    h: Math.round(w * rand(1.2, 1.45)),
    br: shape.br,
    rot: Math.round(rand(0, 360)) + shape.rotate,
    bg: `linear-gradient(${color[2]}, ${color[0]} 28%, ${color[1]} 100%)`
  }
}

function generateFallingPetals() {
  const list = []
  for (let i = 0; i < 30; i++) {
    const p = makePetal(i, 20, 38)
    list.push({
      ...p,
      x: rand(-5, 104),
      delay: Number(rand(0, 2.8).toFixed(2)),
      dur: Number(rand(5.4, 8.2).toFixed(2)),
      drift: Math.round(rpx(rand(-44, 44))),
      opa: Number(rand(0.52, 0.92).toFixed(2))
    })
  }
  fallingPetals.value = list
}

function generateGroundPetals() {
  const list = []
  for (let i = 0; i < 14; i++) {
    const p = makePetal(i, 16, 30)
    list.push({
      ...p,
      x: rand(2, 98),
      bottom: Math.round(rpx(rand(4, 86))),
      delay: Number(rand(0, 1.2).toFixed(2)),
      opa: Number(rand(0.34, 0.68).toFixed(2))
    })
  }
  groundPetals.value = list
}

function generateAmbientPetals() {
  const list = []
  for (let i = 0; i < 7; i++) {
    const p = makePetal(i, 14, 24)
    list.push({
      ...p,
      x: rand(0, 100),
      delay: Number(rand(0, 4).toFixed(2)),
      dur: Number(rand(8.5, 12.5).toFixed(2)),
      drift: Math.round(rpx(rand(-30, 30))),
      opa: Number(rand(0.16, 0.32).toFixed(2))
    })
  }
  ambientPetals.value = list
}

function generateGlowDots() {
  const list = []
  for (let i = 0; i < 8; i++) {
    list.push({
      id: i,
      left: rand(6, 94),
      top: rand(12, 82),
      size: Math.round(rpx(rand(16, 42))),
      delay: Number(rand(0, 3).toFixed(2)),
      dur: Number(rand(2.8, 5.2).toFixed(2)),
      opa: Number(rand(0.05, 0.14).toFixed(2))
    })
  }
  glowDots.value = list
}

function startScene() {
  clearTimers()
  generateFallingPetals()

  timers.push(
    setTimeout(() => {
      generateGroundPetals()
      showGround.value = true
    }, 2600)
  )

  timers.push(
    setTimeout(() => {
      generateAmbientPetals()
      generateGlowDots()
      showFinal.value = true
    }, 5200)
  )

  timers.push(
    setTimeout(() => {
      showReplay.value = true
    }, 7800)
  )
}

function onReplay() {
  fallingPetals.value = []
  groundPetals.value = []
  ambientPetals.value = []
  glowDots.value = []
  showGround.value = false
  showFinal.value = false
  showReplay.value = false

  timers.push(
    setTimeout(() => {
      startScene()
    }, 120)
  )
}

function goSolarSystem() {
  router.push('/solar-system')
}

function handleResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    updateUnit()
    onReplay()
  }, 120)
}

onMounted(() => {
  updateUnit()
  startScene()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  clearTimers()
  if (resizeTimer) clearTimeout(resizeTimer)
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.scene {
  width: 100%;
  height: 100vh;
  position: relative;
  overflow: hidden;
  background: linear-gradient(180deg, #15071f 0%, #260d33 46%, #381247 100%);
}

.sky {
  position: absolute;
  inset: 0;
  background: radial-gradient(110% 90% at 50% -8%, rgba(255, 182, 214, 0.2), transparent 55%);
  pointer-events: none;
}

.moon {
  position: absolute;
  top: calc(120 * var(--u));
  right: calc(86 * var(--u));
  width: calc(88 * var(--u));
  height: calc(88 * var(--u));
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fff8fe 0%, #ffdced 68%, #ffc3de 100%);
  box-shadow: 0 0 calc(22 * var(--u)) rgba(255, 188, 223, 0.48);
  z-index: 2;
}

.moon-glow {
  position: absolute;
  top: calc(62 * var(--u));
  right: calc(30 * var(--u));
  width: calc(210 * var(--u));
  height: calc(210 * var(--u));
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 185, 219, 0.18) 0%, rgba(255, 185, 219, 0.06) 45%, transparent 72%);
  z-index: 1;
}

.falling-layer,
.ambient-layer,
.dot-layer,
.final-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.falling-layer {
  z-index: 6;
}

.petal-wrap {
  position: absolute;
  top: calc(-70 * var(--u));
  will-change: transform;
  transform: translateZ(0);
}

.petal {
  position: relative;
  box-shadow: inset -2px -3px 6px rgba(90, 8, 40, 0.18);
}

.petal::after {
  content: '';
  position: absolute;
  top: 22%;
  left: 46%;
  width: 1px;
  height: 52%;
  background: linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.18), transparent);
}

.falling-anim {
  animation-name: petalFall;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

@keyframes petalFall {
  0% {
    transform: translate3d(0, 0, 0);
    opacity: 0;
  }
  8% {
    opacity: 1;
  }
  45% {
    transform: translate3d(calc(var(--drift) * 0.65), 52vh, 0);
  }
  100% {
    transform: translate3d(var(--drift), 108vh, 0);
    opacity: 0;
  }
}

.ground-layer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(170 * var(--u));
  pointer-events: none;
  z-index: 7;
}

.ground-petal {
  position: absolute;
}

.ground-in {
  opacity: 0;
  animation: groundIn 0.7s ease-out forwards;
}

@keyframes groundIn {
  0% {
    opacity: 0;
    transform: translateY(calc(-20 * var(--u))) scale(0.9);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.ground-haze {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(120 * var(--u));
  background: linear-gradient(0deg, rgba(213, 57, 121, 0.18), transparent 90%);
  z-index: 5;
}

.final-layer {
  z-index: 10;
}

.title-wrap {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding-bottom: calc(96 * var(--u));
  box-sizing: border-box;
}

.fade-up {
  opacity: 0;
  transform: translateY(calc(26 * var(--u)));
  animation: fadeUp 0.9s ease forwards;
}

@keyframes fadeUp {
  0% {
    opacity: 0;
    transform: translateY(calc(26 * var(--u)));
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.title-rose {
  font-size: calc(74 * var(--u));
}

.title-main {
  margin-top: calc(10 * var(--u));
  font-size: calc(56 * var(--u));
  font-weight: 700;
  letter-spacing: calc(6 * var(--u));
  color: #ffcce0;
  text-shadow: 0 0 calc(18 * var(--u)) rgba(255, 124, 170, 0.45);
}

.title-sub {
  margin-top: calc(20 * var(--u));
  font-size: calc(30 * var(--u));
  color: rgba(255, 212, 228, 0.92);
  letter-spacing: calc(2 * var(--u));
}

.title-sub2 {
  margin-top: calc(12 * var(--u));
  font-size: calc(24 * var(--u));
  color: rgba(255, 201, 220, 0.76);
  letter-spacing: calc(2 * var(--u));
}

.ambient-layer {
  z-index: 9;
}

.ambient-anim {
  animation-name: ambientFall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

@keyframes ambientFall {
  0% {
    transform: translate3d(0, -8vh, 0);
    opacity: 0;
  }
  12% {
    opacity: 1;
  }
  100% {
    transform: translate3d(var(--drift), 108vh, 0);
    opacity: 0;
  }
}

.dot-layer {
  z-index: 8;
}

.dot {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 214, 233, 0.95), rgba(255, 178, 211, 0.3) 55%, transparent 100%);
}

.dot-fade {
  animation-name: dotFade;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

@keyframes dotFade {
  0%,
  100% {
    transform: scale(0.72);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
    opacity: 1;
  }
}

.bottom-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(80 * var(--u));
  display: flex;
  justify-content: center;
  opacity: 0;
  transform: translateY(calc(18 * var(--u)));
  pointer-events: none;
  z-index: 20;
}

.bar-actions {
  display: flex;
  align-items: center;
  gap: calc(16 * var(--u));
}

.bar-show {
  animation: barIn 0.45s ease forwards;
  pointer-events: auto;
}

@keyframes barIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.action-btn {
  padding: calc(16 * var(--u)) calc(36 * var(--u));
  border-radius: calc(40 * var(--u));
  font-size: calc(26 * var(--u));
  border: 1px solid transparent;
  user-select: none;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}

.action-btn:hover {
  transform: translateY(calc(-2 * var(--u)));
}

.replay-btn {
  color: rgba(255, 224, 236, 0.96);
  background: rgba(196, 52, 120, 0.26);
  border-color: rgba(255, 178, 211, 0.4);
}

.replay-btn:hover {
  box-shadow: 0 8px 24px rgba(196, 52, 120, 0.28);
}

.galaxy-btn {
  color: rgba(214, 232, 255, 0.96);
  background: rgba(66, 114, 255, 0.24);
  border-color: rgba(120, 168, 255, 0.45);
}

.galaxy-btn:hover {
  box-shadow: 0 8px 24px rgba(66, 114, 255, 0.26);
}

@media (prefers-reduced-motion: reduce) {
  .falling-anim,
  .ambient-anim,
  .dot-fade,
  .ground-in,
  .fade-up,
  .bar-show {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
</style>
