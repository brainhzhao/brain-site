<template>
  <div class="contra-page" ref="pageEl">
    <!-- 游戏画布 -->
    <div class="stage" ref="stageEl">
      <canvas ref="canvasEl" class="game-canvas"></canvas>
    </div>

    <!-- 顶部悬浮工具条（鼠标靠近顶部或点击出现） -->
    <div class="tool-bar" :class="{ visible: toolVisible }">
      <router-link to="/" class="tool-btn" title="返回首页">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
        <span>首页</span>
      </router-link>
      <button class="tool-btn" @click="togglePause" :title="paused ? '继续' : '暂停'">
        <span>{{ paused ? '▶' : '❚❚' }}</span>
      </button>
      <button class="tool-btn" @click="toggleMute" :title="muted ? '取消静音' : '静音'">
        <span>{{ muted ? '🔇' : '🔊' }}</span>
      </button>
      <button class="tool-btn" @click="toggleCrt" :class="{ on: crtOn }" title="CRT 扫描线">
        <span>CRT</span>
      </button>
      <button class="tool-btn" @click="toggleHelp" :class="{ on: showHelp }" title="操作说明">
        <span>?</span>
      </button>
      <button class="tool-btn" @click="restart" title="重新开始">
        <span>↻</span>
      </button>
    </div>

    <!-- 顶部感应区 -->
    <div class="top-sensor" @mouseenter="toolVisible = true" @mouseleave="scheduleHideTool"></div>

    <!-- 操作说明面板 -->
    <transition name="fade">
      <div v-if="showHelp" class="help-panel" @click.self="showHelp = false">
        <div class="help-card">
          <h3>操作说明</h3>
          <div class="help-grid">
            <div class="help-row"><kbd>← →</kbd><span>移动</span></div>
            <div class="help-row"><kbd>↑</kbd><span>向上瞄准</span></div>
            <div class="help-row"><kbd>↓</kbd><span>卧倒 / 下瞄</span></div>
            <div class="help-row"><kbd>A / K / X</kbd><span>跳跃（水中上浮）</span></div>
            <div class="help-row"><kbd>B / J / Z / 空格</kbd><span>射击</span></div>
            <div class="help-row"><kbd>J+K 同按</kbd><span>斜向跳（45°）</span></div>
            <div class="help-row"><kbd>Enter</kbd><span>开始 / 暂停</span></div>
            <div class="help-row"><kbd>Esc</kbd><span>暂停</span></div>
            <div class="help-row"><kbd>↑↑↓↓←→←→ B A</kbd><span>30 条命秘技</span></div>
          </div>
          <div class="help-section">
            <h4>武器</h4>
            <p><b class="w-s">S</b> 散弹 · <b class="w-m">M</b> 连发 · <b class="w-f">F</b> 火球 · <b class="w-l">L</b> 激光 · <b class="w-r">R</b> 加速 · <b class="w-b">B</b> 护罩</p>
          </div>
          <div class="help-section">
            <h4>要点</h4>
            <ul>
              <li>卧倒时可躲避子弹，也能向下打水面目标</li>
              <li>跳跃键按得越久跳得越高</li>
              <li>基地关要打掉所有炮台与核心才会开门</li>
              <li>得分超过最高分会自动保存</li>
              <li>标题 / 游戏中输入 ↑↑↓↓←→←→BA 可得 30 条命</li>
            </ul>
          </div>
          <button class="help-close" @click="showHelp = false">知道了</button>
        </div>
      </div>
    </transition>

    <!-- 移动端虚拟手柄 -->
    <div v-if="isTouch" class="touch-pad">
      <div class="dpad">
        <button class="dbtn d-left" @touchstart.prevent="press('left', true)" @touchend.prevent="press('left', false)" @mousedown.prevent="press('left', true)" @mouseup.prevent="press('left', false)" @mouseleave="press('left', false)">◀</button>
        <button class="dbtn d-right" @touchstart.prevent="press('right', true)" @touchend.prevent="press('right', false)" @mousedown.prevent="press('right', true)" @mouseup.prevent="press('right', false)" @mouseleave="press('right', false)">▶</button>
        <button class="dbtn d-up" @touchstart.prevent="press('up', true)" @touchend.prevent="press('up', false)" @mousedown.prevent="press('up', true)" @mouseup.prevent="press('up', false)" @mouseleave="press('up', false)">▲</button>
        <button class="dbtn d-down" @touchstart.prevent="press('down', true)" @touchend.prevent="press('down', false)" @mousedown.prevent="press('down', true)" @mouseup.prevent="press('down', false)" @mouseleave="press('down', false)">▼</button>
      </div>
      <div class="action-pad">
        <button class="abtn a-fire" @touchstart.prevent="press('b', true)" @touchend.prevent="press('b', false)" @mousedown.prevent="press('b', true)" @mouseup.prevent="press('b', false)" @mouseleave="press('b', false)">B</button>
        <button class="abtn a-jump" @touchstart.prevent="press('a', true)" @touchend.prevent="press('a', false)" @mousedown.prevent="press('a', true)" @mouseup.prevent="press('a', false)" @mouseleave="press('a', false)">A</button>
      </div>
    </div>

    <!-- 移动端：底部开始按钮（首次需要用户手势激活音频） -->
    <div v-if="audioBlocked" class="start-veil" @click="unlockAudio">
      <div class="veil-inner">
        <p class="veil-title">CONTRA</p>
        <p class="veil-sub">点击开始</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { ContraGame, STATE } from '../game/contra/game.js'

const pageEl = ref(null)
const stageEl = ref(null)
const canvasEl = ref(null)

let game = null
let ro = null
let hideTimer = null

const paused = ref(false)
const muted = ref(false)
const crtOn = ref(true)
const showHelp = ref(false)
const toolVisible = ref(false)
const isTouch = ref(false)
const audioBlocked = ref(false)

// 是否由「帮助面板」触发的暂停（关闭面板时才知道要不要自动恢复）
let pausedByHelp = false

function detectTouch() {
  isTouch.value =
    ('ontouchstart' in window) ||
    (navigator.maxTouchPoints > 0) ||
    window.innerWidth < 820
}

function resize() {
  if (!game || !stageEl.value) return
  const r = stageEl.value.getBoundingClientRect()
  game.resize(r.width, r.height)
}

function scheduleHideTool() {
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => { toolVisible.value = false }, 900)
}

function togglePause() {
  game?.togglePause()
  paused.value = game?.state === STATE.PAUSED
}

function toggleMute() {
  game?.toggleMute()
  muted.value = game?.audio?.muted ?? false
}

function toggleCrt() {
  game?.toggleCrt()
  crtOn.value = game?.R?.crtOn ?? true
}

function toggleHelp() {
  showHelp.value = !showHelp.value
  if (showHelp.value) {
    // 打开说明：仅当正在游戏中才自动暂停，并记住是「帮助导致的暂停」
    if (game?.state === STATE.PLAYING) {
      game.togglePause()
      pausedByHelp = true
    }
  } else if (pausedByHelp) {
    // 关闭说明：只有当初是帮助暂停的才自动恢复，避免误恢复手动暂停
    if (game?.state === STATE.PAUSED) game.togglePause()
    pausedByHelp = false
  }
  paused.value = game?.state === STATE.PAUSED
}

function restart() {
  game?.startGame(0)
  paused.value = false
}

function press(action, down) {
  game?.press(action, down)
}

function unlockAudio() {
  game?.audio.init()
  audioBlocked.value = false
  if (game?.state === STATE.TITLE) game.startGame(0)
}

/* Esc 暂停 */
function onKeyDown(e) {
  if (e.code === 'Escape') {
    e.preventDefault()
    togglePause()
  }
  // 左右方括号切关（调试用）
  if (e.code === 'BracketRight' && game?.state === STATE.TITLE) {
    game.stageIndex = Math.min(7, game.stageIndex + 1)
  }
  if (e.code === 'BracketLeft' && game?.state === STATE.TITLE) {
    game.stageIndex = Math.max(0, game.stageIndex - 1)
  }
}

onMounted(async () => {
  detectTouch()
  await nextTick()
  if (!canvasEl.value) return

  game = new ContraGame(canvasEl.value)
  window.__contra = game   // 调试用

  // 同步 UI 状态
  const origSetState = game.setState.bind(game)
  game.setState = (s) => {
    origSetState(s)
    paused.value = s === STATE.PAUSED
  }

  game.start()
  resize()

  ro = new ResizeObserver(() => resize())
  ro.observe(stageEl.value)
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', onKeyDown)

  // 音频需要用户手势解锁
  if (game.audio.ctx && game.audio.ctx.state === 'suspended') audioBlocked.value = true
  else if (!game.audio.ctx) audioBlocked.value = true

  toolVisible.value = true
  scheduleHideTool()
})

onUnmounted(() => {
  clearTimeout(hideTimer)
  window.removeEventListener('resize', resize)
  window.removeEventListener('keydown', onKeyDown)
  ro?.disconnect()
  game?.dispose()
  game = null
  window.__contra = null
})
</script>

<style scoped>
.contra-page {
  position: fixed;
  inset: 0;
  background: #000;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
}

.stage {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.game-canvas {
  display: block;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  box-shadow: 0 0 60px rgba(102, 126, 234, 0.25), 0 0 0 1px rgba(148, 148, 184, 0.25);
  background: #000;
}

/* ---------- 工具条 ---------- */
.top-sensor {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 60px;
  z-index: 30;
}

.tool-bar {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%) translateY(-140%);
  display: flex;
  gap: 6px;
  padding: 6px 8px;
  background: rgba(10, 10, 26, 0.85);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(102, 126, 234, 0.25);
  border-radius: 999px;
  z-index: 40;
  transition: transform 0.35s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.3s ease;
  opacity: 0;
  pointer-events: none;
}

.tool-bar.visible {
  transform: translateX(-50%) translateY(0);
  opacity: 1;
  pointer-events: auto;
}

.tool-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border: none;
  border-radius: 999px;
  background: rgba(102, 126, 234, 0.12);
  color: #a0a0c0;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  text-decoration: none;
  font-family: inherit;
}

.tool-btn:hover {
  background: rgba(102, 126, 234, 0.28);
  color: #e8e8f0;
}

.tool-btn.on {
  background: rgba(102, 126, 234, 0.4);
  color: #fff;
}

/* ---------- 帮助面板 ---------- */
.help-panel {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 60;
  padding: 20px;
}

.help-card {
  width: min(460px, 92vw);
  max-height: 86vh;
  overflow-y: auto;
  background: linear-gradient(160deg, #161637 0%, #0d0d20 100%);
  border: 1px solid rgba(102, 126, 234, 0.3);
  border-radius: 18px;
  padding: 22px 24px;
  color: #e8e8f0;
  box-shadow: 0 20px 70px rgba(0, 0, 0, 0.7);
}

.help-card h3 {
  margin: 0 0 16px;
  font-size: 1.15rem;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.help-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 14px;
  margin-bottom: 16px;
}

.help-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  color: #a0a0c0;
}

kbd {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(102, 126, 234, 0.18);
  border: 1px solid rgba(102, 126, 234, 0.35);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.72rem;
  color: #cfd4ff;
  white-space: nowrap;
}

.help-section {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(102, 126, 234, 0.16);
}

.help-section h4 {
  margin: 0 0 8px;
  font-size: 0.85rem;
  color: #7c93ff;
}

.help-section p {
  margin: 0;
  font-size: 0.8rem;
  color: #a0a0c0;
  line-height: 1.9;
}

.help-section ul {
  margin: 0;
  padding-left: 18px;
  font-size: 0.8rem;
  color: #a0a0c0;
  line-height: 1.9;
}

.w-s { color: #f8d878; }
.w-m { color: #58d854; }
.w-f { color: #f07800; }
.w-l { color: #3cbcfc; }
.w-r { color: #f878f8; }
.w-b { color: #a8e0fc; }

.help-close {
  margin-top: 18px;
  width: 100%;
  padding: 10px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
}

.help-close:hover { filter: brightness(1.12); }

/* ---------- 移动端手柄 ---------- */
.touch-pad {
  position: absolute;
  inset: auto 0 0 0;
  height: 190px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px 26px;
  pointer-events: none;
  z-index: 50;
}

.dpad {
  position: relative;
  width: 150px;
  height: 150px;
  pointer-events: auto;
}

.dbtn {
  position: absolute;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  border: 1px solid rgba(148, 148, 184, 0.4);
  background: rgba(22, 22, 55, 0.6);
  color: #cfd4ff;
  font-size: 1rem;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.dbtn:active { background: rgba(102, 126, 234, 0.5); }

.d-left { left: 0; top: 49px; }
.d-right { right: 0; top: 49px; }
.d-up { left: 49px; top: 0; }
.d-down { left: 49px; bottom: 0; }

.action-pad {
  position: relative;
  width: 150px;
  height: 130px;
  pointer-events: auto;
}

.abtn {
  position: absolute;
  width: 66px;
  height: 66px;
  border-radius: 50%;
  border: 2px solid rgba(232, 56, 32, 0.5);
  background: rgba(232, 56, 32, 0.18);
  color: #ffb3a7;
  font-size: 1.15rem;
  font-weight: 800;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.abtn:active { background: rgba(232, 56, 32, 0.55); color: #fff; }
.a-fire { right: 0; bottom: 6px; }
.a-jump { left: 4px; top: 34px; }

/* ---------- 音频解锁遮罩 ---------- */
.start-veil {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 70;
  cursor: pointer;
}

.veil-inner { text-align: center; }

.veil-title {
  margin: 0;
  font-size: 2.4rem;
  font-weight: 900;
  letter-spacing: 6px;
  color: #e83820;
  text-shadow: 0 3px 0 #f8d878;
}

.veil-sub {
  margin: 12px 0 0;
  font-size: 0.9rem;
  color: #a0a0c0;
  animation: blink 1.2s ease-in-out infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 820px) {
  .tool-bar {
    top: 6px;
    gap: 4px;
    padding: 5px 6px;
  }
  .tool-btn { padding: 5px 10px; font-size: 0.72rem; }
  .game-canvas { box-shadow: none; }
}
</style>
