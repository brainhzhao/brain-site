<template>
  <div class="timeline-page" ref="pageRef" @mousemove="resetUITimer">
    <!-- 星空背景Canvas -->
    <canvas ref="starCanvas" class="star-canvas"></canvas>

    <!-- 加载中 -->
    <div class="loading-overlay" v-if="!dataLoaded">
      <div class="loading-spinner"></div>
      <p class="loading-text">正在加载时间线数据...</p>
    </div>

    <!-- 顶部标题 -->
    <transition name="fade-down">
      <div class="page-header" v-show="uiVisible && dataLoaded">
        <h1 class="title">
          <span class="title-zh">{{ bookTitle }}</span>
          <span class="title-sub">完整时间线</span>
        </h1>
        <p class="subtitle">{{ bookAuthor }}</p>
      </div>
    </transition>

    <!-- 纪元选择器 -->
    <transition name="fade-down2">
      <div class="era-selector" v-show="uiVisible && dataLoaded">
        <button
          v-for="era in eras"
          :key="era.id"
          :class="['era-btn', { active: activeEra === era.id }]"
          @click="scrollToEra(era.id)"
          :style="{ '--era-color': era.color }"
        >
          <span class="era-label">{{ era.label }}</span>
        </button>
      </div>
    </transition>

    <!-- 主时间线 -->
    <div class="timeline-container" ref="timelineContainer">
      <div class="timeline-track">
        <div
          v-for="era in eras"
          :key="era.id"
          class="era-section"
          :ref="el => eraRefs[era.id] = el"
        >
          <div class="era-header" :style="{ '--era-color': era.color }">
            <div class="era-line"></div>
            <h2 class="era-title">{{ era.label }}</h2>
            <p class="era-desc" v-if="era.desc">{{ era.desc }}</p>
          </div>

          <div
            v-for="(event, idx) in getEraEvents(era.id)"
            :key="event.id"
            :class="['event-node', { expanded: expandedEvent === event.id, left: idx % 2 === 0, right: idx % 2 === 1 }]"
            @click="toggleEvent(event.id)"
          >
            <div class="node-dot" :style="{ background: era.color, boxShadow: `0 0 12px ${era.color}60` }">
              <span class="dot-icon" v-if="event.icon">{{ event.icon }}</span>
            </div>

            <div class="event-card" :style="{ '--card-color': era.color }">
              <div class="event-time">{{ event.time }}</div>
              <h3 class="event-title">{{ event.title }}</h3>
              <transition name="expand">
                <div class="event-detail" v-if="expandedEvent === event.id">
                  <p>{{ event.detail }}</p>
                  <div class="event-characters" v-if="event.characters && event.characters.length">
                    <span class="char-label">相关人物：</span>
                    <span class="char-tag" v-for="c in event.characters" :key="c">{{ c }}</span>
                  </div>
                </div>
              </transition>
            </div>
          </div>
        </div>

        <div class="timeline-end">
          <div class="end-dot"></div>
          <p class="end-text">{{ endText }}</p>
          <p class="end-sub" v-if="endSub">{{ endSub }}</p>
        </div>
      </div>
    </div>

    <!-- 导航按钮 -->
    <transition name="fade-up">
      <div class="nav-buttons" v-show="uiVisible && dataLoaded">
        <router-link :to="graphRoute" class="nav-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          人物关系图
        </router-link>
        <router-link to="/bookshelf" class="nav-btn home-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          书架
        </router-link>
      </div>
    </transition>

    <!-- 右侧滚动进度 -->
    <div class="scroll-progress" v-show="uiVisible">
      <div class="progress-bar" :style="{ height: scrollProgress + '%' }"></div>
    </div>

    <!-- 回到顶部 -->
    <transition name="fade-up">
      <button class="to-top-btn" v-show="showTopBtn && uiVisible" @click="scrollToTop">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
      </button>
    </transition>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { bookApi } from '../api'

const route = useRoute()
const bookId = parseInt(route.params.bookId) || 2

// ==================== 书籍信息 ====================
const bookTitle = ref('')
const bookAuthor = ref('')
const graphRoute = computed(() => `/book/${bookId}`)
const endText = ref('故事终章')
const endSub = ref('')

// ==================== 纪元定义（从API加载） ====================
const eras = ref([])
const allEvents = ref([])
const dataLoaded = ref(false)

async function loadTimelineData() {
  try {
    const [bookList, data] = await Promise.all([
      bookApi.getList(),
      bookApi.getTimeline(bookId)
    ])
    const bookInfo = (bookList || []).find(b => b.id === bookId)
    if (bookInfo) {
      bookTitle.value = bookInfo.title
      bookAuthor.value = bookInfo.author
    }
    eras.value = (data.eras || []).map(e => ({
      id: e.code,
      label: e.label,
      color: e.color,
      desc: e.description,
    }))
    allEvents.value = (data.events || []).map(ev => ({
      id: ev.eventId,
      era: ev.era,
      time: ev.time,
      title: ev.title,
      detail: ev.detail,
      icon: ev.icon,
      book: ev.bookNumber,
      characters: ev.characters ? JSON.parse(ev.characters) : [],
    }))
    dataLoaded.value = true
  } catch (e) {
    console.error('加载时间线数据失败:', e)
    bookTitle.value = '加载失败'
    dataLoaded.value = true
  }
}

// ==================== 状态 ====================
const activeEra = ref('')
const expandedEvent = ref(null)
const uiVisible = ref(true)
const scrollProgress = ref(0)
const showTopBtn = ref(false)
const starCanvas = ref(null)
const timelineContainer = ref(null)
const pageRef = ref(null)
const eraRefs = reactive({})
let uiTimer = null
let starAnimFrame = null

// ==================== 辅助函数 ====================
function getEraEvents(eraId) {
  return allEvents.value.filter(e => e.era === eraId)
}

// ==================== 交互 ====================
function toggleEvent(eventId) {
  expandedEvent.value = expandedEvent.value === eventId ? null : eventId
}

function scrollToEra(eraId) {
  const el = eraRefs[eraId]
  if (el && timelineContainer.value) {
    timelineContainer.value.scrollTo({
      top: el.offsetTop - 120,
      behavior: 'smooth'
    })
  }
}

function scrollToTop() {
  if (timelineContainer.value) {
    timelineContainer.value.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function onScroll() {
  if (!timelineContainer.value) return
  const { scrollTop, scrollHeight, clientHeight } = timelineContainer.value
  scrollProgress.value = (scrollTop / (scrollHeight - clientHeight)) * 100
  showTopBtn.value = scrollTop > 500

  for (let i = eras.value.length - 1; i >= 0; i--) {
    const eraEl = eraRefs[eras.value[i].id]
    if (eraEl && eraEl.offsetTop <= scrollTop + 200) {
      activeEra.value = eras.value[i].id
      break
    }
  }
}

function resetUITimer() {
  uiVisible.value = true
  clearTimeout(uiTimer)
  uiTimer = setTimeout(() => { uiVisible.value = false }, 8000)
}

// ==================== 星空背景 ====================
function initStarCanvas() {
  const canvas = starCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  let w = canvas.width = window.innerWidth
  let h = canvas.height = window.innerHeight

  const stars = []
  for (let i = 0; i < 250; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.2 + 0.2,
      alpha: Math.random() * 0.6 + 0.15,
      twinkleSpeed: Math.random() * 0.02 + 0.005,
      offset: Math.random() * Math.PI * 2,
    })
  }

  function draw() {
    ctx.clearRect(0, 0, w, h)
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#05050f')
    grad.addColorStop(0.5, '#0a0a1e')
    grad.addColorStop(1, '#05050f')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    const time = Date.now() * 0.001
    stars.forEach(s => {
      const alpha = s.alpha + Math.sin(time * s.twinkleSpeed * 10 + s.offset) * 0.15
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(180, 200, 255, ${Math.max(0.05, alpha)})`
      ctx.fill()
    })

    starAnimFrame = requestAnimationFrame(draw)
  }
  draw()

  const onResize = () => {
    w = canvas.width = window.innerWidth
    h = canvas.height = window.innerHeight
    stars.forEach(s => {
      s.x = Math.random() * w
      s.y = Math.random() * h
    })
  }
  window.addEventListener('resize', onResize)
}

// ==================== 生命周期 ====================
onMounted(async () => {
  await loadTimelineData()
  if (eras.value.length > 0) {
    activeEra.value = eras.value[0].id
  }
  nextTick(() => {
    initStarCanvas()
    if (timelineContainer.value) {
      timelineContainer.value.addEventListener('scroll', onScroll)
    }
    resetUITimer()
  })
})

onUnmounted(() => {
  clearTimeout(uiTimer)
  cancelAnimationFrame(starAnimFrame)
  if (timelineContainer.value) {
    timelineContainer.value.removeEventListener('scroll', onScroll)
  }
})
</script>

<style scoped>
.timeline-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #05050f;
  user-select: none;
}

.star-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

/* 加载状态 */
.loading-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 500;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #05050f;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(100, 110, 200, 0.2);
  border-top-color: rgba(130, 140, 255, 0.8);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-text {
  margin-top: 16px;
  color: rgba(180, 190, 230, 0.6);
  font-size: 0.9rem;
}

/* 标题 */
.page-header {
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  text-align: center;
  pointer-events: none;
}

.title {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.title-zh {
  font-size: 1.8rem;
  font-weight: 900;
  letter-spacing: 0.5em;
  background: linear-gradient(135deg, #e0e0ff 0%, #8888cc 50%, #e0e0ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 20px rgba(130,130,230,0.3));
}

.title-sub {
  font-size: 0.85rem;
  color: rgba(180, 190, 230, 0.7);
  font-weight: 400;
  letter-spacing: 0.3em;
}

.subtitle {
  font-size: 0.7rem;
  color: rgba(150, 160, 200, 0.5);
  margin-top: 2px;
  letter-spacing: 0.2em;
}

/* 纪元选择器 */
.era-selector {
  position: fixed;
  top: 90px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 90vw;
}

.era-btn {
  padding: 5px 14px;
  border: 1px solid rgba(120, 130, 200, 0.2);
  border-radius: 20px;
  background: rgba(15, 15, 40, 0.7);
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: all 0.3s ease;
  color: rgba(180, 190, 230, 0.6);
}

.era-btn:hover {
  border-color: var(--era-color, rgba(120, 130, 200, 0.5));
  color: rgba(220, 220, 255, 0.9);
  background: rgba(30, 30, 70, 0.8);
}

.era-btn.active {
  border-color: var(--era-color, rgba(130, 140, 255, 0.8));
  color: #fff;
  background: rgba(50, 50, 120, 0.6);
  box-shadow: 0 0 15px color-mix(in srgb, var(--era-color, #8888ff) 30%, transparent);
}

.era-label { font-size: 0.72rem; font-weight: 500; }

/* 主时间线容器 */
.timeline-container {
  position: relative;
  z-index: 10;
  height: 100vh;
  overflow-y: auto;
  padding-top: 160px;
  scroll-behavior: smooth;
}

.timeline-track {
  max-width: 700px;
  margin: 0 auto;
  padding: 0 24px 120px;
  position: relative;
}

.timeline-track::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 2px;
  background: linear-gradient(180deg, transparent, rgba(100, 110, 200, 0.2) 5%, rgba(100, 110, 200, 0.15) 95%, transparent);
  transform: translateX(-50%);
}

/* 纪元标题 */
.era-header {
  text-align: center;
  margin: 60px 0 40px;
  position: relative;
}

.era-header:first-child { margin-top: 0; }

.era-line {
  width: 60px;
  height: 3px;
  background: var(--era-color, #888);
  margin: 0 auto 12px;
  border-radius: 2px;
  box-shadow: 0 0 10px color-mix(in srgb, var(--era-color, #888) 40%, transparent);
}

.era-title {
  font-size: 1.5rem;
  font-weight: 800;
  color: #fff;
  margin: 0;
  letter-spacing: 0.2em;
  text-shadow: 0 0 20px color-mix(in srgb, var(--era-color, #888) 30%, transparent);
}

.era-desc {
  font-size: 0.75rem;
  color: rgba(180, 190, 230, 0.5);
  margin: 6px 0 0;
}

/* 事件节点 */
.event-node {
  position: relative;
  display: flex;
  align-items: flex-start;
  margin-bottom: 30px;
  cursor: pointer;
}

.event-node.left {
  flex-direction: row;
  padding-right: 52%;
}

.event-node.right {
  flex-direction: row-reverse;
  padding-left: 52%;
}

.node-dot {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 5;
  transition: all 0.3s;
}

.event-node:hover .node-dot {
  transform: translateX(-50%) scale(1.2);
}

.dot-icon { font-size: 16px; }

/* 事件卡片 */
.event-card {
  flex: 1;
  background: rgba(15, 15, 40, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(100, 110, 200, 0.12);
  border-radius: 14px;
  padding: 16px 18px;
  transition: all 0.3s ease;
}

.event-node:hover .event-card {
  border-color: color-mix(in srgb, var(--card-color, #888) 40%, transparent);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.event-node.expanded .event-card {
  border-color: color-mix(in srgb, var(--card-color, #888) 60%, transparent);
  background: rgba(20, 20, 50, 0.8);
}

.event-time {
  font-size: 0.68rem;
  color: rgba(180, 190, 230, 0.5);
  margin-bottom: 4px;
}

.event-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: rgba(240, 240, 255, 0.95);
  margin: 0;
  line-height: 1.4;
}

.event-detail {
  margin-top: 10px;
  overflow: hidden;
}

.event-detail p {
  font-size: 0.82rem;
  color: rgba(200, 210, 240, 0.75);
  line-height: 1.7;
  margin: 0;
}

.event-characters {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.char-label {
  font-size: 0.7rem;
  color: rgba(180, 190, 230, 0.5);
}

.char-tag {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.68rem;
  background: rgba(100, 110, 200, 0.15);
  color: rgba(180, 200, 255, 0.8);
  border: 1px solid rgba(100, 110, 200, 0.2);
}

/* 结尾 */
.timeline-end {
  text-align: center;
  padding: 60px 0;
}

.end-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: rgba(180, 190, 230, 0.3);
  margin: 0 auto 16px;
  box-shadow: 0 0 20px rgba(130, 130, 230, 0.2);
}

.end-text {
  font-size: 1rem;
  color: rgba(200, 210, 240, 0.6);
  font-weight: 600;
  letter-spacing: 0.2em;
  margin: 0;
}

.end-sub {
  font-size: 0.75rem;
  color: rgba(180, 190, 230, 0.35);
  margin-top: 8px;
  font-style: italic;
}

/* 导航按钮 */
.nav-buttons {
  position: fixed;
  bottom: 20px;
  left: 20px;
  z-index: 100;
  display: flex;
  gap: 8px;
}

.nav-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 10px;
  background: rgba(10, 10, 30, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(100, 110, 180, 0.15);
  color: rgba(200, 210, 240, 0.8);
  font-size: 0.82rem;
  text-decoration: none;
  transition: all 0.3s;
  cursor: pointer;
}

.nav-btn:hover {
  background: rgba(30, 30, 70, 0.8);
  border-color: rgba(100, 110, 200, 0.4);
  color: #fff;
}

/* 滚动进度 */
.scroll-progress {
  position: fixed;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 200px;
  background: rgba(100, 110, 200, 0.1);
  border-radius: 2px;
  z-index: 100;
}

.progress-bar {
  width: 100%;
  background: linear-gradient(180deg, #8888cc, #4fc3f7);
  border-radius: 2px;
  transition: height 0.2s;
}

/* 回到顶部 */
.to-top-btn {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 100;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 1px solid rgba(100, 110, 200, 0.2);
  background: rgba(10, 10, 30, 0.7);
  backdrop-filter: blur(10px);
  color: rgba(200, 210, 240, 0.8);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.to-top-btn:hover {
  background: rgba(30, 30, 70, 0.8);
  border-color: rgba(100, 110, 200, 0.5);
  color: #fff;
}

/* 过渡动画 */
.fade-down-enter-active, .fade-down-leave-active {
  transition: all 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}
.fade-down-enter-from, .fade-down-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

.fade-down2-enter-active, .fade-down2-leave-active {
  transition: all 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}
.fade-down2-enter-from, .fade-down2-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-15px);
}

.fade-up-enter-active, .fade-up-leave-active {
  transition: all 0.4s ease;
}
.fade-up-enter-from, .fade-up-leave-to {
  opacity: 0;
  transform: translateY(15px);
}

.expand-enter-active {
  transition: all 0.4s cubic-bezier(0.23, 1, 0.32, 1);
}
.expand-leave-active {
  transition: all 0.3s ease;
}
.expand-enter-from, .expand-leave-to {
  opacity: 0;
  max-height: 0;
}

/* 滚动条 */
.timeline-container::-webkit-scrollbar { width: 4px; }
.timeline-container::-webkit-scrollbar-track { background: transparent; }
.timeline-container::-webkit-scrollbar-thumb { background: rgba(100, 110, 200, 0.2); border-radius: 2px; }

/* 移动端 */
@media (max-width: 768px) {
  .timeline-track { max-width: 100%; }
  .event-node.left { padding-right: 55%; }
  .event-node.right { padding-left: 55%; }
  .era-selector { gap: 4px; }
  .era-btn { padding: 4px 10px; }
  .era-label { font-size: 0.65rem; }
}
</style>
