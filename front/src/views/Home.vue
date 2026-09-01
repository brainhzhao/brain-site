<template>
  <div class="home" ref="homeRef">
    <!-- Hero Section -->
    <section class="hero" ref="heroRef" @mousemove="onHeroMouseMove">
      <!-- 交互式粒子网络 Canvas -->
      <canvas ref="particleCanvas" class="particle-canvas"></canvas>
      <!-- 鼠标跟随光晕 -->
      <div class="cursor-glow" :style="{ left: glow.x + 'px', top: glow.y + 'px' }"></div>
      <div class="hero-bg">
        <div class="hero-orb orb-1"></div>
        <div class="hero-orb orb-2"></div>
        <div class="hero-orb orb-3"></div>
        <div class="hero-grid"></div>
      </div>

      <div class="container hero-content">
        <div class="hero-left">
          <div class="hero-badge">
            <span class="badge-dot"></span>
            欢迎来到我的技术世界
          </div>
          <h1 class="hero-title">
            <span class="line">你好，我是</span>
            <span class="line highlight">
              <span class="gradient-text gradient-flow typed-text">{{ displayText }}</span>
              <span class="cursor">|</span>
            </span>
          </h1>
          <p class="hero-desc">
            热爱技术，专注于 Web 全栈开发<br />
            在这里分享我的技术心得与生活感悟
          </p>
          <div class="hero-actions">
            <router-link to="/articles" class="btn btn-primary btn-magnetic">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
              浏览文章
            </router-link>
            <router-link to="/about" class="btn btn-ghost">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              了解我
            </router-link>
          </div>

          <!-- 统计数据 (count-up) -->
          <div class="hero-stats">
            <div class="stat-item">
              <span class="stat-number">{{ animatedStats.articleCount }}</span>
              <span class="stat-label">篇文章</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <span class="stat-number">{{ animatedStats.totalViews }}</span>
              <span class="stat-label">次浏览</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <span class="stat-number">{{ animatedStats.categories }}</span>
              <span class="stat-label">个分类</span>
            </div>
          </div>
        </div>

        <!-- Mac 风格代码终端 -->
        <div class="hero-right">
          <div class="code-terminal">
            <div class="terminal-header">
              <div class="terminal-dots">
                <span class="dot dot-red"></span>
                <span class="dot dot-yellow"></span>
                <span class="dot dot-green"></span>
              </div>
              <span class="terminal-title">developer.ts</span>
            </div>
            <div class="terminal-body">
              <pre><code><span class="code-line" v-for="(line, i) in codeLines" :key="i" v-html="line"></span></code></pre>
            </div>
          </div>
        </div>
      </div>

      <!-- 滚动指示器 -->
      <div class="scroll-indicator">
        <span class="scroll-text">向下滚动</span>
        <div class="scroll-mouse"><span class="scroll-wheel"></span></div>
      </div>
    </section>

    <!-- 最新文章 -->
    <section class="section">
      <div class="container">
        <div class="section-header reveal">
          <div>
            <h2 class="section-title">
              <span class="gradient-text">最新文章</span>
            </h2>
            <p class="section-desc">技术探索与经验分享</p>
          </div>
          <router-link to="/articles" class="btn btn-ghost view-all">
            查看全部
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </router-link>
        </div>

        <div class="articles-grid">
          <article
            v-for="(article, index) in articles"
            :key="article.id"
            class="article-card reveal"
            :style="{ transitionDelay: `${index * 0.08}s` }"
            @click="$router.push(`/article/${article.id}`)"
            @mousemove="onCardTilt($event)"
            @mouseleave="onCardLeave($event)"
          >
            <div class="card-image">
              <img :src="article.coverImage || `https://picsum.photos/seed/${article.id}/800/400`" :alt="article.title" />
              <div class="card-overlay">
                <span class="card-category">{{ article.category }}</span>
              </div>
            </div>
            <div class="card-body">
              <h3 class="card-title">{{ article.title }}</h3>
              <p class="card-summary">{{ article.summary }}</p>
              <div class="card-meta">
                <div class="meta-left">
                  <span class="meta-item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                    {{ formatDate(article.createTime) }}
                  </span>
                </div>
                <div class="meta-right">
                  <span class="meta-item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    {{ article.viewCount }}
                  </span>
                  <span class="meta-item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                    {{ article.likeCount }}
                  </span>
                </div>
              </div>
            </div>
            <div class="card-glow"></div>
            <div class="card-shine"></div>
          </article>
        </div>
      </div>
    </section>

    <!-- 技能展示 -->
    <section class="section skills-section">
      <div class="container">
        <h2 class="section-title reveal" style="text-align:center;">
          <span class="gradient-text">技术栈</span>
        </h2>
        <p class="section-desc reveal" style="text-align:center;">持续学习，持续进化</p>
        <div class="skills-marquee">
          <div class="marquee-track">
            <span v-for="(skill, i) in [...skillList, ...skillList]" :key="i" class="skill-chip">
              {{ skill }}
            </span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import { articleApi, statsApi, categoryApi } from '../api'

const articles = ref([])
const stats = ref({})
const categories = ref([])
const displayText = ref('')
const skillList = ref(['Java', 'Spring Boot', 'Vue.js', 'React', 'TypeScript', 'MySQL', 'Redis', 'Docker', 'Kubernetes', 'Python', 'Go', 'Git', 'Linux', 'Nginx', 'MongoDB'])

const homeRef = ref(null)
const heroRef = ref(null)
const particleCanvas = ref(null)
const glow = reactive({ x: -300, y: -300 })
const animatedStats = reactive({ articleCount: 0, totalViews: 0, categories: 0 })

/* ---------- 代码终端逐行展示 ---------- */
const codeLines = ref([])
const fullCode = [
  '<span class="tk-kw">const</span> <span class="tk-var">developer</span> = {',
  '  <span class="tk-prop">name</span>: <span class="tk-str">\'Brain\'</span>,',
  '  <span class="tk-prop">role</span>: <span class="tk-str">\'Full-Stack Engineer\'</span>,',
  '  <span class="tk-prop">stack</span>: [<span class="tk-str">\'Vue\'</span>, <span class="tk-str">\'Spring Boot\'</span>, <span class="tk-str">\'K8s\'</span>],',
  '  <span class="tk-prop">passion</span>: <span class="tk-num">Infinity</span>',
  '}',
  '',
  '<span class="tk-kw">while</span> (<span class="tk-var">alive</span>) {',
  '  developer.<span class="tk-fn">learn</span>()',
  '  developer.<span class="tk-fn">build</span>()',
  '  developer.<span class="tk-fn">share</span>()',
  '}'
]
let codeTimer = null
const revealCode = (i = 0) => {
  if (i >= fullCode.length) return
  codeLines.value.push(fullCode[i])
  codeTimer = setTimeout(() => revealCode(i + 1), 180)
}

/* ---------- 打字机 ---------- */
const titles = ['Brain', '全栈开发工程师', '技术博主', '终身学习者']
let titleIndex = 0
let charIndex = 0
let isDeleting = false
let typingTimer = null

const typeWriter = () => {
  const current = titles[titleIndex]
  if (isDeleting) {
    displayText.value = current.substring(0, charIndex - 1)
    charIndex--
  } else {
    displayText.value = current.substring(0, charIndex + 1)
    charIndex++
  }
  let speed = isDeleting ? 50 : 100
  if (!isDeleting && charIndex === current.length) {
    speed = 2000
    isDeleting = true
  } else if (isDeleting && charIndex === 0) {
    isDeleting = false
    titleIndex = (titleIndex + 1) % titles.length
    speed = 500
  }
  typingTimer = setTimeout(typeWriter, speed)
}

/* ---------- 数字 count-up 缓动 ---------- */
const countUp = (key, target, duration = 1600) => {
  const start = performance.now()
  const from = 0
  const step = (now) => {
    const p = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - p, 3) // easeOutCubic
    animatedStats[key] = Math.floor(from + (target - from) * eased)
    if (p < 1) requestAnimationFrame(step)
    else animatedStats[key] = target
  }
  requestAnimationFrame(step)
}

/* ---------- 鼠标跟随光晕 ---------- */
const onHeroMouseMove = (e) => {
  const rect = heroRef.value.getBoundingClientRect()
  glow.x = e.clientX - rect.left
  glow.y = e.clientY - rect.top
}

/* ---------- 文章卡片 3D Tilt ---------- */
const onCardTilt = (e) => {
  const card = e.currentTarget
  const rect = card.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const cx = rect.width / 2
  const cy = rect.height / 2
  const rotateX = ((y - cy) / cy) * -6
  const rotateY = ((x - cx) / cx) * 6
  card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`
  card.style.setProperty('--mx', `${x}px`)
  card.style.setProperty('--my', `${y}px`)
}
const onCardLeave = (e) => {
  e.currentTarget.style.transform = ''
}

/* ---------- 粒子网络 Canvas ---------- */
let animationId = null
let particles = []
const mouse = { x: -9999, y: -9999 }

const initParticles = () => {
  const canvas = particleCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const dpr = window.devicePixelRatio || 1

  const resize = () => {
    canvas.width = canvas.offsetWidth * dpr
    canvas.height = canvas.offsetHeight * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()

  const count = Math.min(90, Math.floor(canvas.offsetWidth / 16))
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.offsetWidth,
    y: Math.random() * canvas.offsetHeight,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.4,
    r: Math.random() * 1.6 + 0.8
  }))

  const W = () => canvas.offsetWidth
  const H = () => canvas.offsetHeight

  const draw = () => {
    ctx.clearRect(0, 0, W(), H())
    for (const p of particles) {
      p.x += p.vx
      p.y += p.vy
      if (p.x < 0 || p.x > W()) p.vx *= -1
      if (p.y < 0 || p.y > H()) p.vy *= -1

      // 鼠标吸引
      const dxm = mouse.x - p.x
      const dym = mouse.y - p.y
      const distM = Math.hypot(dxm, dym)
      if (distM < 140) {
        p.x += dxm * 0.012
        p.y += dym * 0.012
      }

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(124, 147, 255, 0.7)'
      ctx.fill()
    }

    // 连线
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (d < 120) {
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.strokeStyle = `rgba(102, 126, 234, ${0.18 * (1 - d / 120)})`
          ctx.lineWidth = 1
          ctx.stroke()
        }
      }
      // 与鼠标连线
      const a = particles[i]
      const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y)
      if (dm < 160) {
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(mouse.x, mouse.y)
        ctx.strokeStyle = `rgba(240, 147, 251, ${0.25 * (1 - dm / 160)})`
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
    animationId = requestAnimationFrame(draw)
  }
  draw()

  window.addEventListener('resize', resize)
  canvas._resize = resize
}

const onCanvasMouse = (e) => {
  const canvas = particleCanvas.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  mouse.x = e.clientX - rect.left
  mouse.y = e.clientY - rect.top
}

/* ---------- 滚动揭示 ---------- */
let observer = null
const initReveal = () => {
  observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible')
        observer.unobserve(entry.target)
      }
    })
  }, { threshold: 0.12 })
  document.querySelectorAll('.reveal, .article-card').forEach((el) => observer.observe(el))
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const startStatsAnimation = () => {
  countUp('articleCount', Number(stats.value.articleCount) || 0)
  countUp('totalViews', Number(stats.value.totalViews) || 0)
  countUp('categories', categories.value.length || 0)
}

onMounted(async () => {
  typeWriter()
  revealCode()
  initParticles()
  window.addEventListener('mousemove', onCanvasMouse)

  try {
    const [articleData, statsData, categoryData] = await Promise.all([
      articleApi.getList({ pageNum: 1, pageSize: 6 }),
      statsApi.get(),
      categoryApi.getList()
    ])
    articles.value = articleData?.records || []
    stats.value = statsData || {}
    categories.value = categoryData || []
  } catch (e) {
    console.log('Using demo data')
    articles.value = [
      { id: 1, title: 'Vue3 Composition API 深度解析', summary: '深入分析 Vue3 Composition API 的设计思想、核心概念和最佳实践', coverImage: 'https://picsum.photos/seed/vue3/800/400', category: '前端开发', tags: 'Vue3,前端', viewCount: 256, likeCount: 42, createTime: '2026-03-15 10:00:00' },
      { id: 2, title: 'Spring Boot 微服务架构实战', summary: '从零搭建基于 Spring Boot 的微服务架构，涵盖核心组件', coverImage: 'https://picsum.photos/seed/springboot/800/400', category: '后端开发', tags: 'Java,微服务', viewCount: 189, likeCount: 35, createTime: '2026-03-12 14:00:00' },
      { id: 3, title: 'Docker 容器化部署最佳实践', summary: '全面介绍 Docker 容器化部署的最佳实践，包括镜像优化', coverImage: 'https://picsum.photos/seed/docker/800/400', category: 'DevOps', tags: 'Docker,部署', viewCount: 312, likeCount: 56, createTime: '2026-03-10 09:00:00' },
      { id: 4, title: '深入理解 MySQL 索引优化', summary: '从 B+Tree 原理出发，深入分析 MySQL 索引的工作机制', coverImage: 'https://picsum.photos/seed/mysql/800/400', category: '后端开发', tags: 'MySQL,优化', viewCount: 278, likeCount: 48, createTime: '2026-03-08 16:00:00' },
      { id: 5, title: '用 TypeScript 构建类型安全的应用', summary: '介绍 TypeScript 的高级类型系统，帮助构建更健壮的应用', coverImage: 'https://picsum.photos/seed/typescript/800/400', category: '前端开发', tags: 'TypeScript,前端', viewCount: 195, likeCount: 38, createTime: '2026-03-05 11:00:00' },
      { id: 6, title: '程序员的自我修养：关于成长的思考', summary: '分享作为程序员的成长心得，包括技术学习方法与职业规划', coverImage: 'https://picsum.photos/seed/growth/800/400', category: '生活随笔', tags: '成长,思考', viewCount: 423, likeCount: 87, createTime: '2026-03-01 08:00:00' }
    ]
    stats.value = { articleCount: 6, totalViews: 1653 }
    categories.value = [{ name: '前端开发' }, { name: '后端开发' }, { name: 'DevOps' }, { name: '生活随笔' }]
  }

  startStatsAnimation()
  await nextTick()
  initReveal()
})

onUnmounted(() => {
  if (typingTimer) clearTimeout(typingTimer)
  if (codeTimer) clearTimeout(codeTimer)
  if (animationId) cancelAnimationFrame(animationId)
  if (observer) observer.disconnect()
  window.removeEventListener('mousemove', onCanvasMouse)
  const canvas = particleCanvas.value
  if (canvas && canvas._resize) window.removeEventListener('resize', canvas._resize)
})
</script>

<style scoped>
/* Hero Section */
.hero {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.particle-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.cursor-glow {
  position: absolute;
  width: 400px;
  height: 400px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.12) 0%, transparent 70%);
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 0;
  transition: opacity 0.3s;
}

.hero-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.hero-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  animation: float 8s ease-in-out infinite;
}

.orb-1 { width: 500px; height: 500px; background: rgba(102, 126, 234, 0.15); top: -100px; right: -100px; animation-delay: 0s; }
.orb-2 { width: 400px; height: 400px; background: rgba(118, 75, 162, 0.12); bottom: -50px; left: -100px; animation-delay: 2s; }
.orb-3 { width: 300px; height: 300px; background: rgba(240, 147, 251, 0.08); top: 40%; left: 50%; animation-delay: 4s; }

.hero-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(102, 126, 234, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(102, 126, 234, 0.03) 1px, transparent 1px);
  background-size: 60px 60px;
  mask-image: radial-gradient(ellipse 80% 60% at 50% 50%, black, transparent);
  -webkit-mask-image: radial-gradient(ellipse 80% 60% at 50% 50%, black, transparent);
}

.hero-content {
  position: relative;
  z-index: 1;
  padding-top: 80px;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: center;
  gap: 48px;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  background: rgba(102, 126, 234, 0.1);
  border: 1px solid rgba(102, 126, 234, 0.2);
  border-radius: 50px;
  font-size: 0.9rem;
  color: var(--primary-light);
  margin-bottom: 32px;
  animation: fadeInUp 0.6s ease;
}

.badge-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 8px #4ade80;
  animation: pulse 1.6s ease-in-out infinite;
}

.hero-title {
  font-size: 3.5rem;
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 24px;
  animation: fadeInUp 0.6s ease 0.1s both;
}

.hero-title .line { display: block; }
.hero-title .highlight { margin-top: 8px; }
.typed-text { font-size: 4rem; }

.gradient-flow {
  background: linear-gradient(90deg, #667eea, #764ba2, #f093fb, #4facfe, #667eea);
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: gradientMove 6s linear infinite;
}

.cursor {
  display: inline-block;
  color: var(--primary);
  animation: pulse 1s step-end infinite;
  font-weight: 300;
  margin-left: 2px;
}

.hero-desc {
  font-size: 1.2rem;
  color: var(--text-secondary);
  line-height: 1.8;
  margin-bottom: 40px;
  animation: fadeInUp 0.6s ease 0.2s both;
}

.hero-actions {
  display: flex;
  gap: 16px;
  margin-bottom: 60px;
  animation: fadeInUp 0.6s ease 0.3s both;
}

.btn-magnetic::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  transform: translateX(-100%);
  transition: transform 0.6s;
}
.btn-magnetic:hover::before { transform: translateX(100%); }

.hero-stats {
  display: flex;
  align-items: center;
  gap: 32px;
  padding: 24px 32px;
  background: var(--bg-glass);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  width: fit-content;
  animation: fadeInUp 0.6s ease 0.4s both;
}

.stat-item { display: flex; flex-direction: column; align-items: center; gap: 4px; }

.stat-number {
  font-size: 1.8rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  background: var(--gradient-primary);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.stat-label { font-size: 0.85rem; color: var(--text-muted); }
.stat-divider { width: 1px; height: 40px; background: var(--border); }

/* 代码终端 */
.hero-right {
  animation: fadeInUp 0.8s ease 0.3s both;
}

.code-terminal {
  background: rgba(13, 13, 30, 0.85);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-lg), 0 0 60px rgba(102, 126, 234, 0.12);
  transform: perspective(1000px) rotateY(-6deg) rotateX(2deg);
  transition: var(--transition-slow);
}
.code-terminal:hover {
  transform: perspective(1000px) rotateY(0deg) rotateX(0deg);
}

.terminal-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid var(--border);
}

.terminal-dots { display: flex; gap: 7px; }
.dot { width: 12px; height: 12px; border-radius: 50%; }
.dot-red { background: #ff5f56; }
.dot-yellow { background: #ffbd2e; }
.dot-green { background: #27c93f; }

.terminal-title {
  font-size: 0.8rem;
  color: var(--text-muted);
  font-family: 'SF Mono', 'Fira Code', monospace;
}

.terminal-body {
  padding: 20px;
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 0.9rem;
  line-height: 1.8;
  min-height: 280px;
}

.terminal-body pre { margin: 0; }
.terminal-body code { display: block; }

.code-line {
  display: block;
  white-space: pre;
  animation: codeLineIn 0.3s ease both;
}

@keyframes codeLineIn {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}

.terminal-body :deep(.tk-kw) { color: #c678dd; }
.terminal-body :deep(.tk-var) { color: #e06c75; }
.terminal-body :deep(.tk-prop) { color: #61afef; }
.terminal-body :deep(.tk-str) { color: #98c379; }
.terminal-body :deep(.tk-num) { color: #d19a66; }
.terminal-body :deep(.tk-fn) { color: #61dafb; }
.terminal-body code { color: #abb2bf; }

/* 滚动指示器 */
.scroll-indicator {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  z-index: 1;
  animation: fadeIn 1s ease 1s both;
}

.scroll-text { font-size: 0.75rem; color: var(--text-muted); letter-spacing: 1px; }

.scroll-mouse {
  width: 24px;
  height: 38px;
  border: 2px solid var(--border-hover);
  border-radius: 12px;
  display: flex;
  justify-content: center;
  padding-top: 6px;
}

.scroll-wheel {
  width: 3px;
  height: 8px;
  background: var(--primary-light);
  border-radius: 2px;
  animation: scrollWheel 1.6s ease-in-out infinite;
}

@keyframes scrollWheel {
  0% { opacity: 0; transform: translateY(0); }
  30% { opacity: 1; }
  100% { opacity: 0; transform: translateY(12px); }
}

/* Section */
.section { padding: 80px 0; }

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 48px;
}

.section-title { font-size: 2.2rem; font-weight: 800; margin-bottom: 8px; }
.section-desc { color: var(--text-secondary); font-size: 1rem; }
.view-all { padding: 10px 20px; font-size: 0.85rem; }

/* 滚动揭示 */
.reveal {
  opacity: 0;
  transform: translateY(40px);
  transition: opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1), transform 0.7s cubic-bezier(0.4, 0, 0.2, 1);
}
.reveal.visible { opacity: 1; transform: translateY(0); }

/* Articles Grid */
.articles-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 28px;
}

.article-card {
  position: relative;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  overflow: hidden;
  cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 0.2s ease, border-color 0.3s, box-shadow 0.3s, opacity 0.7s;
  opacity: 0;
}

.article-card.visible { opacity: 1; }

.article-card:hover {
  border-color: var(--border-hover);
  box-shadow: var(--shadow-glow);
}

.article-card:hover .card-image img { transform: scale(1.08); }

/* 卡片跟随鼠标的光斑 */
.card-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle 180px at var(--mx, 50%) var(--my, 50%), rgba(124, 147, 255, 0.12), transparent 60%);
  opacity: 0;
  transition: opacity 0.3s;
  pointer-events: none;
  z-index: 2;
}
.article-card:hover .card-glow { opacity: 1; }

.card-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(102, 126, 234, 0.06), transparent);
  transition: 0.6s;
  opacity: 0;
  pointer-events: none;
}

.article-card:hover .card-shine { left: 100%; opacity: 1; }

.card-image { position: relative; height: 200px; overflow: hidden; }
.card-image img { width: 100%; height: 100%; object-fit: cover; transition: var(--transition-slow); }

.card-overlay { position: absolute; top: 12px; left: 12px; }

.card-category {
  padding: 5px 14px;
  background: rgba(10, 10, 26, 0.7);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  font-size: 0.75rem;
  color: var(--primary-light);
  border: 1px solid rgba(102, 126, 234, 0.3);
}

.card-body { padding: 20px; }

.card-title {
  font-size: 1.15rem;
  font-weight: 700;
  margin-bottom: 10px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-summary {
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 16px;
}

.card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.meta-left, .meta-right { display: flex; align-items: center; gap: 12px; }
.meta-item { display: flex; align-items: center; gap: 4px; }

/* Skills Marquee */
.skills-section { padding-top: 40px; }

.skills-marquee {
  margin-top: 40px;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent, black 10%, black 90%, transparent);
  -webkit-mask-image: linear-gradient(90deg, transparent, black 10%, black 90%, transparent);
}

.marquee-track {
  display: flex;
  gap: 16px;
  animation: marquee 30s linear infinite;
  width: max-content;
}

.skill-chip {
  padding: 10px 24px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  font-size: 0.9rem;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: var(--transition);
}

.skill-chip:hover {
  border-color: var(--primary);
  color: var(--primary-light);
  background: rgba(102, 126, 234, 0.08);
  transform: translateY(-3px);
}

@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

/* 响应式 */
@media (max-width: 1024px) {
  .hero-content { grid-template-columns: 1fr; }
  .hero-right { display: none; }
  .articles-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 768px) {
  .hero-title { font-size: 2.2rem; }
  .typed-text { font-size: 2.5rem; }
  .hero-stats { flex-wrap: wrap; gap: 20px; }
  .articles-grid { grid-template-columns: 1fr; }
  .section-header { flex-direction: column; gap: 16px; align-items: flex-start; }
}
</style>
