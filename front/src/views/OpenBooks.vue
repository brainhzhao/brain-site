<template>
  <div class="open-books-page">
    <header class="page-header">
      <div class="container">
        <h1 class="page-title">
          <span class="gradient-text">全网电子书</span>
        </h1>
        <p class="page-desc">聚合搜索 Project Gutenberg、书格等开放电子书资源，公版书可直接下载</p>
      </div>
    </header>

    <section class="container">
      <form class="search-panel" @submit.prevent="search(1)">
        <div class="search-box">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            v-model="keyword"
            type="search"
            placeholder="输入书名 / 作者，例如：论语、红楼梦、Pride and Prejudice"
            aria-label="搜索电子书"
          />
          <button type="button" class="clear-btn" v-if="keyword" @click="clearSearch">清空</button>
        </div>
        <button class="btn btn-primary search-btn" :disabled="loading || !keyword.trim()">
          {{ loading ? '搜索中...' : '搜索' }}
        </button>
      </form>

      <div class="source-note">
        <span class="dot"></span>
        聚合 Project Gutenberg（英文公版，EPUB / Kindle）、书格（中文古籍公版，PDF）与 GitHub（开放电子书 / 文本仓库）等开放资源；本站仅索引，不代理、不存储文件。
      </div>

      <div v-if="error" class="state error">{{ error }}</div>

      <template v-if="books.length">
        <div class="result-meta">
          共找到 {{ total }} 本 · 第 {{ page }} / {{ totalPages }} 页
          <span v-if="sourceCounts" class="source-counts">（{{ sourceCounts }}）</span>
        </div>
        <div class="books-grid">
          <article v-for="(book, index) in books" :key="book.id + '-' + index" class="book-card">
            <div class="cover">
              <img v-if="book.coverUrl" :src="book.coverUrl" :alt="book.title" loading="lazy" @error="onCoverError($event)" />
              <div v-else class="cover-fallback">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                </svg>
                <span>{{ book.title }}</span>
              </div>
              <span class="access" :class="book.access">{{ accessText(book) }}</span>
            </div>
            <div class="content">
              <div class="meta-row">
                <span class="source-badge">{{ book.sourceName || '开放书库' }}</span>
                <span v-if="book.format" class="format-badge">{{ book.format }}</span>
              </div>
              <h3>{{ book.title }}</h3>
              <p class="author">{{ book.author || '未知作者' }}</p>
              <p class="year" v-if="book.year">{{ book.year }} 年首次出版</p>
              <div class="actions">
                <button
                  v-if="book.downloadable"
                  class="btn small primary"
                  :disabled="loadingId === book.id"
                  @click="loadFiles(book)"
                >
                  {{ loadingId === book.id ? '获取中...' : '下载' }}
                </button>
                <a :href="book.detailUrl" target="_blank" rel="noopener noreferrer" class="btn small ghost">详情</a>
              </div>
            </div>
          </article>
        </div>

        <div class="pagination" v-if="totalPages > 1">
          <button class="page-btn" :disabled="page <= 1" @click="search(page - 1)">上一页</button>
          <button class="page-btn" :disabled="page >= totalPages" @click="search(page + 1)">下一页</button>
        </div>
      </template>

      <div v-else-if="!loading && searched && !error" class="state empty">
        没有找到相关资源，试试其他书名或作者关键词。
      </div>

      <div v-else-if="!searched && !error" class="suggestions">
        <p>试试这些关键词：</p>
        <div class="tags">
          <button
            v-for="item in suggestions"
            :key="item"
            class="tag"
            @click="useSuggestion(item)"
          >{{ item }}</button>
        </div>
      </div>
    </section>

    <div v-if="fileDialog.visible" class="dialog-mask" @click.self="closeDialog">
      <div class="dialog">
        <div class="dialog-head">
          <div>
            <h3>{{ fileDialog.title }}</h3>
            <p>{{ fileDialog.author }}</p>
          </div>
          <button class="close" @click="closeDialog" aria-label="关闭">×</button>
        </div>
        <div class="dialog-body">
          <a
            v-for="file in fileDialog.files"
            :key="file.url"
            :href="file.url"
            class="file-row"
            :download="file.name"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="file-type">{{ file.type }}</span>
            <span class="file-name">{{ file.name }}</span>
            <span class="file-size">{{ formatSize(file.size) }}</span>
            <span class="file-download">下载</span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { openBookApi } from '../api'

const keyword = ref('')
const books = ref([])
const total = ref(0)
const gutenbergTotal = ref(0)
const shugeTotal = ref(0)
const githubTotal = ref(0)
const page = ref(1)
const limit = 20
const loading = ref(false)
const loadingId = ref('')
const searched = ref(false)
const error = ref('')
const suggestions = ['论语', '红楼梦', '西游记', 'Pride and Prejudice', 'Sherlock Holmes']
const fileDialog = reactive({ visible: false, title: '', author: '', files: [] })

const totalPages = ref(1)
const sourceCounts = computed(() => {
  if (!gutenbergTotal.value && !shugeTotal.value && !githubTotal.value) return ''
  return `书格 ${shugeTotal.value} · Gutenberg ${gutenbergTotal.value} · GitHub ${githubTotal.value}`
})

const search = async (targetPage = 1) => {
  if (!keyword.value.trim()) return
  loading.value = true
  error.value = ''
  try {
    const data = await openBookApi.search(keyword.value.trim(), targetPage, limit)
    books.value = data?.books || []
    total.value = data?.total || 0
    gutenbergTotal.value = data?.gutenbergTotal || 0
    shugeTotal.value = data?.shugeTotal || 0
    githubTotal.value = data?.githubTotal || 0
    page.value = data?.page || targetPage
    totalPages.value = data?.totalPages || Math.max(1, Math.ceil(total.value / limit))
    searched.value = true
  } catch (e) {
    books.value = []
    total.value = 0
    gutenbergTotal.value = 0
    shugeTotal.value = 0
    githubTotal.value = 0
    totalPages.value = 1
    error.value = e?.message || '搜索失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

const loadFiles = async (book) => {
  if (!book.identifier) return
  loadingId.value = book.id
  error.value = ''
  try {
    const data = await openBookApi.files(book.identifier)
    fileDialog.visible = true
    fileDialog.title = book.title
    fileDialog.author = book.author || '未知作者'
    fileDialog.files = data?.downloads || []
  } catch (e) {
    error.value = e?.message || '暂无开放下载文件'
  } finally {
    loadingId.value = ''
  }
}

const closeDialog = () => {
  fileDialog.visible = false
  fileDialog.files = []
}

const useSuggestion = (text) => {
  keyword.value = text
  search(1)
}

const clearSearch = () => {
  keyword.value = ''
  books.value = []
  total.value = 0
  searched.value = false
  error.value = ''
}

const onCoverError = (event) => {
  event.target.style.display = 'none'
}

const accessText = (book) => book.downloadable ? '公版可下载' : (book.access === 'borrowable' ? '可借阅' : '暂无全文')

const formatSize = (size) => {
  if (!size) return ''
  if (size > 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  return `${Math.ceil(size / 1024)} KB`
}
</script>

<style scoped>
.open-books-page {
  min-height: 100vh;
  padding-bottom: 100px;
}

.page-header {
  padding: 140px 0 40px;
  text-align: center;
}

.page-title {
  font-size: 2.8rem;
  margin-bottom: 12px;
}

.page-desc {
  color: var(--text-secondary);
}

.search-panel {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  margin-bottom: 16px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 66px 0 18px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background: rgba(17, 17, 40, 0.9);
  transition: var(--transition);
}

.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: var(--shadow-glow);
}

.search-box input {
  flex: 1;
  height: 56px;
  border: none;
  outline: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 1rem;
}

.clear-btn {
  position: absolute;
  right: 14px;
  padding: 4px 10px;
  border: none;
  border-radius: 999px;
  background: rgba(102, 126, 234, 0.12);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.75rem;
}

.search-btn {
  height: 56px;
  padding: 0 28px;
}

.source-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 28px;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  color: var(--text-muted);
  font-size: 0.85rem;
  background: rgba(17, 17, 40, 0.55);
}

.source-note .dot {
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 50%;
  background: var(--gradient-glow);
}

.source-note strong { color: var(--text-secondary); }

.result-meta {
  margin-bottom: 16px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 20px;
}

.book-card {
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: rgba(17, 17, 40, 0.72);
  transition: var(--transition);
}

.book-card:hover {
  transform: translateY(-4px);
  border-color: var(--border-hover);
  background: var(--bg-card-hover);
  box-shadow: var(--shadow-md);
}

.cover {
  position: relative;
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: #0d0d22;
}

.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-fallback {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.access {
  position: absolute;
  left: 8px;
  top: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.68rem;
  background: rgba(10, 10, 26, 0.85);
  border: 1px solid var(--border);
  color: var(--text-secondary);
}

.access.public {
  color: #6ee7b7;
  border-color: rgba(110, 231, 183, 0.35);
}

.content h3 {
  margin: 12px 0 6px;
  font-size: 1.05rem;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.author,
.year {
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.year { color: var(--text-muted); }

.actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}

.btn.small {
  height: 36px;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  font-size: 0.82rem;
}

.btn.primary {
  background: var(--gradient-primary);
  color: #fff;
  border: none;
}

.btn.ghost {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-primary);
}

.btn.ghost:hover {
  border-color: var(--primary);
  color: var(--primary-light);
}

.pagination {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 32px;
}

.page-btn {
  padding: 9px 18px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
}

.page-btn:not(:disabled):hover {
  border-color: var(--primary);
  color: var(--primary-light);
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.state,
.suggestions {
  padding: 28px;
  border-radius: var(--radius-lg);
  border: 1px dashed var(--border);
  text-align: center;
  color: var(--text-secondary);
}

.state.error { color: #ff8fa3; }

.suggestions p { margin-bottom: 14px; }

.tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.tag { cursor: pointer; }

.dialog-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(5, 5, 15, 0.72);
  backdrop-filter: blur(8px);
}

.dialog {
  width: min(680px, 100%);
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-hover);
  background: var(--bg-card);
  box-shadow: var(--shadow-lg);
}

.dialog-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px 22px;
  border-bottom: 1px solid var(--border);
}

.dialog-head h3 { font-size: 1.1rem; }
.dialog-head p { color: var(--text-secondary); font-size: 0.85rem; }

.close {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: rgba(102, 126, 234, 0.12);
  color: var(--text-secondary);
  font-size: 1.2rem;
  cursor: pointer;
}

.dialog-body { overflow: auto; padding: 8px; }

.file-row {
  display: grid;
  grid-template-columns: 68px 1fr 82px 64px;
  gap: 12px;
  align-items: center;
  padding: 13px 14px;
  border-radius: var(--radius-md);
  color: var(--text-primary);
}

.file-row:hover { background: rgba(102, 126, 234, 0.08); }

.file-type {
  padding: 3px 7px;
  border-radius: 999px;
  background: rgba(79, 172, 254, 0.12);
  color: #82caff;
  text-align: center;
  font-size: 0.72rem;
}

.file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.86rem;
}

.file-size { color: var(--text-muted); font-size: 0.78rem; }

.file-download {
  color: var(--primary-light);
  font-size: 0.8rem;
  text-align: right;
}

@media (max-width: 720px) {
  .search-panel { grid-template-columns: 1fr; }
  .file-row { grid-template-columns: 60px 1fr 72px; }
  .file-download { display: none; }
}
</style>
