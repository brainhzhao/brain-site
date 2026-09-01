<template>
  <div class="ppt-editor">
    <div class="pe-toolbar">
      <button class="pe-back" @click="goBack">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        返回博客
      </button>

      <div class="pe-title">
        <span class="pe-dot"></span>
        PPT 编辑器
        <span class="pe-sub">基于 PPTist · 支持导入 / 编辑 / 导出 pptx</span>
      </div>

      <div class="pe-actions">
        <a class="pe-tpl" :href="templateUrl" download="2026H1工作总结与H2计划.pptx">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          下载述职模板
        </a>
        <button class="pe-reload" @click="reload" title="重新加载编辑器">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
          </svg>
        </button>
      </div>
    </div>

    <!-- 使用提示（首次进入显示，可关闭） -->
    <transition name="pe-tip-fade">
      <div class="pe-tip" v-if="showTip">
        <span>提示：点右上角「下载述职模板」拿到 pptx，再用编辑器内的 <b>导入 → 导入 PPTX 文件</b> 打开它即可查看与编辑。</span>
        <button class="pe-tip-close" @click="showTip = false">知道了</button>
      </div>
    </transition>

    <div class="pe-frame-wrap">
      <div class="pe-loading" v-if="loading">
        <div class="pe-spinner"></div>
        <p>正在加载 PPT 编辑器…</p>
      </div>
      <iframe
        ref="frameRef"
        :src="pptistUrl"
        class="pe-frame"
        title="PPT 编辑器"
        @load="loading = false"
      ></iframe>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const frameRef = ref(null)
const loading = ref(true)
const showTip = ref(true)

// PPTist 静态资源部署在 public/pptist/ 下
const pptistUrl = '/pptist/index.html'
// 述职模板（部署在 public/ 下）
const templateUrl = '/demo-presentation.pptx'

const goBack = () => {
  // iframe 内的导航会污染浏览器 history，router.back() 不可靠，
  // 直接显式跳回博客首页，确保按钮始终生效。
  router.push('/')
}

const reload = () => {
  loading.value = true
  if (frameRef.value) frameRef.value.src = pptistUrl
}
</script>

<style scoped>
.ppt-editor {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: #f3f5f9;
  z-index: 2000;
}

/* 顶部工具条 */
.pe-toolbar {
  flex-shrink: 0;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background: #0f1a33;
  color: #e8eefc;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.18);
}

.pe-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: #e8eefc;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
}
.pe-back:hover {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.3);
}

.pe-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.pe-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 10px #38bdf8;
}
.pe-sub {
  font-size: 0.74rem;
  font-weight: 400;
  color: #8aa0c8;
  margin-left: 4px;
}

.pe-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.pe-tpl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  background: #38bdf8;
  color: #0f1a33;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s;
}
.pe-tpl:hover {
  background: #5fccf9;
  transform: translateY(-1px);
}
.pe-reload {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: #e8eefc;
  cursor: pointer;
  transition: all 0.2s;
}
.pe-reload:hover {
  background: rgba(255, 255, 255, 0.14);
}

/* 使用提示条 */
.pe-tip {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 9px 18px;
  background: #e6f4fd;
  color: #1e3a5f;
  font-size: 0.82rem;
  border-bottom: 1px solid #cfe6f7;
}
.pe-tip b { color: #0c6fb0; }
.pe-tip-close {
  flex-shrink: 0;
  padding: 5px 14px;
  border: none;
  border-radius: 6px;
  background: #1e3a5f;
  color: #fff;
  font-size: 0.78rem;
  cursor: pointer;
  font-family: inherit;
}
.pe-tip-close:hover { background: #2c5ba8; }
.pe-tip-fade-leave-active { transition: all 0.3s; }
.pe-tip-fade-leave-to { opacity: 0; transform: translateY(-8px); }

/* iframe 区域 */
.pe-frame-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
}
.pe-frame {
  width: 100%;
  height: 100%;
  border: none;
  display: block;
}

.pe-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  background: #f3f5f9;
  color: #6b7c93;
  z-index: 2;
}
.pe-spinner {
  width: 42px;
  height: 42px;
  border: 4px solid #d6e0ee;
  border-top-color: #38bdf8;
  border-radius: 50%;
  animation: pe-spin 0.9s linear infinite;
}
@keyframes pe-spin { to { transform: rotate(360deg); } }

@media (max-width: 768px) {
  .pe-sub { display: none; }
  .pe-tip { font-size: 0.76rem; }
}
</style>
