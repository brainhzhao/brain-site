<template>
  <div class="articles-page">
    <div class="page-header">
      <div class="container">
        <h1 class="page-title">
          <span class="gradient-text">全部文章</span>
        </h1>
        <p class="page-desc">探索技术世界，记录成长轨迹</p>
      </div>
    </div>

    <div class="container">
      <!-- 筛选栏 -->
      <div class="filter-bar">
        <div class="search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            v-model="keyword"
            type="text"
            placeholder="搜索文章..."
            @input="handleSearch"
          />
        </div>
        <div class="category-filter">
          <button
            class="filter-btn"
            :class="{ active: !selectedCategory }"
            @click="selectCategory('')"
          >全部</button>
          <button
            v-for="cat in categories"
            :key="cat.name"
            class="filter-btn"
            :class="{ active: selectedCategory === cat.name }"
            @click="selectCategory(cat.name)"
          >{{ cat.name }}</button>
        </div>
      </div>

      <!-- 文章列表 -->
      <div class="article-list">
        <article
          v-for="(article, index) in articles"
          :key="article.id"
          class="article-row"
          :style="{ animationDelay: `${index * 0.08}s` }"
          @click="$router.push(`/article/${article.id}`)"
        >
          <div class="row-image">
            <img :src="article.coverImage || `https://picsum.photos/seed/${article.id}/400/250`" :alt="article.title" />
          </div>
          <div class="row-content">
            <div class="row-top">
              <span class="row-category">{{ article.category }}</span>
              <span class="row-date">{{ formatDate(article.createTime) }}</span>
            </div>
            <h3 class="row-title">{{ article.title }}</h3>
            <p class="row-summary">{{ article.summary }}</p>
            <div class="row-tags">
              <span v-for="tag in (article.tags || '').split(',').filter(t => t.trim())" :key="tag" class="tag">{{ tag.trim() }}</span>
            </div>
            <div class="row-stats">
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
          <div class="row-arrow">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </div>
        </article>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="pagination">
        <button
          class="page-btn"
          :disabled="currentPage === 1"
          @click="changePage(currentPage - 1)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <button
          v-for="page in visiblePages"
          :key="page"
          class="page-btn"
          :class="{ active: page === currentPage }"
          @click="changePage(page)"
        >{{ page }}</button>
        <button
          class="page-btn"
          :disabled="currentPage === totalPages"
          @click="changePage(currentPage + 1)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      </div>

      <!-- 空状态 -->
      <div v-if="articles.length === 0 && !loading" class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
        </svg>
        <p>暂无文章</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { articleApi, categoryApi } from '../api'

const articles = ref([])
const categories = ref([])
const keyword = ref('')
const selectedCategory = ref('')
const currentPage = ref(1)
const total = ref(0)
const pageSize = 8
const loading = ref(false)
let searchTimer = null

const totalPages = computed(() => Math.ceil(total.value / pageSize))

const visiblePages = computed(() => {
  const pages = []
  const start = Math.max(1, currentPage.value - 2)
  const end = Math.min(totalPages.value, start + 4)
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})

const fetchArticles = async () => {
  loading.value = true
  try {
    const data = await articleApi.getList({
      pageNum: currentPage.value,
      pageSize,
      keyword: keyword.value,
      category: selectedCategory.value
    })
    articles.value = data?.records || []
    total.value = data?.total || 0
  } catch {
    // demo data
    articles.value = [
      { id: 1, title: 'Vue3 Composition API 深度解析', summary: '深入分析 Vue3 Composition API 的设计思想、核心概念和最佳实践', coverImage: 'https://picsum.photos/seed/vue3/400/250', category: '前端开发', tags: 'Vue3,Composition API,前端', viewCount: 256, likeCount: 42, createTime: '2026-03-15 10:00:00' },
      { id: 2, title: 'Spring Boot 微服务架构实战', summary: '从零搭建基于 Spring Boot 的微服务架构，涵盖核心组件', coverImage: 'https://picsum.photos/seed/springboot/400/250', category: '后端开发', tags: 'Spring Boot,微服务,Java', viewCount: 189, likeCount: 35, createTime: '2026-03-12 14:00:00' },
      { id: 3, title: 'Docker 容器化部署最佳实践', summary: '全面介绍 Docker 容器化部署的最佳实践', coverImage: 'https://picsum.photos/seed/docker/400/250', category: 'DevOps', tags: 'Docker,容器化,部署', viewCount: 312, likeCount: 56, createTime: '2026-03-10 09:00:00' },
      { id: 4, title: '深入理解 MySQL 索引优化', summary: '从 B+Tree 原理出发，深入分析 MySQL 索引的工作机制', coverImage: 'https://picsum.photos/seed/mysql/400/250', category: '后端开发', tags: 'MySQL,索引,性能优化', viewCount: 278, likeCount: 48, createTime: '2026-03-08 16:00:00' },
      { id: 5, title: '用 TypeScript 构建类型安全的应用', summary: '介绍 TypeScript 的高级类型系统', coverImage: 'https://picsum.photos/seed/typescript/400/250', category: '前端开发', tags: 'TypeScript,类型系统,前端', viewCount: 195, likeCount: 38, createTime: '2026-03-05 11:00:00' },
      { id: 6, title: '程序员的自我修养', summary: '分享作为程序员的成长心得', coverImage: 'https://picsum.photos/seed/growth/400/250', category: '生活随笔', tags: '成长,思考,程序员', viewCount: 423, likeCount: 87, createTime: '2026-03-01 08:00:00' }
    ]
    total.value = 6
  }
  loading.value = false
}

const handleSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    fetchArticles()
  }, 300)
}

const selectCategory = (cat) => {
  selectedCategory.value = cat
  currentPage.value = 1
  fetchArticles()
}

const changePage = (page) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  fetchArticles()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

onMounted(async () => {
  await fetchArticles()
  try {
    categories.value = await categoryApi.getList() || []
  } catch {
    categories.value = [
      { name: '技术笔记' }, { name: '前端开发' }, { name: '后端开发' },
      { name: 'DevOps' }, { name: '生活随笔' }
    ]
  }
})
</script>

<style scoped>
.page-header {
  padding: 140px 0 60px;
  text-align: center;
  position: relative;
}

.page-header::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  height: 200px;
  background: radial-gradient(ellipse, rgba(102, 126, 234, 0.08) 0%, transparent 70%);
  pointer-events: none;
}

.page-title {
  font-size: 2.8rem;
  font-weight: 800;
  margin-bottom: 12px;
}

.page-desc {
  font-size: 1.1rem;
  color: var(--text-secondary);
}

/* Filter */
.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 40px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  transition: var(--transition);
  color: var(--text-muted);
}

.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.search-box input {
  flex: 1;
  background: none;
  border: none;
  outline: none;
  color: var(--text-primary);
  font-size: 0.95rem;
  font-family: inherit;
}

.search-box input::placeholder {
  color: var(--text-muted);
}

.category-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-btn {
  padding: 8px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  color: var(--text-secondary);
  font-size: 0.85rem;
  cursor: pointer;
  transition: var(--transition);
  font-family: inherit;
}

.filter-btn:hover {
  border-color: var(--border-hover);
  color: var(--text-primary);
}

.filter-btn.active {
  background: rgba(102, 126, 234, 0.12);
  border-color: var(--primary);
  color: var(--primary-light);
}

/* Article Row */
.article-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.article-row {
  display: flex;
  gap: 24px;
  padding: 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: var(--transition);
  animation: fadeInUp 0.5s ease both;
  align-items: center;
}

.article-row:hover {
  transform: translateX(8px);
  border-color: var(--border-hover);
  box-shadow: var(--shadow-glow);
}

.row-image {
  flex-shrink: 0;
  width: 220px;
  height: 150px;
  border-radius: var(--radius-md);
  overflow: hidden;
}

.row-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: var(--transition-slow);
}

.article-row:hover .row-image img {
  transform: scale(1.05);
}

.row-content {
  flex: 1;
  min-width: 0;
}

.row-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.row-category {
  padding: 3px 12px;
  background: rgba(102, 126, 234, 0.1);
  border: 1px solid rgba(102, 126, 234, 0.2);
  border-radius: 20px;
  font-size: 0.75rem;
  color: var(--primary-light);
}

.row-date {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.row-title {
  font-size: 1.2rem;
  font-weight: 700;
  margin-bottom: 8px;
  line-height: 1.4;
}

.row-summary {
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 12px;
}

.row-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.row-stats {
  display: flex;
  gap: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.row-arrow {
  flex-shrink: 0;
  color: var(--text-muted);
  transition: var(--transition);
}

.article-row:hover .row-arrow {
  color: var(--primary);
  transform: translateX(4px);
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 48px;
}

.page-btn {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 0.9rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition);
  font-family: inherit;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary-light);
}

.page-btn.active {
  background: var(--gradient-primary);
  border-color: transparent;
  color: white;
}

.page-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* Empty */
.empty-state {
  text-align: center;
  padding: 80px 0;
  color: var(--text-muted);
}

.empty-state svg {
  margin-bottom: 16px;
  opacity: 0.3;
}

@media (max-width: 768px) {
  .article-row {
    flex-direction: column;
    gap: 16px;
  }
  .row-image {
    width: 100%;
    height: 180px;
  }
  .row-arrow { display: none; }
  .page-title { font-size: 2rem; }
}
</style>
