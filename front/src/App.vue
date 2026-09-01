<template>
  <div id="blog-app" :class="{ 'immersive-mode': isImmersive }">
    <!-- 背景粒子效果 -->
    <div class="bg-particles" v-if="!isImmersive">
      <div v-for="i in 20" :key="i" class="particle" :style="particleStyle(i)"></div>
    </div>

    <!-- 导航栏（沉浸模式下受鼠标控制显隐） -->
    <transition name="nav-slide">
      <Navbar v-show="!isImmersive || navVisible" />
    </transition>

    <!-- 沉浸模式顶部感应条 -->
    <div
      v-if="isImmersive"
      class="immersive-trigger-top"
      @mouseenter="showNav"
      @mouseleave="scheduleHideNav"
    ></div>

    <!-- 路由页面 -->
    <main class="main-content" :class="{ 'no-padding': isImmersive }">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 页脚 -->
    <Footer v-if="!isImmersive" />

    <!-- 回到顶部 -->
    <transition name="fade">
      <button v-if="showBackTop && !isImmersive" class="back-top" @click="scrollToTop">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
      </button>
    </transition>

    <!-- 全站 AI 助手（自然语言导航/搜索，支持多轮） -->
    <AssistantWidget />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import Navbar from './components/Navbar.vue'
import Footer from './components/Footer.vue'
import AssistantWidget from './components/AssistantWidget.vue'

const route = useRoute()
const showBackTop = ref(false)
const navVisible = ref(false)
let hideNavTimer = null

// 沉浸模式：根据路由 meta.immersive 判断
const isImmersive = computed(() => !!route.meta?.immersive)

function showNav() {
  clearTimeout(hideNavTimer)
  navVisible.value = true
}

function scheduleHideNav() {
  clearTimeout(hideNavTimer)
  hideNavTimer = setTimeout(() => {
    navVisible.value = false
  }, 1200)
}

// 监听鼠标位置——在沉浸模式下，鼠标靠近顶部60px内自动显示导航
function onGlobalMouseMove(e) {
  if (!isImmersive.value) return
  if (e.clientY < 60) {
    showNav()
  } else if (e.clientY > 120 && navVisible.value) {
    scheduleHideNav()
  }
}

// 路由切换时重置导航状态
watch(isImmersive, (val) => {
  if (val) {
    navVisible.value = false
  }
})

const particleStyle = (i) => {
  const size = Math.random() * 4 + 1
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 5}s`,
    animationDuration: `${Math.random() * 10 + 10}s`
  }
}

const handleScroll = () => {
  showBackTop.value = window.scrollY > 400
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  window.addEventListener('mousemove', onGlobalMouseMove)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('mousemove', onGlobalMouseMove)
  clearTimeout(hideNavTimer)
})
</script>

<style scoped>
#blog-app {
  position: relative;
  min-height: 100vh;
}

#blog-app.immersive-mode {
  overflow: hidden;
}

.bg-particles {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}

.particle {
  position: absolute;
  background: rgba(102, 126, 234, 0.3);
  border-radius: 50%;
  animation: particleFloat linear infinite;
}

@keyframes particleFloat {
  0% {
    transform: translateY(0) rotate(0deg);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translateY(-100vh) rotate(720deg);
    opacity: 0;
  }
}

.main-content {
  position: relative;
  z-index: 1;
  min-height: calc(100vh - 200px);
}

.main-content.no-padding {
  min-height: 100vh;
}

/* 沉浸模式顶部感应条 */
.immersive-trigger-top {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 16px;
  z-index: 1001;
  pointer-events: auto;
}

/* 导航栏滑入滑出动画 */
.nav-slide-enter-active {
  transition: transform 0.35s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.35s ease;
}
.nav-slide-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.nav-slide-enter-from {
  transform: translateY(-100%);
  opacity: 0;
}
.nav-slide-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

.back-top {
  position: fixed;
  bottom: 96px;
  right: 28px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--gradient-primary);
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.5);
  transition: var(--transition);
}

.back-top:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 30px rgba(102, 126, 234, 0.7);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
