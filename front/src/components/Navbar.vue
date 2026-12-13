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
        <!-- 星系（二级菜单） -->
        <div class="nav-group galaxy-group">
          <span class="nav-link galaxy-link nav-parent">
            <span class="galaxy-icon">🪐</span>
            <span>星系</span>
            <svg class="caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
          <div class="dropdown">
            <router-link to="/solar-system" class="nav-link galaxy-link" @click="menuOpen = false">
              <span class="galaxy-icon">🪐</span>
              <span>太阳系</span>
            </router-link>
            <router-link to="/earth-moon" class="nav-link earth-link" @click="menuOpen = false">
              <span class="earth-icon">🌍</span>
              <span>地月系统</span>
            </router-link>
          </div>
        </div>

        <!-- 读书（二级菜单） -->
        <div class="nav-group reading-group">
          <span class="nav-link reading-link nav-parent">
            <span class="reading-icon">📚</span>
            <span>读书</span>
            <svg class="caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </span>
          <div class="dropdown">
            <router-link to="/bookshelf" class="nav-link threebody-link" @click="menuOpen = false">
              <span class="threebody-icon">📖</span>
              <span>书籍人物关系</span>
            </router-link>
            <router-link to="/open-books" class="nav-link openbook-link" @click="menuOpen = false">
              <span class="openbook-icon">🔎</span>
              <span>全网电子书</span>
            </router-link>
            <router-link to="/ppt-editor" class="nav-link ppt-link" @click="menuOpen = false">
              <span class="ppt-icon">📊</span>
              <span>PPT制作</span>
            </router-link>
          </div>
        </div>

        <router-link to="/heritage" class="nav-link heritage-link" @click="menuOpen = false">
          <span class="heritage-icon">🗺️</span>
          <span>探古</span>
        </router-link>

        <router-link to="/contra" class="nav-link contra-link" @click="menuOpen = false">
          <span class="contra-icon">🎮</span>
          <span>魂斗罗</span>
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

/* 探古菜单特效 */
.heritage-link {
  position: relative;
  overflow: hidden;
}

.heritage-link .heritage-icon {
  font-size: 18px;
  animation: heritageSway 3.5s ease-in-out infinite;
}

.heritage-link:hover {
  background: rgba(201, 160, 99, 0.1) !important;
  color: #d4af7a !important;
}

.heritage-link.router-link-active {
  background: rgba(201, 160, 99, 0.15) !important;
  color: #d4af7a !important;
}

.heritage-link.router-link-active::after {
  background: linear-gradient(90deg, #d4af7a, #c9a063) !important;
}

@keyframes heritageSway {
  0%, 100% { transform: translateY(0) rotate(-5deg); }
  50% { transform: translateY(-3px) rotate(5deg); }
}

/* 魂斗罗菜单特效 */
.contra-link {
  position: relative;
  overflow: hidden;
}

.contra-link .contra-icon {
  font-size: 18px;
  animation: contraBob 2.4s ease-in-out infinite;
}

.contra-link:hover {
  background: rgba(232, 56, 32, 0.1) !important;
  color: #ff6b6b !important;
}

.contra-link.router-link-active {
  background: rgba(232, 56, 32, 0.15) !important;
  color: #ff6b6b !important;
}

.contra-link.router-link-active::after {
  background: linear-gradient(90deg, #ff8a5b, #e83820) !important;
}

@keyframes contraBob {
  0%, 100% { transform: translateY(0) rotate(-6deg); }
  50% { transform: translateY(-3px) rotate(6deg); }
}

/* 二级下拉菜单 */
.nav-group {
  position: relative;
}

.nav-parent {
  cursor: default;
}

.caret {
  transition: transform 0.3s ease;
  opacity: 0.55;
}

.nav-group:hover .caret {
  transform: rotate(180deg);
  opacity: 1;
}

.dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%) translateY(-6px);
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 168px;
  padding: 8px;
  background: rgba(16, 16, 40, 0.95);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid rgba(102, 126, 234, 0.18);
  border-radius: 14px;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.5);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 0.25s ease, transform 0.25s ease, visibility 0.25s;
}

.nav-group:hover .dropdown {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateX(-50%) translateY(0);
}

.dropdown .nav-link {
  white-space: nowrap;
  justify-content: flex-start;
  padding: 9px 14px;
}

/* 读书菜单特效 */
.reading-link {
  position: relative;
  overflow: hidden;
}

.reading-link .reading-icon {
  font-size: 18px;
  animation: readingFloat 3s ease-in-out infinite;
}

.reading-link:hover {
  background: rgba(96, 200, 160, 0.1) !important;
  color: #6cc8a0 !important;
}

.reading-link.router-link-active {
  background: rgba(96, 200, 160, 0.15) !important;
  color: #6cc8a0 !important;
}

.reading-link.router-link-active::after {
  background: linear-gradient(90deg, #6cc8a0, #3aa874) !important;
}

@keyframes readingFloat {
  0%, 100% { transform: translateY(0) rotate(0); }
  50% { transform: translateY(-3px) rotate(8deg); }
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

  /* 移动端：下拉菜单静态展开 */
  .nav-group {
    width: 100%;
  }

  .nav-parent {
    justify-content: center;
    font-size: 1.2rem;
    padding: 14px 32px;
  }

  .dropdown {
    position: static;
    transform: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    background: transparent;
    border: none;
    box-shadow: none;
    backdrop-filter: none;
    padding: 4px 0 8px;
    min-width: 0;
  }

  .dropdown .nav-link {
    font-size: 1rem;
    padding: 10px 24px;
    justify-content: center;
  }
}
</style>
