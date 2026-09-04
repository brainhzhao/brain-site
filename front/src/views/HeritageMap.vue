<template>
  <div class="heritage-page">
    <!-- 地图容器 -->
    <div ref="mapEl" class="map-container"></div>

    <!-- 左侧浮动控制面板 -->
    <aside class="side-panel" :class="{ collapsed: panelCollapsed }">
      <div class="panel-inner">
        <!-- 顶部：返回 + 折叠 -->
        <div class="panel-top">
          <router-link to="/" class="back-home">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            首页
          </router-link>
          <button class="collapse-btn" @click="panelCollapsed = !panelCollapsed" :title="panelCollapsed ? '展开' : '收起'">
            <svg v-if="!panelCollapsed" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>

        <!-- 遗址标题 -->
        <div class="site-title-area" v-if="currentSite">
          <h1 class="site-title">{{ currentSite.name }}</h1>
          <p class="site-subtitle">{{ currentSite.subtitle }}</p>
          <p class="site-meta">
            <span class="meta-tag">{{ currentSite.dynasty }}</span>
            <span class="meta-loc">📍 {{ currentSite.location }}</span>
          </p>
          <p class="site-desc">{{ currentSite.description }}</p>
        </div>

        <!-- 遗址选择 -->
        <div class="section-block" v-if="sites.length > 1">
          <label class="block-label">选择遗址</label>
          <div class="site-chips">
            <button
              v-for="s in sites"
              :key="s.id"
              class="site-chip"
              :class="{ active: s.id === currentSiteId }"
              @click="switchSite(s.id)"
            >{{ s.name }}</button>
          </div>
        </div>

        <!-- 类别筛选 -->
        <div class="section-block" v-if="points.length">
          <label class="block-label">类别筛选 <span class="count">({{ filteredPoints.length }}/{{ points.length }})</span></label>
          <div class="cat-chips">
            <button
              v-for="c in availableCategories"
              :key="c.code"
              class="cat-chip"
              :class="{ active: activeCategories.has(c.code) }"
              :style="{ '--c': c.color }"
              @click="toggleCategory(c.code)"
            >
              <span class="cat-dot" :style="{ background: c.color }"></span>
              {{ c.label }}
            </button>
          </div>
        </div>

        <!-- 点位列表 -->
        <div class="section-block points-list" v-if="filteredPoints.length">
          <label class="block-label">坐标点</label>
          <div class="points-scroll">
            <div
              v-for="p in filteredPoints"
              :key="p.id"
              class="point-item"
              :class="{ active: activePointId === p.id }"
              @click="flyToPoint(p)"
            >
              <span class="point-dot" :style="{ background: categoryColor(p.category) }"></span>
              <div class="point-info">
                <div class="point-name">{{ p.name }}</div>
                <div class="point-area">{{ p.area }}</div>
              </div>
              <span class="point-cat">{{ categoryLabel(p.category) }}</span>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div class="empty" v-if="!loading && !points.length">
          <p>暂无坐标数据</p>
        </div>
      </div>
    </aside>

    <!-- 右下角图例 -->
    <div class="legend" v-if="points.length">
      <div class="legend-title">图例</div>
      <div class="legend-items">
        <div class="legend-item" v-for="c in availableCategories" :key="c.code">
          <span class="legend-dot" :style="{ background: c.color }"></span>
          {{ c.label }}
        </div>
      </div>
    </div>

    <!-- 加载 -->
    <div class="loading-mask" v-if="loading">
      <div class="spinner"></div>
      <p>加载坐标数据…</p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { heritageApi } from '../api'

const route = useRoute()
const router = useRouter()

const mapEl = ref(null)
let map = null
let markerLayer = null
let mapMoveTimer = null

const loading = ref(false)
const panelCollapsed = ref(false)
const sites = ref([])
const currentSite = ref(null)
const currentSiteId = ref(null)
const points = ref([])
const activeCategories = reactive(new Set())
const activePointId = ref(null)

// 类别配置
const ALL_CATEGORIES = {
  gate:   { label: '门址',   color: '#ef5350' },
  lion:   { label: '石狮',   color: '#ff9800' },
  corner: { label: '角阙',   color: '#00bcd4' },
  bldg:   { label: '建筑',   color: '#ffc107' },
  tomb:   { label: '玄宫',   color: '#e91e63' },
  stone:  { label: '石刻',   color: '#90a4ae' },
  tomb2:  { label: '陪葬墓', color: '#9c27b0' },
  ref:    { label: '参照',   color: '#4caf50' },
}

const availableCategories = computed(() => {
  const used = new Set(points.value.map(p => p.category))
  return Object.keys(ALL_CATEGORIES)
    .filter(k => used.has(k))
    .map(k => ({ code: k, ...ALL_CATEGORIES[k] }))
})

const filteredPoints = computed(() =>
  points.value.filter(p => activeCategories.has(p.category))
)

function categoryColor(code) {
  return (ALL_CATEGORIES[code] || {}).color || '#888'
}
function categoryLabel(code) {
  return (ALL_CATEGORIES[code] || {}).label || code
}

// 初始化地图
function initMap() {
  map = L.map(mapEl.value, {
    center: [34.608055, 108.434937],
    zoom: 15,
    zoomControl: false,
    attributionControl: false,
    minZoom: 10,
    maxZoom: 18,
  })
  L.control.zoom({ position: 'bottomright' }).addTo(map)

  // 高德标准底图（GCJ02 瓦片，与已转换的 GCJ02 坐标对齐）
  const std = L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
    subdomains: ['1', '2', '3', '4'],
    maxZoom: 18,
    crossOrigin: true,
  }).addTo(map)

  // 高德卫星图（可切换）
  const sat = L.tileLayer('https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}', {
    subdomains: ['1', '2', '3', '4'],
    maxZoom: 18,
  })
  L.control.layers({ '标准地图': std, '卫星影像': sat }, null, { position: 'bottomright' }).addTo(map)

  markerLayer = L.layerGroup().addTo(map)
}

// 渲染点位
function renderPoints() {
  if (!markerLayer) return
  markerLayer.clearLayers()
  activePointId.value = null

  filteredPoints.value.forEach(p => {
    const color = categoryColor(p.category)
    const icon = L.divIcon({
      className: 'heritage-marker',
      html: `<div class="mk" style="--c:${color}"><span></span></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })
    const m = L.marker([p.lat, p.lng], { icon }).addTo(markerLayer)
    m.bindPopup(buildPopup(p), { maxWidth: 320, className: 'heritage-popup' })
    m.on('click', () => { activePointId.value = p.id })
  })
}

function buildPopup(p) {
  const desc = (p.description || '').replace(/\n/g, '<br>')
  const name = encodeURIComponent(p.name)
  // 坐标为 GCJ02，高德直接用；百度传 coord_type=gcj02 自动转换
  const amapUrl = `https://uri.amap.com/navigation?to=${p.lng},${p.lat},${name}&mode=car&src=brainzhao.site`
  const baiduUrl = `https://api.map.baidu.com/direction?destination=latlng:${p.lat},${p.lng}|name:${name}&mode=driving&coord_type=gcj02&output=html&src=brainzhao.site`
  return `
    <div class="pop">
      <div class="pop-head">
        <span class="pop-dot" style="background:${categoryColor(p.category)}"></span>
        <span class="pop-name">${p.name}</span>
      </div>
      <div class="pop-cat">${categoryLabel(p.category)} · ${p.area}</div>
      <div class="pop-desc">${desc}</div>
      <div class="pop-coord">${p.lng}, ${p.lat}</div>
      <div class="pop-nav">
        <a class="nav-btn amap" href="${amapUrl}" target="_blank" rel="noopener">高德导航</a>
        <a class="nav-btn baidu" href="${baiduUrl}" target="_blank" rel="noopener">百度导航</a>
      </div>
    </div>`
}

// 飞到某点
function flyToPoint(p) {
  activePointId.value = p.id
  map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 17), { duration: 0.8 })
  // 打开 popup
  markerLayer.eachLayer(m => {
    const ll = m.getLatLng()
    if (Math.abs(ll.lat - p.lat) < 1e-6 && Math.abs(ll.lng - p.lng) < 1e-6) {
      m.openPopup()
    }
  })
}

// 切换类别
function toggleCategory(code) {
  if (activeCategories.has(code)) activeCategories.delete(code)
  else activeCategories.add(code)
  renderPoints()
}

// 切换遗址
async function switchSite(siteId) {
  if (siteId === currentSiteId.value) return
  router.replace(`/heritage/${siteId}`)
}

// 加载遗址列表
async function loadSites() {
  try {
    const data = await heritageApi.getSites()
    sites.value = data || []
  } catch (e) {
    console.error('加载遗址列表失败', e)
  }
}

// 加载某遗址
async function loadSite(siteId) {
  loading.value = true
  try {
    const [site, pts] = await Promise.all([
      heritageApi.getSite(siteId),
      heritageApi.getPoints(siteId),
    ])
    currentSite.value = site
    currentSiteId.value = siteId
    points.value = pts || []
    // 默认全选类别
    activeCategories.clear()
    points.value.forEach(p => activeCategories.add(p.category))
    renderPoints()
    // 飞到遗址中心
    if (map && site) {
      map.flyTo([site.centerLat, site.centerLng], site.zoom || 15, { duration: 0.8 })
    }
  } catch (e) {
    console.error('加载遗址数据失败', e)
  } finally {
    loading.value = false
  }
}

// 监听路由 siteId 变化
watch(() => route.params.siteId, async (sid) => {
  if (sid) {
    await loadSite(Number(sid))
  } else if (sites.value.length) {
    const first = sites.value[0]
    router.replace(`/heritage/${first.id}`)
  }
})

onMounted(async () => {
  await nextTick()
  initMap()
  await loadSites()
  const sid = route.params.siteId
  if (sid) {
    await loadSite(Number(sid))
  } else if (sites.value.length) {
    router.replace(`/heritage/${sites.value[0].id}`)
  }
})

onUnmounted(() => {
  if (map) { map.remove(); map = null }
  if (mapMoveTimer) clearTimeout(mapMoveTimer)
})
</script>

<style scoped>
.heritage-page {
  position: fixed;
  inset: 0;
  z-index: 1;
  background: #0a0a1a;
}

.map-container {
  position: absolute;
  inset: 0;
  z-index: 1;
}

/* Leaflet 暗色适配 */
:deep(.leaflet-container) {
  background: #0a0a1a;
  font-family: inherit;
}
:deep(.leaflet-control-zoom a) {
  background: rgba(22, 22, 55, 0.9) !important;
  color: #e8e8f0 !important;
  border-color: rgba(102, 126, 234, 0.2) !important;
}
:deep(.leaflet-control-zoom a:hover) {
  background: rgba(102, 126, 234, 0.3) !important;
}
:deep(.leaflet-control-layers) {
  background: rgba(22, 22, 55, 0.9) !important;
  color: #e8e8f0 !important;
  border: 1px solid rgba(102, 126, 234, 0.2) !important;
  border-radius: 8px !important;
  backdrop-filter: blur(20px);
}
:deep(.leaflet-control-layers-expanded) {
  padding: 8px 12px !important;
  font-size: 0.82rem;
}

/* 自定义 marker */
:deep(.heritage-marker) {
  background: transparent !important;
  border: none !important;
}
:deep(.heritage-marker .mk) {
  width: 18px;
  height: 18px;
  position: relative;
}
:deep(.heritage-marker .mk span) {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--c);
  border: 2px solid #fff;
  box-shadow: 0 0 8px var(--c), 0 2px 6px rgba(0,0,0,0.5);
  transition: transform 0.2s;
}
:deep(.heritage-marker .mk span::after) {
  content: '';
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  background: var(--c);
  opacity: 0.25;
  animation: mkPulse 2s ease-in-out infinite;
}
@keyframes mkPulse {
  0%, 100% { transform: scale(1); opacity: 0.25; }
  50% { transform: scale(1.6); opacity: 0; }
}

/* popup */
:deep(.heritage-popup .leaflet-popup-content-wrapper) {
  background: rgba(22, 22, 55, 0.96);
  color: #e8e8f0;
  border: 1px solid rgba(102, 126, 234, 0.25);
  border-radius: 12px;
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 40px rgba(0,0,0,0.6);
}
:deep(.heritage-popup .leaflet-popup-content) {
  margin: 12px 14px;
  font-size: 0.85rem;
  line-height: 1.6;
}
:deep(.heritage-popup .leaflet-popup-tip) {
  background: rgba(22, 22, 55, 0.96);
  border: 1px solid rgba(102, 126, 234, 0.25);
}
:deep(.heritage-popup .pop-head) {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
:deep(.heritage-popup .pop-dot) {
  width: 10px; height: 10px; border-radius: 50%;
  flex-shrink: 0;
}
:deep(.heritage-popup .pop-name) {
  font-weight: 700;
  font-size: 0.95rem;
  color: #fff;
}
:deep(.heritage-popup .pop-cat) {
  font-size: 0.72rem;
  color: rgba(160, 160, 192, 0.8);
  margin-bottom: 6px;
}
:deep(.heritage-popup .pop-desc) {
  font-size: 0.78rem;
  color: rgba(200, 200, 220, 0.85);
  margin-bottom: 6px;
}
:deep(.heritage-popup .pop-coord) {
  font-size: 0.68rem;
  color: rgba(120, 120, 150, 0.7);
  font-family: 'SF Mono', monospace;
}

::deep(.heritage-popup .pop-nav) {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
::deep(.heritage-popup .nav-btn) {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 0.78rem;
  font-weight: 600;
  text-decoration: none;
  text-align: center;
  transition: all 0.2s;
  border: 1px solid transparent;
  cursor: pointer;
}
::deep(.heritage-popup .nav-btn.amap) {
  background: rgba(0, 180, 120, 0.18);
  border-color: rgba(0, 180, 120, 0.4);
  color: #4dd9a0;
}
::deep(.heritage-popup .nav-btn.amap:hover) {
  background: rgba(0, 180, 120, 0.32);
}
::deep(.heritage-popup .nav-btn.baidu) {
  background: rgba(48, 120, 220, 0.18);
  border-color: rgba(48, 120, 220, 0.4);
  color: #6db4f5;
}
::deep(.heritage-popup .nav-btn.baidu:hover) {
  background: rgba(48, 120, 220, 0.32);
}

/* 侧边面板 */
.side-panel {
  position: absolute;
  top: 16px;
  left: 16px;
  bottom: 16px;
  width: 360px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  transition: transform 0.35s cubic-bezier(0.23, 1, 0.32, 1);
}
.side-panel.collapsed {
  transform: translateX(calc(-100% + 44px));
}

.panel-inner {
  flex: 1;
  background: rgba(16, 16, 40, 0.92);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid rgba(102, 126, 234, 0.18);
  border-radius: 18px;
  box-shadow: 0 8px 40px rgba(0,0,0,0.5);
  overflow-y: auto;
  padding: 16px 18px;
}
.panel-inner::-webkit-scrollbar { width: 5px; }
.panel-inner::-webkit-scrollbar-thumb { background: rgba(102,126,234,0.3); border-radius: 3px; }

.panel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
.back-home {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  color: rgba(200,210,240,0.7);
  font-size: 0.8rem;
  text-decoration: none;
  transition: all 0.3s;
}
.back-home:hover {
  background: rgba(255,255,255,0.1);
  color: #fff;
}
.collapse-btn {
  width: 32px; height: 32px;
  border-radius: 8px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  color: rgba(200,210,240,0.7);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all 0.3s;
}
.collapse-btn:hover { background: rgba(255,255,255,0.1); color: #fff; }

.site-title-area { margin-bottom: 18px; }
.site-title {
  font-size: 1.5rem;
  font-weight: 800;
  color: #fff;
  margin: 0;
  font-family: "STKaiti", "KaiTi", serif;
}
.site-subtitle {
  font-size: 0.82rem;
  color: rgba(212, 175, 122, 0.85);
  margin: 4px 0 8px;
}
.site-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px;
  font-size: 0.74rem;
  color: rgba(160,160,192,0.7);
}
.meta-tag {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(212, 175, 122, 0.15);
  color: #d4af7a;
  font-size: 0.7rem;
}
.site-desc {
  font-size: 0.8rem;
  color: rgba(200,200,220,0.7);
  line-height: 1.7;
  margin: 0;
}

.section-block { margin-bottom: 16px; }
.block-label {
  display: block;
  font-size: 0.72rem;
  color: rgba(160,160,192,0.6);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.block-label .count { color: rgba(102,126,234,0.7); }

.site-chips, .cat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.site-chip, .cat-chip {
  padding: 5px 12px;
  border-radius: 14px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  color: rgba(200,210,240,0.7);
  font-size: 0.76rem;
  cursor: pointer;
  transition: all 0.25s;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.cat-chip:hover { border-color: var(--c); color: #fff; }
.cat-chip.active {
  background: color-mix(in srgb, var(--c) 22%, transparent);
  border-color: var(--c);
  color: #fff;
}
.site-chip:hover, .site-chip.active {
  background: rgba(212,175,122,0.18);
  border-color: rgba(212,175,122,0.5);
  color: #d4af7a;
}
.cat-dot {
  width: 8px; height: 8px; border-radius: 50%;
}

.points-list { display: flex; flex-direction: column; min-height: 0; }
.points-scroll {
  max-height: 320px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.points-scroll::-webkit-scrollbar { width: 4px; }
.points-scroll::-webkit-scrollbar-thumb { background: rgba(102,126,234,0.3); border-radius: 2px; }

.point-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255,255,255,0.02);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s;
}
.point-item:hover {
  background: rgba(255,255,255,0.06);
  border-color: rgba(102,126,234,0.2);
}
.point-item.active {
  background: rgba(102,126,234,0.12);
  border-color: rgba(102,126,234,0.35);
}
.point-dot {
  width: 10px; height: 10px; border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 6px currentColor;
}
.point-info { flex: 1; min-width: 0; }
.point-name {
  font-size: 0.8rem;
  color: rgba(232,232,240,0.95);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.point-area {
  font-size: 0.68rem;
  color: rgba(140,140,170,0.6);
}
.point-cat {
  font-size: 0.66rem;
  color: rgba(160,160,192,0.5);
  flex-shrink: 0;
}

.empty {
  text-align: center;
  padding: 40px 0;
  color: rgba(160,160,192,0.4);
  font-size: 0.85rem;
}

/* 图例 */
.legend {
  position: absolute;
  bottom: 16px;
  right: 70px;
  z-index: 10;
  background: rgba(16,16,40,0.92);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(102,126,234,0.18);
  border-radius: 12px;
  padding: 10px 14px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.4);
}
.legend-title {
  font-size: 0.7rem;
  color: rgba(160,160,192,0.6);
  margin-bottom: 6px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.legend-items {
  display: grid;
  grid-template-columns: repeat(2, auto);
  gap: 4px 14px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.74rem;
  color: rgba(200,200,220,0.8);
}
.legend-dot {
  width: 9px; height: 9px; border-radius: 50%;
}

/* 加载 */
.loading-mask {
  position: absolute;
  inset: 0;
  z-index: 20;
  background: rgba(10,10,26,0.7);
  backdrop-filter: blur(4px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: rgba(200,210,240,0.7);
  font-size: 0.85rem;
}
.spinner {
  width: 36px; height: 36px;
  border: 3px solid rgba(102,126,234,0.2);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* 响应式 */
@media (max-width: 768px) {
  .side-panel {
    width: calc(100% - 32px);
    bottom: auto;
    max-height: 55vh;
  }
  .legend { display: none; }
}
</style>
