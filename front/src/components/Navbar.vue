<template>
  <nav class="navbar" :class="{ scrolled: isScrolled }">
    <div class="container nav-inner">
      <!-- Logo -->
      <router-link to="/" class="logo">
        <div class="logo-icon">
          <span>B</span>
        </div>
        <span class="logo-text">Brain's Blog</span>
      </router-link>

      <!-- 导航链接 -->
      <div class="nav-links" :class="{ active: menuOpen }">
        <router-link to="/" class="nav-link" @click="menuOpen = false">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <span>首页</span>
        </router-link>
        <router-link to="/articles" class="nav-link" @click="menuOpen = false">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
          </svg>
          <span>文章</span>
        </router-link>
        <router-link to="/about" class="nav-link" @click="menuOpen = false">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <span>关于</span>
        </router-link>
        <!-- 玫瑰入口已隐藏 -->
        <!-- <router-link to="/roses" class="nav-link rose-link" @click="menuOpen = false">
          <span class="rose-icon">🌹</span>
          <span>玫瑰</span>
        </router-link> -->
        <router-link to="/solar-system" class="nav-link galaxy-link" @click="menuOpen = false">
          <span class="galaxy-icon">🪐</span>
          <span>太阳系</span>
        </router-link>
        <router-link to="/earth-moon" class="nav-link earth-link" @click="menuOpen = false">
          <span class="earth-icon">🌍</span>
          <span>地月系统</span>
        </router-link>
        <router-link to="/bookshelf" class="nav-link threebody-link" @click="menuOpen = false">
          <span class="threebody-icon">📖</span>
          <span>人物关系</span>
        </router-link>
        <router-link to="/ppt-editor" class="nav-link ppt-link" @click="menuOpen = false">
          <span class="ppt-icon">📊</span>
          <span>PPT</span>
        </router-link>
      </div>

      <!-- 移动端菜单按钮 -->
      <button class="menu-toggle" @click="menuOpen = !menuOpen">
        <span :class="{ open: menuOpen }"></span>
      </button>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const isScrolled = ref(false)
const menuOpen = ref(false)

const handleScroll = () => {
  isScrolled.value = window.scrollY > 50
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 16px 0;
  transition: var(--transition);
}

.navbar.scrolled {
  padding: 8px 0;
  background: rgba(10, 10, 26, 0.9);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.3);
}

.nav-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 10;
}

.logo-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1.2rem;
  color: white;
  box-shadow: 0 2px 10px rgba(102, 126, 234, 0.4);
  transition: var(--transition);
}

.logo:hover .logo-icon {
  transform: rotate(-5deg) scale(1.1);
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.6);
}

.logo-text {
  font-size: 1.2rem;
  font-weight: 700;
  background: var(--gradient-primary);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: var(--radius-lg);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-secondary);
  transition: var(--transition);
  position: relative;
}

.nav-link:hover {
  color: var(--text-primary);
  background: rgba(102, 126, 234, 0.08);
}

.nav-link.router-link-active,
.nav-link.router-link-exact-active {
  color: var(--primary-light);
  background: rgba(102, 126, 234, 0.12);
}

.nav-link.router-link-active::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 2px;
  background: var(--gradient-primary);
  border-radius: 1px;
}

/* 玫瑰花菜单特效 */
.rose-link {
  position: relative;
  overflow: hidden;
}

.rose-link .rose-icon {
  font-size: 18px;
  animation: roseGlow 2s ease-in-out infinite;
}

.rose-link:hover {
  background: rgba(255, 45, 85, 0.1) !important;
  color: #ff6b9d !important;
}

.rose-link.router-link-active {
  background: rgba(255, 45, 85, 0.15) !important;
  color: #ff6b9d !important;
}

.rose-link.router-link-active::after {
  background: linear-gradient(90deg, #ff6b9d, #ff2d55) !important;
}

@keyframes roseGlow {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2) rotate(10deg); }
}

/* 太阳系菜单特效 */
.galaxy-link {
  position: relative;
  overflow: hidden;
}

.galaxy-link .galaxy-icon {
  font-size: 18px;
  animation: galaxyFloat 3s ease-in-out infinite;
}

.galaxy-link:hover {
  background: rgba(100, 150, 255, 0.1) !important;
  color: #7ab8ff !important;
}

.galaxy-link.router-link-active {
  background: rgba(100, 150, 255, 0.15) !important;
  color: #7ab8ff !important;
}

.galaxy-link.router-link-active::after {
  background: linear-gradient(90deg, #7ab8ff, #448aff) !important;
}

@keyframes galaxyFloat {
  0%, 100% { transform: translateY(0) rotate(0); }
  50% { transform: translateY(-3px) rotate(15deg); }
}

/* 地月系统菜单特效 */
.earth-link {
  position: relative;
  overflow: hidden;
}

.earth-link .earth-icon {
  font-size: 18px;
  animation: earthSpin 4s ease-in-out infinite;
}

.earth-link:hover {
  background: rgba(58, 134, 255, 0.1) !important;
  color: #6fb1ff !important;
}

.earth-link.router-link-active {
  background: rgba(58, 134, 255, 0.15) !important;
  color: #6fb1ff !important;
}

.earth-link.router-link-active::after {
  background: linear-gradient(90deg, #6fb1ff, #3a86ff) !important;
}

@keyframes earthSpin {
  0%, 100% { transform: translateY(0) rotate(-8deg); }
  50% { transform: translateY(-3px) rotate(8deg); }
}

/* 三体菜单特效 */
.threebody-link {
  position: relative;
  overflow: hidden;
}

.threebody-link .threebody-icon {
  font-size: 18px;
  animation: threebodyPulse 3s ease-in-out infinite;
}

.threebody-link:hover {
  background: rgba(130, 100, 255, 0.1) !important;
  color: #b388ff !important;
}

.threebody-link.router-link-active {
  background: rgba(130, 100, 255, 0.15) !important;
  color: #b388ff !important;
}

.threebody-link.router-link-active::after {
  background: linear-gradient(90deg, #b388ff, #7c4dff) !important;
}

@keyframes threebodyPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.15); opacity: 0.7; }
}

/* PPT 编辑器菜单特效 */
.ppt-link {
  position: relative;
  overflow: hidden;
}

.ppt-link .ppt-icon {
  font-size: 18px;
  animation: pptFloat 3s ease-in-out infinite;
}

.ppt-link:hover {
  background: rgba(56, 189, 248, 0.1) !important;
  color: #5fccf9 !important;
}

.ppt-link.router-link-active {
  background: rgba(56, 189, 248, 0.15) !important;
  color: #5fccf9 !important;
}

.ppt-link.router-link-active::after {
  background: linear-gradient(90deg, #5fccf9, #38bdf8) !important;
}

@keyframes pptFloat {
  0%, 100% { transform: translateY(0) rotate(0); }
  50% { transform: translateY(-3px) rotate(-8deg); }
}

/* 移动端菜单 */
.menu-toggle {
  display: none;
  width: 32px;
  height: 32px;
  background: none;
  border: none;
  cursor: pointer;
  position: relative;
  z-index: 10;
}

.menu-toggle span,
.menu-toggle span::before,
.menu-toggle span::after {
  display: block;
  width: 24px;
  height: 2px;
  background: var(--text-primary);
  border-radius: 1px;
  transition: var(--transition);
  position: absolute;
}

.menu-toggle span {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.menu-toggle span::before { content: ''; top: -7px; }
.menu-toggle span::after { content: ''; top: 7px; }

.menu-toggle span.open { background: transparent; }
.menu-toggle span.open::before { top: 0; transform: rotate(45deg); }
.menu-toggle span.open::after { top: 0; transform: rotate(-45deg); }

@media (max-width: 768px) {
  .menu-toggle { display: block; }

  .nav-links {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(10, 10, 26, 0.98);
    backdrop-filter: blur(30px);
    flex-direction: column;
    justify-content: center;
    gap: 16px;
    opacity: 0;
    pointer-events: none;
    transition: var(--transition);
  }

  .nav-links.active {
    opacity: 1;
    pointer-events: auto;
  }

  .nav-link {
    font-size: 1.2rem;
    padding: 14px 32px;
  }
}
</style>
