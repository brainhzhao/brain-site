import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 响应拦截器
api.interceptors.response.use(
  response => {
    const res = response.data
    if (res.code === 200) {
      return res.data
    }
    console.error('API Error:', res.message)
    return Promise.reject(new Error(res.message))
  },
  error => {
    console.error('Request Error:', error)
    return Promise.reject(error)
  }
)

// 文章相关 API
export const articleApi = {
  getList: (params) => api.get('/article/list', { params }),
  getDetail: (id) => api.get(`/article/${id}`),
  like: (id) => api.post(`/article/${id}/like`)
}

// 个人信息 API
export const profileApi = {
  get: () => api.get('/profile')
}

// 分类 API
export const categoryApi = {
  getList: () => api.get('/category/list')
}

// 统计 API
export const statsApi = {
  get: () => api.get('/stats')
}

// 书籍/人物关系 API
export const bookApi = {
  getList: () => api.get('/book/list'),
  search: (keyword) => api.get('/book/search', { params: { keyword } }),
  getCharacters: (bookId) => api.get(`/book/${bookId}/characters`),
  getTimeline: (bookId) => api.get(`/book/${bookId}/timeline`)
}

// 全网电子书 API（Open Library / Internet Archive）
export const openBookApi = {
  search: (keyword, page = 1, limit = 20) =>
    api.get('/open-book/search', { params: { keyword, page, limit } }),
  files: (identifier) => api.get('/open-book/files', { params: { identifier } })
}

// 探古地图 API
export const heritageApi = {
  getSites: () => api.get('/heritage/sites'),
  getSite: (siteId) => api.get(`/heritage/site/${siteId}`),
  getPoints: (siteId) => api.get(`/heritage/site/${siteId}/points`)
}

// 对话助手 API —— 独立的 axios 实例，直连 Python agent 服务（返回裸 JSON，
// 不走上面的 {code,data} 响应封装）。dev 环境经 vite 代理 /agent -> :8100。
const agentHttp = axios.create({
  baseURL: '/agent',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' }
})

export const assistantApi = {
  // 通用站内指令：自然语言 -> {reply, action}（多轮记忆靠 sessionId）
  command: (message, sessionId) =>
    agentHttp.post('/command', { message, sessionId }).then(r => r.data),
  // 兼容旧的书籍搜索接口
  bookSearch: (message, books) =>
    agentHttp.post('/book-search', { message, books }).then(r => r.data)
}

export default api
