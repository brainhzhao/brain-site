import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue')
  },
  {
    path: '/articles',
    name: 'Articles',
    component: () => import('../views/Articles.vue')
  },
  {
    path: '/article/:id',
    name: 'ArticleDetail',
    component: () => import('../views/ArticleDetail.vue')
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('../views/About.vue')
  },
  {
    path: '/roses',
    name: 'Roses',
    component: () => import('../views/Roses.vue'),
    meta: { immersive: true }
  },
  {
    path: '/solar-system',
    alias: '/galaxy',
    name: 'Galaxy3D',
    component: () => import('../views/Galaxy3D.vue'),
    meta: { immersive: true }
  },
  {
    path: '/earth-moon',
    name: 'EarthMoon',
    component: () => import('../views/EarthMoon.vue'),
    meta: { immersive: true }
  },
  {
    path: '/bookshelf',
    name: 'BookShelf',
    component: () => import('../views/BookShelf.vue')
  },
  {
    path: '/three-body',
    name: 'ThreeBody',
    component: () => import('../views/ThreeBody.vue'),
    meta: { immersive: true }
  },
  {
    path: '/three-body/timeline',
    name: 'ThreeBodyTimeline',
    component: () => import('../views/ThreeBodyTimeline.vue'),
    meta: { immersive: true }
  },
  {
    path: '/book/:bookId',
    name: 'CharacterGraph',
    component: () => import('../views/CharacterGraph.vue'),
    meta: { immersive: true }
  },
  {
    path: '/book/:bookId/timeline',
    name: 'BookTimeline',
    component: () => import('../views/BookTimeline.vue'),
    meta: { immersive: true }
  },
  {
    path: '/open-books',
    name: 'OpenBooks',
    component: () => import('../views/OpenBooks.vue')
  },
  {
    path: '/ppt-editor',
    name: 'PptEditor',
    component: () => import('../views/PptEditor.vue'),
    meta: { immersive: true }
  },
  {
    path: '/heritage',
    name: 'HeritageMap',
    component: () => import('../views/HeritageMap.vue'),
    meta: { immersive: true }
  },
  {
    path: '/heritage/:siteId',
    name: 'HeritageSite',
    component: () => import('../views/HeritageMap.vue'),
    meta: { immersive: true }
  },
  {
    path: '/contra',
    name: 'Contra',
    component: () => import('../views/Contra.vue'),
    meta: { immersive: true }
  },
  {
    path: '/ai-security',
    name: 'AiSecurityCenter',
    component: () => import('../views/AiSecurityCenter.vue'),
    meta: { immersive: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

export default router
