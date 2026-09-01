<template>
  <div class="timeline-page" ref="pageRef" @mousemove="resetUITimer">
    <!-- 星空背景Canvas -->
    <canvas ref="starCanvas" class="star-canvas"></canvas>

    <!-- 顶部标题 -->
    <transition name="fade-down">
      <div class="page-header" v-show="uiVisible">
        <h1 class="title">
          <span class="title-zh">三 体 宇 宙</span>
          <span class="title-sub">完整时间线</span>
        </h1>
        <p class="subtitle">从危机纪元到宇宙归零 · 刘慈欣《三体》三部曲</p>
      </div>
    </transition>

    <!-- 纪元选择器 -->
    <transition name="fade-down2">
      <div class="era-selector" v-show="uiVisible">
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
        <!-- 纪元分组 -->
        <div
          v-for="era in eras"
          :key="era.id"
          class="era-section"
          :ref="el => eraRefs[era.id] = el"
        >
          <!-- 纪元标题 -->
          <div class="era-header" :style="{ '--era-color': era.color }">
            <div class="era-line"></div>
            <h2 class="era-title">{{ era.label }}</h2>
            <p class="era-desc" v-if="era.desc">{{ era.desc }}</p>
          </div>

          <!-- 事件节点 -->
          <div
            v-for="(event, idx) in getEraEvents(era.id)"
            :key="event.id"
            :class="['event-node', { expanded: expandedEvent === event.id, left: idx % 2 === 0, right: idx % 2 === 1 }]"
            @click="toggleEvent(event.id)"
          >
            <!-- 时间线连接点 -->
            <div class="node-dot" :style="{ background: era.color, boxShadow: `0 0 12px ${era.color}60` }">
              <span class="dot-icon" v-if="event.icon">{{ event.icon }}</span>
            </div>

            <!-- 事件卡片 -->
            <div class="event-card" :style="{ '--card-color': era.color }">
              <div class="event-time">{{ event.time }}</div>
              <h3 class="event-title">{{ event.title }}</h3>
              <div class="event-book" v-if="event.book">
                <span class="book-tag" :style="{ background: getBookColor(event.book) + '25', color: getBookColor(event.book), borderColor: getBookColor(event.book) + '40' }">
                  {{ getBookLabel(event.book) }}
                </span>
              </div>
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

        <!-- 结尾 -->
        <div class="timeline-end">
          <div class="end-dot"></div>
          <p class="end-text">宇宙重启 · 一切归零</p>
          <p class="end-sub">"给岁月以文明，而不是给文明以岁月"</p>
        </div>
      </div>
    </div>

    <!-- 返回三体关系图 -->
    <transition name="fade-up">
      <div class="nav-buttons" v-show="uiVisible">
        <router-link to="/three-body" class="nav-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          人物关系图
        </router-link>
        <router-link to="/" class="nav-btn home-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          首页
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
import { bookApi } from '../api'

// ==================== 纪元定义（从API加载） ====================
const eras = ref([])
const allEvents = ref([])
const dataLoaded = ref(false)

async function loadTimelineData() {
  try {
    const data = await bookApi.getTimeline(1) // bookId=1 三体
    // 转换纪元
    eras.value = (data.eras || []).map(e => ({
      id: e.code,
      label: e.label,
      color: e.color,
      desc: e.description,
    }))
    // 转换事件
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
    console.error('加载时间线数据失败，使用降级数据:', e)
    loadFallbackTimelineData()
  }
}

function loadFallbackTimelineData() {
  eras.value = [
    { id: 'pre', label: '前史时代', color: '#78909c', desc: '危机纪元之前的关键事件' },
    { id: 'crisis', label: '危机纪元', color: '#ef5350', desc: '公元2XXX年 · 人类得知三体入侵' },
    { id: 'deterrence', label: '威慑纪元', color: '#ffa726', desc: '罗辑建立黑暗森林威慑' },
    { id: 'post-deterrence', label: '威慑后', color: '#ce93d8', desc: '程心放弃威慑 · 三体短暂入侵' },
    { id: 'broadcast', label: '广播纪元', color: '#4fc3f7', desc: '三体星系坐标被广播' },
    { id: 'bunker', label: '掩体纪元', color: '#66bb6a', desc: '人类躲入巨行星背面' },
    { id: 'galaxy', label: '银河纪元', color: '#26c6da', desc: '星际逃亡与小宇宙' },
    { id: 'universe', label: '宇宙终章', color: '#b388ff', desc: '归零与重启' },
  ]
  dataLoaded.value = true
}

// ==================== 状态 ====================
const activeEra = ref('pre')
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

function getBookColor(book) {
  const colors = { 1: '#ef5350', 2: '#ffa726', 3: '#4fc3f7' }
  return colors[book] || '#888'
}

function getBookLabel(book) {
  const labels = { 1: '第一部 · 三体', 2: '第二部 · 黑暗森林', 3: '第三部 · 死神永生' }
  return labels[book] || ''
}

function toggleEvent(id) {
  expandedEvent.value = expandedEvent.value === id ? null : id
}

function scrollToEra(eraId) {
  activeEra.value = eraId
  const el = eraRefs[eraId]
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function scrollToTop() {
  if (timelineContainer.value) {
    timelineContainer.value.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function onScroll() {
  if (!timelineContainer.value) return
  const el = timelineContainer.value
  const scrollTop = el.scrollTop
  const scrollHeight = el.scrollHeight - el.clientHeight
  scrollProgress.value = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0
  showTopBtn.value = scrollTop > 400

  // 更新当前纪元
  for (let i = eras.value.length - 1; i >= 0; i--) {
    const eraEl = eraRefs[eras.value[i].id]
    if (eraEl && eraEl.offsetTop <= scrollTop + 200) {
      activeEra.value = eras.value[i].id
      break
    }
  }
}

// ==================== 星空背景 ====================
function initStarCanvas() {
  const canvas = starCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const dpr = Math.min(window.devicePixelRatio, 2)
  let w = window.innerWidth
  let h = window.innerHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'
  ctx.scale(dpr, dpr)

  // 生成星星
  const stars = []
  for (let i = 0; i < 600; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.5 + 0.3,
      alpha: Math.random() * 0.8 + 0.2,
      speed: Math.random() * 0.0005 + 0.0002,
      phase: Math.random() * Math.PI * 2,
    })
  }

  // 星云
  const nebulas = []
  for (let i = 0; i < 4; i++) {
    nebulas.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 100 + Math.random() * 200,
      hue: Math.random() * 60 + 220, // 蓝紫色调
      alpha: 0.015 + Math.random() * 0.02,
    })
  }

  function drawStars(time) {
    ctx.clearRect(0, 0, w, h)

    // 画星云
    nebulas.forEach(n => {
      const gradient = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r)
      gradient.addColorStop(0, `hsla(${n.hue}, 60%, 50%, ${n.alpha})`)
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2)
    })

    // 画星星（闪烁）
    stars.forEach(star => {
      const twinkle = Math.sin(time * star.speed * 1000 + star.phase) * 0.3 + 0.7
      ctx.beginPath()
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(220,225,255,${star.alpha * twinkle})`
      ctx.fill()
    })

    starAnimFrame = requestAnimationFrame(() => drawStars(performance.now()))
  }

  drawStars(0)

  // 窗口大小变化
  const onResize = () => {
    w = window.innerWidth
    h = window.innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.scale(dpr, dpr)
  }
  window.addEventListener('resize', onResize)
}

// ==================== UI 自动隐藏 ====================
function resetUITimer() {
  uiVisible.value = true
  clearTimeout(uiTimer)
  uiTimer = setTimeout(() => {
    uiVisible.value = false
  }, 6000)
}

// ==================== 生命周期 ====================
onMounted(async () => {
  await loadTimelineData()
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
  background: #030310;
  color: #e0e4f0;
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
  font-size: 2rem;
  font-weight: 900;
  letter-spacing: 0.4em;
  background: linear-gradient(135deg, #e0e0ff 0%, #7c7cc8 50%, #e0e0ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 20px rgba(120,120,220,0.3));
}

.title-sub {
  font-size: 0.85rem;
  color: rgba(180, 190, 230, 0.7);
  font-weight: 400;
  letter-spacing: 0.3em;
}

.subtitle {
  font-size: 0.68rem;
  color: rgba(150, 160, 200, 0.45);
  margin-top: 2px;
  letter-spacing: 0.15em;
}

/* 纪元选择器 */
.era-selector {
  position: fixed;
  top: 95px;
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
  border: 1px solid rgba(120, 130, 200, 0.15);
  border-radius: 20px;
  background: rgba(10, 10, 35, 0.7);
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: all 0.3s ease;
  color: rgba(180, 190, 230, 0.5);
  font-size: 0.72rem;
}

.era-btn:hover {
  border-color: var(--era-color, rgba(120, 130, 200, 0.5));
  color: var(--era-color, #fff);
  background: rgba(30, 30, 60, 0.7);
}

.era-btn.active {
  border-color: var(--era-color, rgba(130, 140, 255, 0.8));
  color: #fff;
  background: rgba(40, 40, 80, 0.6);
  box-shadow: 0 0 15px color-mix(in srgb, var(--era-color) 30%, transparent);
}

.era-label { font-weight: 600; }

/* 时间线容器 */
.timeline-container {
  position: relative;
  z-index: 10;
  width: 100%;
  height: 100vh;
  overflow-y: auto;
  overflow-x: hidden;
  padding-top: 150px;
  scroll-behavior: smooth;
}

.timeline-container::-webkit-scrollbar { width: 4px; }
.timeline-container::-webkit-scrollbar-track { background: transparent; }
.timeline-container::-webkit-scrollbar-thumb { background: rgba(100, 110, 200, 0.2); border-radius: 2px; }

.timeline-track {
  position: relative;
  max-width: 900px;
  margin: 0 auto;
  padding: 0 30px 120px;
}

/* 中央时间线 */
.timeline-track::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 2px;
  background: linear-gradient(
    to bottom,
    transparent,
    rgba(100, 110, 200, 0.15) 5%,
    rgba(100, 110, 200, 0.25) 50%,
    rgba(100, 110, 200, 0.15) 95%,
    transparent
  );
  transform: translateX(-50%);
}

/* 纪元区域 */
.era-section {
  position: relative;
  padding-top: 40px;
}

.era-header {
  text-align: center;
  margin-bottom: 40px;
  position: relative;
}

.era-line {
  width: 60px;
  height: 3px;
  background: var(--era-color, #666);
  margin: 0 auto 12px;
  border-radius: 2px;
  box-shadow: 0 0 12px color-mix(in srgb, var(--era-color) 40%, transparent);
}

.era-title {
  font-size: 1.4rem;
  font-weight: 800;
  letter-spacing: 0.3em;
  color: var(--era-color, #fff);
  text-shadow: 0 0 20px color-mix(in srgb, var(--era-color) 30%, transparent);
  margin: 0;
}

.era-desc {
  font-size: 0.72rem;
  color: rgba(180, 190, 230, 0.45);
  margin-top: 6px;
  letter-spacing: 0.1em;
}

/* 事件节点 */
.event-node {
  position: relative;
  display: flex;
  align-items: flex-start;
  margin-bottom: 24px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.event-node:hover .event-card {
  border-color: var(--card-color, rgba(120, 130, 200, 0.4));
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.3);
}

/* 左侧事件 */
.event-node.left {
  flex-direction: row-reverse;
  padding-right: calc(50% + 25px);
  padding-left: 10px;
}

.event-node.left .event-card {
  text-align: right;
}

.event-node.left .event-book {
  justify-content: flex-end;
}

.event-node.left .event-characters {
  justify-content: flex-end;
}

/* 右侧事件 */
.event-node.right {
  padding-left: calc(50% + 25px);
  padding-right: 10px;
}

/* 连接点 */
.node-dot {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 5;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.event-node:hover .node-dot {
  transform: translateX(-50%) scale(1.2);
}

.dot-icon {
  font-size: 13px;
  line-height: 1;
}

/* 事件卡片 */
.event-card {
  background: rgba(12, 12, 35, 0.75);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(100, 110, 200, 0.12);
  border-radius: 14px;
  padding: 16px 18px;
  transition: all 0.3s ease;
  flex: 1;
}

.event-time {
  font-size: 0.68rem;
  color: var(--card-color, rgba(180, 190, 230, 0.5));
  font-weight: 600;
  letter-spacing: 0.05em;
  margin-bottom: 4px;
}

.event-title {
  font-size: 1rem;
  font-weight: 700;
  color: rgba(230, 235, 255, 0.95);
  margin: 0 0 6px;
  line-height: 1.4;
}

.event-book {
  display: flex;
  gap: 6px;
  margin-bottom: 4px;
}

.book-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 0.6rem;
  border: 1px solid;
  font-weight: 500;
}

/* 展开详情 */
.event-detail {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(100, 110, 200, 0.1);
}

.event-detail p {
  font-size: 0.8rem;
  color: rgba(200, 210, 240, 0.7);
  line-height: 1.75;
  margin: 0 0 10px;
}

.event-characters {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.char-label {
  font-size: 0.68rem;
  color: rgba(160, 170, 210, 0.5);
  margin-right: 2px;
}

.char-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 0.65rem;
  background: rgba(100, 110, 200, 0.12);
  color: rgba(200, 210, 240, 0.75);
  border: 1px solid rgba(100, 110, 200, 0.15);
}

/* 展开动画 */
.expand-enter-active {
  transition: all 0.4s cubic-bezier(0.23, 1, 0.32, 1);
}
.expand-leave-active {
  transition: all 0.25s ease;
}
.expand-enter-from, .expand-leave-to {
  opacity: 0;
  max-height: 0;
  margin-top: 0;
  padding-top: 0;
}

/* 结尾 */
.timeline-end {
  text-align: center;
  padding: 80px 0 40px;
  position: relative;
}

.end-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: linear-gradient(135deg, #b388ff, #7c4dff);
  margin: 0 auto 20px;
  box-shadow: 0 0 20px rgba(130, 100, 255, 0.4);
  animation: endPulse 2s ease-in-out infinite;
}

@keyframes endPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.6; }
}

.end-text {
  font-size: 1.2rem;
  font-weight: 700;
  color: rgba(200, 180, 255, 0.8);
  letter-spacing: 0.3em;
  margin: 0 0 8px;
}

.end-sub {
  font-size: 0.78rem;
  color: rgba(180, 170, 230, 0.4);
  font-style: italic;
  letter-spacing: 0.1em;
  margin: 0;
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
  font-size: 0.8rem;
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
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 200px;
  background: rgba(100, 110, 200, 0.08);
  border-radius: 2px;
  z-index: 100;
  overflow: hidden;
}

.progress-bar {
  width: 100%;
  background: linear-gradient(to bottom, #4fc3f7, #b388ff);
  border-radius: 2px;
  transition: height 0.15s ease;
}

/* 回到顶部 */
.to-top-btn {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 100;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(15, 15, 40, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(100, 110, 200, 0.2);
  color: rgba(200, 210, 240, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.to-top-btn:hover {
  background: rgba(40, 40, 90, 0.9);
  border-color: rgba(130, 140, 255, 0.5);
  color: #fff;
  transform: translateY(-2px);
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

/* 移动端适配 */
@media (max-width: 768px) {
  .timeline-track::before {
    left: 30px;
  }

  .event-node.left,
  .event-node.right {
    flex-direction: row;
    padding-left: 60px;
    padding-right: 10px;
  }

  .event-node.left .event-card {
    text-align: left;
  }

  .event-node.left .event-book,
  .event-node.left .event-characters {
    justify-content: flex-start;
  }

  .node-dot {
    left: 30px;
  }

  .era-selector {
    gap: 4px;
  }

  .era-btn {
    padding: 4px 10px;
    font-size: 0.65rem;
  }

  .title-zh {
    font-size: 1.5rem;
  }

  .event-title {
    font-size: 0.9rem;
  }

  .nav-buttons {
    bottom: 12px;
    left: 12px;
  }

  .nav-btn {
    padding: 6px 12px;
    font-size: 0.72rem;
  }
}

@media (max-width: 480px) {
  .timeline-container { padding-top: 130px; }
  .era-selector { top: 80px; }
  .event-card { padding: 12px 14px; }
}
</style>
