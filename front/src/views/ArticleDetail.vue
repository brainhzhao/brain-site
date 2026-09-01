<template>
  <div class="article-detail">
    <div class="container">
      <!-- 返回按钮 -->
      <button class="back-btn" @click="$router.back()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        返回
      </button>

      <article v-if="article" class="detail-content fade-in-up">
        <!-- 封面图 -->
        <div class="detail-cover" v-if="article.coverImage">
          <img :src="article.coverImage" :alt="article.title" />
          <div class="cover-overlay"></div>
        </div>

        <!-- 文章头部 -->
        <header class="detail-header">
          <div class="detail-meta-top">
            <span class="detail-category">{{ article.category }}</span>
            <span class="detail-date">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              {{ formatDate(article.createTime) }}
            </span>
          </div>
          <h1 class="detail-title">{{ article.title }}</h1>
          <p class="detail-summary" v-if="article.summary">{{ article.summary }}</p>
          <div class="detail-stats">
            <span class="stat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              {{ article.viewCount }} 次浏览
            </span>
            <span class="stat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
              {{ article.likeCount }} 个赞
            </span>
          </div>
          <div class="detail-tags" v-if="article.tags">
            <span v-for="tag in article.tags.split(',')" :key="tag" class="tag">{{ tag.trim() }}</span>
          </div>
        </header>

        <!-- 文章正文 -->
        <div class="markdown-body" v-html="renderedContent"></div>

        <!-- 互动区域 -->
        <div class="detail-actions">
          <button class="like-btn" :class="{ liked }" @click="handleLike">
            <svg width="20" height="20" viewBox="0 0 24 24" :fill="liked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
            {{ liked ? '已点赞' : '点赞' }}
          </button>
        </div>
      </article>

      <!-- Loading 骨架屏 -->
      <div v-else class="detail-skeleton">
        <div class="sk sk-cover"></div>
        <div class="sk sk-meta"></div>
        <div class="sk sk-title"></div>
        <div class="sk sk-title sk-title-short"></div>
        <div class="sk sk-summary"></div>
        <div class="sk-lines">
          <div class="sk sk-line" v-for="n in 7" :key="n" :style="{ width: skWidth(n) }"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { marked } from 'marked'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'
import { articleApi } from '../api'

const route = useRoute()
const article = ref(null)
const liked = ref(false)

// 配置 marked —— marked v12 已移除 highlight 选项，改用自定义 renderer
const renderer = new marked.Renderer()
renderer.code = (code, infostring) => {
  // 兼容 marked v13+ 传入 token 对象的写法
  let text = code
  let lang = infostring
  if (code && typeof code === 'object') {
    text = code.text
    lang = code.lang
  }
  const language = lang && hljs.getLanguage(lang) ? lang : null
  const highlighted = language
    ? hljs.highlight(text, { language }).value
    : hljs.highlightAuto(text).value
  return `<pre><code class="hljs ${language ? 'language-' + language : ''}">${highlighted}</code></pre>`
}

marked.setOptions({ renderer, breaks: true, gfm: true })

const renderedContent = computed(() => {
  if (!article.value?.content) return ''
  return marked(article.value.content)
})

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

const skWidth = (n) => ['100%', '94%', '88%', '97%', '82%', '91%', '60%'][(n - 1) % 7]

const loadArticle = async (id) => {
  article.value = null
  liked.value = false
  const start = Date.now()
  let result
  try {
    result = await articleApi.getDetail(id)
  } catch {
    // Demo
    const demoArticles = {
      1: { id: 1, title: 'Vue3 Composition API 深度解析', summary: '深入分析 Vue3 Composition API 的设计思想、核心概念和最佳实践', content: '# Vue3 Composition API 深度解析\n\n## 前言\n\nVue3 引入了 Composition API，这是一种全新的组件逻辑组织方式。\n\n## 核心概念\n\n### ref 和 reactive\n\n```javascript\nimport { ref, reactive } from "vue"\nconst count = ref(0)\nconst state = reactive({ name: "Brain" })\n```\n\n### computed\n\n```javascript\nconst double = computed(() => count.value * 2)\n```\n\n## 总结\n\nComposition API 让代码更灵活，逻辑复用更优雅。', coverImage: 'https://picsum.photos/seed/vue3/800/400', category: '前端开发', tags: 'Vue3,Composition API,前端', viewCount: 256, likeCount: 42, createTime: '2026-03-15 10:00:00' },
      2: { id: 2, title: 'Spring Boot 微服务架构实战', summary: '从零搭建微服务架构', content: '# Spring Boot 微服务架构实战\n\n## 架构概览\n\n微服务架构是当前主流的分布式系统架构。\n\n```yaml\nspring:\n  cloud:\n    nacos:\n      discovery:\n        server-addr: localhost:8848\n```\n\n## 总结\n\n选择合适的场景才是关键。', coverImage: 'https://picsum.photos/seed/springboot/800/400', category: '后端开发', tags: 'Spring Boot,微服务,Java', viewCount: 189, likeCount: 35, createTime: '2026-03-12 14:00:00' }
    }
    result = demoArticles[id] || demoArticles[1]
  }
  // 保证骨架屏至少展示 350ms，避免接口过快导致一闪而过的生硬感
  const elapsed = Date.now() - start
  if (elapsed < 350) await new Promise((r) => setTimeout(r, 350 - elapsed))
  article.value = result
  window.scrollTo({ top: 0 })
}

const handleLike = async () => {
  if (liked.value || !article.value) return
  try {
    await articleApi.like(article.value.id)
  } catch {}
  liked.value = true
  article.value.likeCount++
}

onMounted(() => loadArticle(route.params.id))

watch(() => route.params.id, (id) => {
  if (id) loadArticle(id)
})
</script>

<style scoped>
.article-detail {
  padding-top: 100px;
  padding-bottom: 60px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  color: var(--text-secondary);
  font-size: 0.9rem;
  cursor: pointer;
  transition: var(--transition);
  margin-bottom: 32px;
  font-family: inherit;
}

.back-btn:hover {
  border-color: var(--primary);
  color: var(--primary-light);
  transform: translateX(-4px);
}

.detail-content {
  max-width: 800px;
  margin: 0 auto;
}

.detail-cover {
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  margin-bottom: 40px;
  aspect-ratio: 2/1;
}

.detail-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(transparent, var(--bg-primary));
}

.detail-header {
  margin-bottom: 48px;
}

.detail-meta-top {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-category {
  padding: 5px 16px;
  background: rgba(102, 126, 234, 0.12);
  border: 1px solid rgba(102, 126, 234, 0.3);
  border-radius: 20px;
  font-size: 0.8rem;
  color: var(--primary-light);
}

.detail-date {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.detail-title {
  font-size: 2.4rem;
  font-weight: 800;
  line-height: 1.3;
  margin-bottom: 16px;
}

.detail-summary {
  font-size: 1.1rem;
  color: var(--text-secondary);
  line-height: 1.8;
  margin-bottom: 20px;
}

.detail-stats {
  display: flex;
  gap: 20px;
  margin-bottom: 16px;
}

.stat {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Markdown Body */
.markdown-body {
  line-height: 1.9;
  font-size: 1rem;
  color: var(--text-primary);
}

.markdown-body :deep(h1) {
  font-size: 1.8rem;
  font-weight: 800;
  margin: 48px 0 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.markdown-body :deep(h2) {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 40px 0 16px;
  padding-left: 12px;
  border-left: 3px solid var(--primary);
}

.markdown-body :deep(h3) {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 32px 0 12px;
  color: var(--primary-light);
}

.markdown-body :deep(p) {
  margin-bottom: 16px;
}

.markdown-body :deep(pre) {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px;
  overflow-x: auto;
  margin: 20px 0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.9rem;
  line-height: 1.6;
}

.markdown-body :deep(code) {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.9em;
}

.markdown-body :deep(:not(pre) > code) {
  background: rgba(102, 126, 234, 0.12);
  padding: 2px 8px;
  border-radius: 4px;
  color: var(--primary-light);
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 24px;
  margin-bottom: 16px;
}

.markdown-body :deep(li) {
  margin-bottom: 8px;
  list-style: disc;
}

.markdown-body :deep(ol li) {
  list-style: decimal;
}

.markdown-body :deep(blockquote) {
  border-left: 3px solid var(--primary);
  padding: 12px 20px;
  margin: 20px 0;
  background: rgba(102, 126, 234, 0.05);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--text-secondary);
}

.markdown-body :deep(strong) {
  color: var(--text-primary);
  font-weight: 700;
}

.markdown-body :deep(a) {
  color: var(--primary-light);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.markdown-body :deep(hr) {
  border: none;
  height: 1px;
  background: var(--border);
  margin: 32px 0;
}

/* Actions */
.detail-actions {
  margin-top: 60px;
  padding-top: 32px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: center;
}

.like-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 36px;
  border-radius: var(--radius-xl);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-family: inherit;
}

.like-btn:hover {
  border-color: #f5576c;
  color: #f5576c;
  box-shadow: 0 4px 20px rgba(245, 87, 108, 0.2);
}

.like-btn.liked {
  background: linear-gradient(135deg, #f5576c, #ff6b81);
  border-color: transparent;
  color: white;
  box-shadow: 0 4px 20px rgba(245, 87, 108, 0.4);
}

/* Loading 骨架屏 */
.detail-skeleton {
  max-width: 800px;
  margin: 0 auto;
}

.sk {
  background: linear-gradient(90deg, var(--bg-card) 25%, var(--bg-card-hover) 37%, var(--bg-card) 63%);
  background-size: 400% 100%;
  animation: shimmer 1.4s ease infinite;
  border-radius: var(--radius-sm);
}

.sk-cover {
  width: 100%;
  aspect-ratio: 2 / 1;
  border-radius: var(--radius-lg);
  margin-bottom: 40px;
}

.sk-meta {
  width: 200px;
  height: 24px;
  margin-bottom: 24px;
}

.sk-title {
  height: 36px;
  margin-bottom: 14px;
}

.sk-title-short {
  width: 55%;
  margin-bottom: 28px;
}

.sk-summary {
  height: 20px;
  width: 80%;
  margin-bottom: 44px;
}

.sk-lines {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sk-line {
  height: 16px;
}

@media (max-width: 768px) {
  .detail-title { font-size: 1.6rem; }
  .article-detail { padding-top: 80px; }
}
</style>
