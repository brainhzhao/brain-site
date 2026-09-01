<template>
  <div class="bookshelf-page">
    <!-- 背景 -->
    <canvas ref="bgCanvas" class="bg-canvas"></canvas>

    <!-- 顶部区域 -->
    <header class="page-header">
      <div class="header-content">
        <router-link to="/" class="back-home">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          首页
        </router-link>
        <div class="title-area">
          <h1 class="page-title">
            <span class="title-icon">📖</span>
            人物关系
          </h1>
          <p class="page-desc">探索文学作品中的人物关系网络</p>
        </div>
      </div>
    </header>

    <!-- 搜索栏 -->
    <div class="search-section">
      <div class="search-wrapper">
        <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          v-model="searchText"
          type="text"
          class="search-input"
          placeholder="搜索书籍..."
          @input="onSearch"
        />
        <button v-if="searchText" class="search-clear" @click="clearSearch">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>

    <!-- 书架区域 -->
    <div class="shelf-section">
      <div class="shelf-container">
        <!-- 书籍网格 -->
        <div class="books-grid">
          <div
            v-for="book in filteredBooks"
            :key="book.id"
            class="book-card"
            @click="goToBook(book)"
            @mouseenter="hoveredBook = book.id"
            @mouseleave="hoveredBook = null"
          >
            <!-- 书籍封面 -->
            <div class="book-cover" :class="book.coverClass">
              <canvas
                :ref="el => { if(el) bookCanvasRefs[book.id] = el }"
                class="cover-canvas"
              ></canvas>
              <div class="cover-overlay">
                <div class="cover-content" :class="book.coverContentClass">
                  <!-- 三体封面 -->
                  <template v-if="book.coverClass === 'cover-threebody'">
                    <div class="tb-cover">
                      <div class="tb-author">刘慈欣 著</div>
                      <div class="tb-title-area">
                        <div class="tb-main-title">三 体</div>
                        <div class="tb-sub-title">地球往事三部曲</div>
                      </div>
                      <div class="tb-decoration">
                        <div class="tb-sun sun1"></div>
                        <div class="tb-sun sun2"></div>
                        <div class="tb-sun sun3"></div>
                        <div class="tb-orbit orbit1"></div>
                        <div class="tb-orbit orbit2"></div>
                      </div>
                      <div class="tb-publisher">重庆出版社</div>
                    </div>
                  </template>
                  <!-- 平凡的世界封面 -->
                  <template v-else-if="book.coverClass === 'cover-ordinary'">
                    <div class="ow-cover">
                      <div class="ow-author">路遥 著</div>
                      <div class="ow-title-area">
                        <div class="ow-main-title">平凡的世界</div>
                        <div class="ow-sub-title">茅盾文学奖</div>
                      </div>
                      <div class="ow-decoration">
                        <div class="ow-mountain m1"></div>
                        <div class="ow-mountain m2"></div>
                        <div class="ow-mountain m3"></div>
                        <div class="ow-field"></div>
                        <div class="ow-sun-glow"></div>
                      </div>
                      <div class="ow-publisher">人民文学出版社</div>
                    </div>
                  </template>
                  <!-- 白鹿原封面 -->
                  <template v-else-if="book.coverClass === 'cover-bailuyuan'">
                    <div class="bl-cover">
                      <div class="bl-author">陈忠实 著</div>
                      <div class="bl-title-area">
                        <div class="bl-main-title">白鹿原</div>
                        <div class="bl-sub-title">矛盾文学奖</div>
                      </div>
                      <div class="bl-decoration">
                        <div class="bl-wheat w1"></div>
                        <div class="bl-wheat w2"></div>
                        <div class="bl-wheat w3"></div>
                        <div class="bl-deer"></div>
                        <div class="bl-ground"></div>
                      </div>
                      <div class="bl-publisher">人民文学出版社</div>
                    </div>
                  </template>
                  <!-- 盗墓笔记封面 -->
                  <template v-else-if="book.coverClass === 'cover-daomubiji'">
                    <div class="dm-cover">
                      <div class="dm-author">南派三叔 著</div>
                      <div class="dm-title-area">
                        <div class="dm-main-title">盗墓笔记</div>
                        <div class="dm-sub-title">铁三角 · 十年之约</div>
                      </div>
                      <div class="dm-decoration">
                        <div class="dm-triangle"></div>
                        <div class="dm-glow g1"></div>
                        <div class="dm-glow g2"></div>
                        <div class="dm-glow g3"></div>
                        <div class="dm-gate"></div>
                      </div>
                      <div class="dm-publisher">上海文化出版社</div>
                    </div>
                  </template>
                  <!-- 默认封面 -->
                  <template v-else>
                    <div class="default-cover">
                      <div class="default-author">{{ book.author }}</div>
                      <div class="default-title">{{ book.title }}</div>
                    </div>
                  </template>
                </div>
              </div>
              <!-- 书脊效果 -->
              <div class="book-spine"></div>
              <!-- 光泽效果 -->
              <div class="book-gloss"></div>
            </div>

            <!-- 书籍信息 -->
            <div class="book-info">
              <h3 class="book-title">{{ book.title }}</h3>
              <p class="book-author">{{ book.author }}</p>
              <div class="book-tags">
                <span v-for="tag in book.tags" :key="tag" class="book-tag">{{ tag }}</span>
              </div>
              <p class="book-desc">{{ book.description }}</p>
            </div>

            <!-- 悬停操作 -->
            <transition name="fade-up-sm">
              <div class="book-action" v-if="hoveredBook === book.id">
                <span class="action-text">查看人物关系</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </div>
            </transition>
          </div>

          <!-- 空状态 -->
          <div v-if="filteredBooks.length === 0" class="empty-state">
            <div class="empty-icon">📚</div>
            <p class="empty-text">没有找到相关书籍</p>
            <p class="empty-hint">试试其他关键词？</p>
          </div>

          <!-- 即将到来 -->
          <div class="book-card coming-soon" v-if="filteredBooks.length > 0 && !searchText">
            <div class="coming-cover">
              <div class="coming-icon">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </div>
              <p class="coming-text">更多作品</p>
              <p class="coming-hint">敬请期待</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部装饰 -->
    <div class="shelf-bottom">
      <div class="shelf-wood"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { bookApi } from '../api'

const router = useRouter()
const route = useRoute()
const bgCanvas = ref(null)
const bookCanvasRefs = reactive({})
const searchText = ref('')
const hoveredBook = ref(null)
const loading = ref(true)
let bgAnimId = null

// 书籍数据 - 从API获取
const books = ref([])
// 服务端搜索结果（为 null 时表示未搜索，走本地全量/过滤）
const serverResults = ref(null)
let searchTimer = null

function mapBook(b) {
  let tags = []
  try { tags = b.tags ? JSON.parse(b.tags) : [] } catch (e) { tags = [] }
  return {
    id: b.id,
    dbId: b.id,
    title: b.title,
    author: b.author,
    description: b.description,
    tags,
    route: b.route || '/three-body',
    coverClass: b.coverClass || 'cover-threebody',
    coverContentClass: b.coverClass === 'cover-threebody' ? 'content-threebody' : '',
  }
}

async function loadBooks() {
  try {
    loading.value = true
    const data = await bookApi.getList()
    books.value = (data || []).map(b => ({
      id: b.id,
      dbId: b.id,
      title: b.title,
      author: b.author,
      description: b.description,
      tags: b.tags ? JSON.parse(b.tags) : [],
      route: b.route || '/three-body',
      coverClass: b.coverClass || 'cover-threebody',
      coverContentClass: b.coverClass === 'cover-threebody' ? 'content-threebody' : '',
    }))
  } catch (e) {
    console.error('加载书籍失败:', e)
    // 降级使用硬编码数据
    books.value = [{
      id: 1,
      dbId: 1,
      title: '三体',
      author: '刘慈欣',
      description: '地球往事三部曲，探索人类与三体文明的史诗级对抗',
      tags: ['科幻', '人物关系', '宇宙时间线'],
      route: '/three-body',
      coverClass: 'cover-threebody',
      coverContentClass: 'content-threebody',
    }]
  } finally {
    loading.value = false
  }
}

const filteredBooks = computed(() => {
  // 有服务端搜索结果时优先展示
  if (serverResults.value !== null) return serverResults.value
  if (!searchText.value.trim()) return books.value
  const q = searchText.value.toLowerCase()
  return books.value.filter(b =>
    b.title.toLowerCase().includes(q) ||
    b.author.toLowerCase().includes(q) ||
    b.tags.some(t => t.toLowerCase().includes(q)) ||
    b.description.toLowerCase().includes(q)
  )
})

// 服务端搜索（LIKE），失败则回退到本地过滤（serverResults=null）
function onSearch() {
  clearTimeout(searchTimer)
  const kw = searchText.value.trim()
  if (!kw) { serverResults.value = null; return }
  searchTimer = setTimeout(async () => {
    try {
      const data = await bookApi.search(kw)
      serverResults.value = (data || []).map(mapBook)
    } catch (e) {
      serverResults.value = null // 回退到 computed 里的本地过滤
    }
  }, 300)
}
function clearSearch() { searchText.value = ''; serverResults.value = null }

function goToBook(book) {
  // 三体走专属路由，其他书走通用路由
  if (book.route === '/three-body') {
    router.push('/three-body')
  } else {
    router.push(`/book/${book.dbId}`)
  }
}

// ===== 背景星空 =====
function initBgCanvas() {
  const canvas = bgCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  let w = canvas.width = window.innerWidth
  let h = canvas.height = window.innerHeight

  const stars = []
  for (let i = 0; i < 200; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.5 + 0.3,
      speed: Math.random() * 0.3 + 0.05,
      alpha: Math.random() * 0.6 + 0.2,
      twinkleSpeed: Math.random() * 0.02 + 0.005,
      twinkleOffset: Math.random() * Math.PI * 2,
    })
  }

  function draw() {
    ctx.clearRect(0, 0, w, h)

    // 渐变背景
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#0a0a1a')
    grad.addColorStop(0.5, '#0d0d24')
    grad.addColorStop(1, '#0a0a1a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    const time = Date.now() * 0.001

    // 画星星
    stars.forEach(s => {
      const alpha = s.alpha + Math.sin(time * s.twinkleSpeed * 10 + s.twinkleOffset) * 0.2
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(180, 200, 255, ${Math.max(0.05, alpha)})`
      ctx.fill()
    })

    // 几片淡星云
    drawNebula(ctx, w * 0.2, h * 0.3, 200, 'rgba(80, 60, 140, 0.03)', time)
    drawNebula(ctx, w * 0.7, h * 0.6, 250, 'rgba(40, 80, 150, 0.025)', time)
    drawNebula(ctx, w * 0.5, h * 0.8, 180, 'rgba(100, 50, 100, 0.02)', time)

    bgAnimId = requestAnimationFrame(draw)
  }

  function drawNebula(ctx, cx, cy, size, color, time) {
    const x = cx + Math.sin(time * 0.1) * 10
    const y = cy + Math.cos(time * 0.08) * 8
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, 'transparent')
    ctx.fillStyle = gradient
    ctx.fillRect(x - size, y - size, size * 2, size * 2)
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

// ===== 三体封面 Canvas 背景 =====
function initCoverCanvas() {
  nextTick(() => {
    books.value.forEach(book => {
      const canvas = bookCanvasRefs[book.id]
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      const rect = canvas.parentElement.getBoundingClientRect()
      canvas.width = rect.width * 2
      canvas.height = rect.height * 2
      ctx.scale(2, 2)
      const w = rect.width
      const h = rect.height

      if (book.coverClass === 'cover-threebody') {
        drawThreeBodyCanvas(ctx, w, h)
      } else if (book.coverClass === 'cover-ordinary') {
        drawOrdinaryCanvas(ctx, w, h)
      } else if (book.coverClass === 'cover-bailuyuan') {
        drawBailuCanvas(ctx, w, h)
      } else if (book.coverClass === 'cover-daomubiji') {
        drawDaomuCanvas(ctx, w, h)
      } else {
        drawDefaultCanvas(ctx, w, h)
      }
    })
  })
}

function drawThreeBodyCanvas(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#0a0a0a')
  bg.addColorStop(0.3, '#111118')
  bg.addColorStop(0.7, '#0d0d16')
  bg.addColorStop(1, '#080808')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 80; i++) {
    const x = Math.random() * w
    const y = Math.random() * h
    const r = Math.random() * 0.8 + 0.2
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(200, 210, 255, ${Math.random() * 0.4 + 0.1})`
    ctx.fill()
  }
  drawStar(ctx, w * 0.35, h * 0.38, 18, '#ff6b35', '#ff3d00')
  drawStar(ctx, w * 0.65, h * 0.32, 14, '#ffa726', '#ff8f00')
  drawStar(ctx, w * 0.5, h * 0.52, 10, '#ffcc80', '#ffb300')
  ctx.strokeStyle = 'rgba(255, 150, 50, 0.08)'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.ellipse(w * 0.5, h * 0.42, w * 0.32, h * 0.18, 0.2, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(w * 0.5, h * 0.42, w * 0.22, h * 0.12, -0.3, 0, Math.PI * 2)
  ctx.stroke()
}

function drawOrdinaryCanvas(ctx, w, h) {
  // 黄土高原暖色调背景
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#2c1810')
  bg.addColorStop(0.4, '#4a2c1a')
  bg.addColorStop(0.7, '#8b5e3c')
  bg.addColorStop(1, '#d4a574')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  // 远山
  ctx.fillStyle = 'rgba(100, 60, 30, 0.4)'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.6)
  ctx.quadraticCurveTo(w * 0.3, h * 0.4, w * 0.5, h * 0.55)
  ctx.quadraticCurveTo(w * 0.7, h * 0.42, w, h * 0.58)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.fill()
}

function drawBailuCanvas(ctx, w, h) {
  // 灰蓝冷色调
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#1a1a2e')
  bg.addColorStop(0.5, '#2a2a40')
  bg.addColorStop(1, '#3a3a50')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  // 月光
  const moon = ctx.createRadialGradient(w * 0.7, h * 0.2, 0, w * 0.7, h * 0.2, 40)
  moon.addColorStop(0, 'rgba(255, 255, 255, 0.12)')
  moon.addColorStop(1, 'transparent')
  ctx.fillStyle = moon
  ctx.fillRect(0, 0, w, h)
}

function drawDaomuCanvas(ctx, w, h) {
  // 暗红神秘色调
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#0a0a0a')
  bg.addColorStop(0.3, '#1a0a0a')
  bg.addColorStop(0.6, '#2a1a10')
  bg.addColorStop(1, '#0a0a0a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  // 暗纹理
  for (let i = 0; i < 30; i++) {
    ctx.strokeStyle = `rgba(200, 160, 100, ${Math.random() * 0.03})`
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.moveTo(Math.random() * w, Math.random() * h)
    ctx.lineTo(Math.random() * w, Math.random() * h)
    ctx.stroke()
  }
}

function drawDefaultCanvas(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#1a1a2e')
  bg.addColorStop(1, '#2a2a40')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
}

function drawStar(ctx, x, y, r, color1, color2) {
  // 外发光
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4)
  glow.addColorStop(0, color1 + '40')
  glow.addColorStop(0.5, color1 + '10')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(x, y, r * 4, 0, Math.PI * 2)
  ctx.fill()

  // 内核
  const core = ctx.createRadialGradient(x, y, 0, x, y, r)
  core.addColorStop(0, '#ffffff')
  core.addColorStop(0.3, color1)
  core.addColorStop(1, color2)
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

onMounted(() => {
  // 支持从助手跳转带来的筛选关键词 /bookshelf?q=xxx
  if (route.query.q) {
    searchText.value = String(route.query.q)
    onSearch()
  }
  initBgCanvas()
  loadBooks().then(() => {
    initCoverCanvas()
  })
})

onUnmounted(() => {
  if (bgAnimId) cancelAnimationFrame(bgAnimId)
})
</script>

<style scoped>
.bookshelf-page {
  min-height: 100vh;
  position: relative;
  overflow-x: hidden;
  padding-bottom: 60px;
}

.bg-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

/* ===== 顶部 ===== */
.page-header {
  position: relative;
  z-index: 10;
  padding: 100px 0 20px;
}

.header-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 24px;
}

.back-home {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(200, 210, 240, 0.7);
  font-size: 0.82rem;
  text-decoration: none;
  transition: all 0.3s;
  margin-bottom: 24px;
}

.back-home:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.15);
}

.title-area {
  margin-top: 12px;
}

.page-title {
  font-size: 2rem;
  font-weight: 800;
  color: #fff;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 12px;
}

.title-icon {
  font-size: 1.6rem;
}

.page-desc {
  margin: 8px 0 0;
  font-size: 0.9rem;
  color: rgba(180, 190, 220, 0.6);
}

/* ===== 搜索 ===== */
.search-section {
  position: relative;
  z-index: 10;
  max-width: 900px;
  margin: 28px auto 0;
  padding: 0 24px;
}

.search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 16px;
  color: rgba(180, 190, 230, 0.4);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 14px 44px 14px 46px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(20px);
  color: rgba(230, 235, 255, 0.9);
  font-size: 0.92rem;
  outline: none;
  transition: all 0.3s;
}

.search-input:focus {
  border-color: rgba(102, 126, 234, 0.4);
  background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.search-input::placeholder {
  color: rgba(180, 190, 230, 0.35);
}

.search-clear {
  position: absolute;
  right: 14px;
  width: 28px;
  height: 28px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  color: rgba(200, 210, 240, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.search-clear:hover {
  background: rgba(255, 80, 80, 0.2);
  color: #ff6b6b;
}

/* ===== 书架 ===== */
.shelf-section {
  position: relative;
  z-index: 10;
  margin-top: 40px;
}

.shelf-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 24px;
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 32px;
}

/* ===== 书籍卡片 ===== */
.book-card {
  position: relative;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  overflow: hidden;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.23, 1, 0.32, 1);
}

.book-card:hover {
  transform: translateY(-6px);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow:
    0 20px 60px rgba(0, 0, 0, 0.4),
    0 0 40px rgba(102, 126, 234, 0.08);
}

/* ===== 书籍封面 ===== */
.book-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  border-radius: 12px 12px 0 0;
}

.cover-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.cover-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
}

.cover-content {
  width: 100%;
  height: 100%;
  position: relative;
}

/* 书脊 */
.book-spine {
  position: absolute;
  left: 0;
  top: 0;
  width: 6px;
  height: 100%;
  z-index: 3;
  background: linear-gradient(
    90deg,
    rgba(0, 0, 0, 0.5) 0%,
    rgba(0, 0, 0, 0.2) 40%,
    rgba(255, 255, 255, 0.05) 60%,
    transparent 100%
  );
}

/* 光泽 */
.book-gloss {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 4;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.06) 0%,
    transparent 40%,
    transparent 60%,
    rgba(255, 255, 255, 0.02) 100%
  );
  pointer-events: none;
}

/* ===== 三体封面样式 ===== */
.tb-cover {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 28px 20px 20px;
  position: relative;
}

.tb-author {
  font-size: 0.72rem;
  color: rgba(200, 180, 160, 0.7);
  letter-spacing: 0.3em;
  font-weight: 400;
  z-index: 5;
}

.tb-title-area {
  text-align: center;
  z-index: 5;
  margin-top: -10px;
}

.tb-main-title {
  font-size: 2.6rem;
  font-weight: 900;
  color: #e8382f;
  letter-spacing: 0.4em;
  text-shadow:
    0 0 30px rgba(232, 56, 47, 0.4),
    0 2px 4px rgba(0, 0, 0, 0.5);
  font-family: "STKaiti", "KaiTi", "SimSun", serif;
}

.tb-sub-title {
  font-size: 0.65rem;
  color: rgba(200, 180, 160, 0.55);
  letter-spacing: 0.25em;
  margin-top: 6px;
}

.tb-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}

.tb-sun {
  position: absolute;
  border-radius: 50%;
  animation: sunPulse 4s ease-in-out infinite;
}

.sun1 {
  width: 28px;
  height: 28px;
  top: 32%;
  left: 25%;
  background: radial-gradient(circle, #fff 0%, #ff6b35 40%, #ff3d00 70%, transparent 100%);
  box-shadow: 0 0 30px rgba(255, 107, 53, 0.5), 0 0 60px rgba(255, 107, 53, 0.2);
  animation-delay: 0s;
}

.sun2 {
  width: 22px;
  height: 22px;
  top: 28%;
  right: 25%;
  background: radial-gradient(circle, #fff 0%, #ffa726 40%, #ff8f00 70%, transparent 100%);
  box-shadow: 0 0 25px rgba(255, 167, 38, 0.5), 0 0 50px rgba(255, 167, 38, 0.2);
  animation-delay: 1.3s;
}

.sun3 {
  width: 16px;
  height: 16px;
  top: 45%;
  left: 48%;
  background: radial-gradient(circle, #fff 0%, #ffcc80 40%, #ffb300 70%, transparent 100%);
  box-shadow: 0 0 20px rgba(255, 204, 128, 0.4), 0 0 40px rgba(255, 204, 128, 0.15);
  animation-delay: 2.6s;
}

.tb-orbit {
  position: absolute;
  border: 0.5px solid rgba(255, 150, 50, 0.1);
  border-radius: 50%;
}

.orbit1 {
  width: 65%;
  height: 35%;
  top: 28%;
  left: 17.5%;
  transform: rotate(8deg);
}

.orbit2 {
  width: 45%;
  height: 25%;
  top: 32%;
  left: 27.5%;
  transform: rotate(-12deg);
}

@keyframes sunPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.1); }
}

.tb-publisher {
  font-size: 0.6rem;
  color: rgba(180, 160, 140, 0.4);
  letter-spacing: 0.2em;
  z-index: 5;
}

/* ===== 平凡的世界封面样式 ===== */
.ow-cover {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 28px 20px 20px;
  position: relative;
  background: linear-gradient(180deg, #2c1810 0%, #4a2c1a 30%, #8b5e3c 60%, #d4a574 100%);
}

.ow-author {
  font-size: 0.72rem;
  color: rgba(255, 240, 220, 0.7);
  letter-spacing: 0.3em;
  font-weight: 400;
  z-index: 5;
}

.ow-title-area {
  text-align: center;
  z-index: 5;
  margin-top: -10px;
}

.ow-main-title {
  font-size: 2rem;
  font-weight: 900;
  color: #ffd700;
  letter-spacing: 0.2em;
  text-shadow: 0 0 20px rgba(255, 215, 0, 0.4), 0 2px 4px rgba(0, 0, 0, 0.5);
  font-family: "STKaiti", "KaiTi", "SimSun", serif;
}

.ow-sub-title {
  font-size: 0.6rem;
  color: rgba(255, 240, 220, 0.5);
  letter-spacing: 0.25em;
  margin-top: 6px;
}

.ow-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
  overflow: hidden;
}

.ow-mountain {
  position: absolute;
  bottom: 20%;
  border-radius: 50% 50% 0 0;
}

.ow-mountain.m1 {
  width: 120%;
  height: 35%;
  left: -10%;
  background: linear-gradient(180deg, rgba(139, 94, 60, 0.6), rgba(100, 60, 30, 0.8));
}

.ow-mountain.m2 {
  width: 80%;
  height: 28%;
  left: 30%;
  bottom: 25%;
  background: linear-gradient(180deg, rgba(160, 110, 70, 0.5), rgba(120, 75, 40, 0.7));
}

.ow-mountain.m3 {
  width: 60%;
  height: 20%;
  left: -5%;
  bottom: 28%;
  background: linear-gradient(180deg, rgba(180, 130, 80, 0.4), rgba(140, 90, 50, 0.6));
}

.ow-field {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 20%;
  background: linear-gradient(180deg, #8b7355, #6b5238);
}

.ow-sun-glow {
  position: absolute;
  top: 25%;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 200, 100, 0.6), rgba(255, 180, 50, 0.2), transparent);
  animation: sunPulse 4s ease-in-out infinite;
}

.ow-publisher {
  font-size: 0.6rem;
  color: rgba(255, 240, 220, 0.35);
  letter-spacing: 0.2em;
  z-index: 5;
}

/* ===== 白鹿原封面样式 ===== */
.bl-cover {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 28px 20px 20px;
  position: relative;
  background: linear-gradient(180deg, #1a1a2e 0%, #2a2a40 30%, #3a3a50 70%, #4a4a60 100%);
}

.bl-author {
  font-size: 0.72rem;
  color: rgba(220, 210, 190, 0.7);
  letter-spacing: 0.3em;
  font-weight: 400;
  z-index: 5;
}

.bl-title-area {
  text-align: center;
  z-index: 5;
  margin-top: -10px;
}

.bl-main-title {
  font-size: 2.4rem;
  font-weight: 900;
  color: #c0c0c0;
  letter-spacing: 0.3em;
  text-shadow: 0 0 25px rgba(192, 192, 192, 0.3), 0 2px 4px rgba(0, 0, 0, 0.5);
  font-family: "STKaiti", "KaiTi", "SimSun", serif;
}

.bl-sub-title {
  font-size: 0.6rem;
  color: rgba(220, 210, 190, 0.45);
  letter-spacing: 0.25em;
  margin-top: 6px;
}

.bl-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
  overflow: hidden;
}

.bl-wheat {
  position: absolute;
  bottom: 15%;
  width: 3px;
  height: 40px;
  background: rgba(200, 180, 120, 0.3);
  border-radius: 2px;
}

.bl-wheat.w1 { left: 30%; transform: rotate(-5deg); height: 35px; }
.bl-wheat.w2 { left: 50%; transform: rotate(3deg); height: 45px; }
.bl-wheat.w3 { left: 70%; transform: rotate(-8deg); height: 38px; }

.bl-wheat::after {
  content: '';
  position: absolute;
  top: -8px;
  left: -4px;
  width: 10px;
  height: 12px;
  background: rgba(200, 180, 120, 0.4);
  border-radius: 50%;
}

.bl-deer {
  position: absolute;
  top: 30%;
  right: 15%;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.15), transparent);
  box-shadow: 0 0 30px rgba(255, 255, 255, 0.08);
}

.bl-ground {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 15%;
  background: linear-gradient(180deg, transparent, rgba(80, 70, 50, 0.4));
}

.bl-publisher {
  font-size: 0.6rem;
  color: rgba(220, 210, 190, 0.35);
  letter-spacing: 0.2em;
  z-index: 5;
}

/* ===== 盗墓笔记封面样式 ===== */
.dm-cover {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 28px 20px 20px;
  position: relative;
  background: linear-gradient(180deg, #0a0a0a 0%, #1a0a0a 30%, #2a1a10 60%, #0a0a0a 100%);
}

.dm-author {
  font-size: 0.72rem;
  color: rgba(200, 180, 140, 0.6);
  letter-spacing: 0.3em;
  font-weight: 400;
  z-index: 5;
}

.dm-title-area {
  text-align: center;
  z-index: 5;
  margin-top: -10px;
}

.dm-main-title {
  font-size: 2.2rem;
  font-weight: 900;
  color: #e8382f;
  letter-spacing: 0.3em;
  text-shadow: 0 0 30px rgba(232, 56, 47, 0.5), 0 2px 4px rgba(0, 0, 0, 0.6);
  font-family: "STKaiti", "KaiTi", "SimSun", serif;
}

.dm-sub-title {
  font-size: 0.6rem;
  color: rgba(200, 180, 140, 0.5);
  letter-spacing: 0.2em;
  margin-top: 6px;
}

.dm-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}

.dm-triangle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 0;
  height: 0;
  border-left: 40px solid transparent;
  border-right: 40px solid transparent;
  border-bottom: 70px solid rgba(232, 56, 47, 0.15);
  filter: drop-shadow(0 0 15px rgba(232, 56, 47, 0.2));
}

.dm-glow {
  position: absolute;
  border-radius: 50%;
  animation: dmPulse 3s ease-in-out infinite;
}

.dm-glow.g1 {
  width: 8px;
  height: 8px;
  top: 35%;
  left: 32%;
  background: #e8382f;
  box-shadow: 0 0 15px rgba(232, 56, 47, 0.6);
  animation-delay: 0s;
}

.dm-glow.g2 {
  width: 8px;
  height: 8px;
  top: 35%;
  right: 32%;
  background: #e8382f;
  box-shadow: 0 0 15px rgba(232, 56, 47, 0.6);
  animation-delay: 1s;
}

.dm-glow.g3 {
  width: 8px;
  height: 8px;
  bottom: 30%;
  left: 50%;
  transform: translateX(-50%);
  background: #e8382f;
  box-shadow: 0 0 15px rgba(232, 56, 47, 0.6);
  animation-delay: 2s;
}

@keyframes dmPulse {
  0%, 100% { opacity: 0.6; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.3); }
}

.dm-gate {
  position: absolute;
  bottom: 10%;
  left: 50%;
  transform: translateX(-50%);
  width: 40px;
  height: 55px;
  border: 2px solid rgba(200, 160, 100, 0.15);
  border-radius: 20px 20px 0 0;
  border-bottom: none;
}

.dm-publisher {
  font-size: 0.6rem;
  color: rgba(200, 180, 140, 0.3);
  letter-spacing: 0.2em;
  z-index: 5;
}

/* ===== 默认封面样式 ===== */
.default-cover {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  background: linear-gradient(180deg, #1a1a2e 0%, #2a2a40 100%);
  gap: 12px;
}

.default-author {
  font-size: 0.72rem;
  color: rgba(200, 210, 240, 0.5);
  letter-spacing: 0.3em;
}

.default-title {
  font-size: 1.8rem;
  font-weight: 800;
  color: rgba(240, 240, 255, 0.9);
  letter-spacing: 0.2em;
  text-align: center;
  font-family: "STKaiti", "KaiTi", "SimSun", serif;
}

/* ===== 书籍信息 ===== */
.book-info {
  padding: 18px 20px 20px;
}

.book-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: rgba(240, 240, 255, 0.95);
  margin: 0 0 4px;
}

.book-author {
  font-size: 0.8rem;
  color: rgba(180, 190, 230, 0.55);
  margin: 0 0 10px;
}

.book-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.book-tag {
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 0.68rem;
  background: rgba(102, 126, 234, 0.1);
  color: rgba(140, 160, 255, 0.8);
  border: 1px solid rgba(102, 126, 234, 0.15);
}

.book-desc {
  font-size: 0.78rem;
  color: rgba(180, 190, 230, 0.5);
  line-height: 1.6;
  margin: 0;
}

/* ===== 悬停操作 ===== */
.book-action {
  position: absolute;
  bottom: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 10px;
  background: rgba(102, 126, 234, 0.2);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(102, 126, 234, 0.3);
  z-index: 10;
}

.action-text {
  font-size: 0.78rem;
  color: rgba(180, 200, 255, 0.9);
  font-weight: 500;
}

.book-action svg {
  color: rgba(180, 200, 255, 0.8);
}

/* ===== 即将到来 ===== */
.coming-soon {
  cursor: default;
  border-style: dashed;
  border-color: rgba(255, 255, 255, 0.06);
}

.coming-soon:hover {
  transform: none;
  box-shadow: none;
  border-color: rgba(255, 255, 255, 0.1);
}

.coming-cover {
  aspect-ratio: 3 / 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
}

.coming-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 2px dashed rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(200, 210, 240, 0.2);
}

.coming-text {
  font-size: 0.9rem;
  color: rgba(200, 210, 240, 0.35);
  font-weight: 500;
  margin: 0;
}

.coming-hint {
  font-size: 0.72rem;
  color: rgba(200, 210, 240, 0.2);
  margin: 0;
}

/* ===== 空状态 ===== */
.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 12px;
}

.empty-text {
  font-size: 1rem;
  color: rgba(200, 210, 240, 0.5);
  margin: 0 0 6px;
}

.empty-hint {
  font-size: 0.82rem;
  color: rgba(200, 210, 240, 0.3);
  margin: 0;
}

/* ===== 底部书架装饰 ===== */
.shelf-bottom {
  position: relative;
  z-index: 10;
  max-width: 900px;
  margin: 32px auto 0;
  padding: 0 24px;
}

.shelf-wood {
  height: 8px;
  border-radius: 4px;
  background: linear-gradient(
    180deg,
    rgba(120, 80, 40, 0.2) 0%,
    rgba(80, 50, 25, 0.15) 50%,
    rgba(60, 35, 18, 0.1) 100%
  );
  box-shadow: 0 3px 15px rgba(0, 0, 0, 0.2);
}

/* ===== 动画 ===== */
.fade-up-sm-enter-active {
  transition: all 0.3s cubic-bezier(0.23, 1, 0.32, 1);
}
.fade-up-sm-leave-active {
  transition: all 0.2s ease;
}
.fade-up-sm-enter-from, .fade-up-sm-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

/* ===== 响应式 ===== */
@media (max-width: 640px) {
  .page-header {
    padding-top: 80px;
  }

  .page-title {
    font-size: 1.5rem;
  }

  .books-grid {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .tb-main-title {
    font-size: 2rem;
  }
}
</style>
