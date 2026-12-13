const api = require('../../utils/api')
const app = getApp()

// 类别配置（与 Web 端一致）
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

// marker 使用的静态图标帧（assets/markers/mk_*_1.png，带光晕的实心圆点）
// 注意：小程序 markers 一旦 setData 就会整体销毁重建，
// 若用定时器轮换 iconPath 做脉冲动画，圆点与名称标签会持续闪动、缩放时严重卡顿，
// 因此改为静态圆点（性能与观感都更稳）。
const MARKER_FRAME = 1

// 达到该缩放级别才显示点位名称标签
// 建陵默认 scale=15、昭陵 scale=13，设为 10 保证进入即显示名称；
// 仅当缩放到 10 以下（看大范围全貌）时才隐藏，避免标签糊成一片
const LABEL_MIN_SCALE = 10

Page({
  data: {
    sites: [],
    activeSiteIndex: 0,
    currentSite: null,
    points: [],
    categories: [],        // [{code,label,color}]
    activeCats: {},        // {code: true}
    catColorMap: {},       // {code: color}
    catLabelMap: {},       // {code: label}
    markers: [],
    filteredPoints: [],
    keyword: '',           // 点位搜索关键字（名称/区域/类别）
    centerLng: 108.434937,
    centerLat: 34.608055,
    scale: 15,
    activePointId: null,
    drawerOpen: true,
    loading: false,
    navVisible: false,
    navItems: [
      { label: '微信地图导航', value: 'wx' },
      { label: '高德地图导航', value: 'amap' },
      { label: '百度地图导航', value: 'baidu' },
      { label: '复制坐标', value: 'copy' },
    ],
    navTarget: null,
    statusBarHeight: 20,
    theme: 'dark',
    detailVisible: false,
    detailPoint: null,
    showLabel: false,      // 进入即 showLabel=true 显示名称；缩放到 LABEL_MIN_SCALE 以下才隐藏
    mapMode: '3d',         // '3d' 标准3D地图 / 'satellite' 卫星地图
    layerTop: 0,           // 底图切换按钮的 top，由胶囊按钮位置推算
  },

  onLoad(options) {
    const sys = wx.getWindowInfo()
    const statusBarHeight = sys.statusBarHeight || 20

    // 微信右上角胶囊按钮（关闭/更多）是系统控件，自定义按钮不能与它重叠，
    // 用 getMenuButtonBoundingClientRect 拿到其 bottom，把图层切换放到它下方
    let menuBottom = statusBarHeight + 52
    try {
      const menu = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect()
      if (menu && menu.bottom) menuBottom = menu.bottom
    } catch (err) { /* 取不到则用估算值 */ }

    this.setData({
      statusBarHeight,
      layerTop: menuBottom + 8,
    })
    app.onThemeChange(theme => {
      this.setData({ theme })
      wx.setBackgroundColor({
        backgroundColor: theme === 'light' ? '#f2f3f7' : '#0a0a1a'
      })
    })
    const saved = wx.getStorageSync('mapMode')
    if (saved === '3d' || saved === 'satellite') {
      this.setData({ mapMode: saved })
    }
    const siteId = Number(options.siteId)
    this.loadSites(siteId)
  },

  // 加载遗址列表并定位到指定遗址
  async loadSites(siteId) {
    try {
      const sites = await api.getSites()
      const arr = sites || []
      let idx = 0
      if (siteId) {
        idx = arr.findIndex(s => s.id === siteId)
        if (idx < 0) idx = 0
      }
      this.setData({ sites: arr, activeSiteIndex: idx })
      if (arr.length) {
        await this.loadSite(arr[idx].id)
      }
    } catch (e) {
      wx.showToast({ title: e.message || '加载遗址列表失败', icon: 'none' })
    }
  },

  // 加载某遗址详情 + 坐标点
  async loadSite(siteId) {
    // 切换遗址时清空旧搜索，避免上一个遗址的关键词把新数据过滤成空列表
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
      this.searchTimer = null
    }
    this.setData({ loading: true, keyword: '' })
    try {
      const [site, pts] = await Promise.all([
        api.getSite(siteId),
        api.getPoints(siteId)
      ])
      // 预处理：坐标转 number
      const points = (pts || []).map(p => ({
        ...p,
        latNum: parseFloat(p.lat),
        lngNum: parseFloat(p.lng)
      }))
      // 可用类别（带点位总数，方便用户判断每类规模）
      const categoryCounts = {}
      points.forEach(p => {
        categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1
      })
      const usedCodes = [...new Set(points.map(p => p.category))]
      const categories = usedCodes.map(c => ({
        code: c,
        label: (ALL_CATEGORIES[c] || {}).label || c,
        color: (ALL_CATEGORIES[c] || {}).color || '#888',
        count: categoryCounts[c] || 0
      }))
      const activeCats = {}
      const catColorMap = {}
      const catLabelMap = {}
      categories.forEach(c => {
        activeCats[c.code] = true
        catColorMap[c.code] = c.color
        catLabelMap[c.code] = c.label
      })
      this.setData({
        currentSite: site,
        points,
        categories,
        activeCats,
        catColorMap,
        catLabelMap,
        centerLng: parseFloat(site.centerLng),
        centerLat: parseFloat(site.centerLat),
        scale: site.zoom || 15,
        showLabel: (site.zoom || 15) >= LABEL_MIN_SCALE,
      })
      this.refreshMarkers()
    } catch (e) {
      wx.showToast({ title: e.message || '加载遗址数据失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 根据类别筛选刷新 markers 与列表
  // 静态圆点图标 + customCallout 引线标签；markers 仅在筛选/标签阈值变化时重建
  refreshMarkers() {
    const { points, activeCats, showLabel, keyword } = this.data
    const kw = (keyword || '').trim().toLowerCase()
    const matchesKeyword = p => {
      if (!kw) return true
      const categoryLabel = (ALL_CATEGORIES[p.category] || {}).label || p.category
      return [p.name, p.area, categoryLabel]
        .some(text => String(text || '').toLowerCase().includes(kw))
    }
    const filtered = points.filter(p => activeCats[p.category] && matchesKeyword(p))
    const display = showLabel ? 'ALWAYS' : 'BYCLICK'
    const markers = filtered.map(p => ({
      id: p.id,
      latitude: p.latNum,
      longitude: p.lngNum,
      // 图标画布 64px、实心核占 53%，按 40 渲染后圆点约 21px，
      // 在卫星图上清晰可辨（旧的 26 配 96px 画布只剩 8px，几乎看不见）
      width: 40,
      height: 40,
      iconPath: `/assets/markers/mk_${p.category}_${MARKER_FRAME}.png`,
      anchor: { x: 0.5, y: 0.5 },
      pointName: p.name,        // 供 customCallout 渲染（不能叫 label，会触发内置标签）
      customCallout: {
        display,
        anchorX: 0,
        // 回退到 0：此前设 -12 试图让引线末端落在圆点顶部，
        // 但微信对 customCallout 偏移的基准与文档描述不符，真机上标签与圆点
        // 明显分离。0 为默认锚定（旧版对齐正常时的值），不再偏移。
        anchorY: 0,
      },
    }))
    this.setData({ filteredPoints: filtered, markers })
  },

  // 搜索输入：本地即时过滤，200ms 防抖，避免每个字符都重建 markers
  onSearchInput(e) {
    const keyword = e.detail.value || ''
    this.setData({ keyword })
    if (this.searchTimer) clearTimeout(this.searchTimer)
    this.searchTimer = setTimeout(() => {
      this.searchTimer = null
      this.refreshMarkers()
    }, 200)
  },

  // 键盘确认时立即过滤，不等防抖结束
  onSearchConfirm() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
      this.searchTimer = null
    }
    this.refreshMarkers()
  },

  clearSearch() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
      this.searchTimer = null
    }
    this.setData({ keyword: '' })
    this.refreshMarkers()
  },

  // 视野变化：按缩放级别自动显示/隐藏名称标签
  onRegionChange(e) {
    if (e.type !== 'end') return
    const ctx = wx.createMapContext('heritageMap', this)
    ctx.getScale({
      success: res => {
        const showLabel = (res.scale || 0) >= LABEL_MIN_SCALE
        if (showLabel !== this.data.showLabel) {
          this.setData({ showLabel })
          this.refreshMarkers()
        }
      }
    })
  },

  // 切换类别
  toggleCat(e) {
    const code = e.currentTarget.dataset.code
    const activeCats = { ...this.data.activeCats }
    activeCats[code] = !activeCats[code]
    this.setData({ activeCats })
    this.refreshMarkers()
  },

  // 点击地图圆点：先弹出文物详情，用户再点「导航」
  onMarkerTap(e) {
    const markerId = e.detail.markerId
    const point = this.data.points.find(p => p.id === markerId)
    if (!point) return
    this.setData({ activePointId: markerId, detailPoint: point, detailVisible: true })
  },

  // 关闭详情弹框
  closeDetail() {
    this.setData({ detailVisible: false })
  },

  // 详情弹框内点「导航」
  navFromDetail() {
    const p = this.data.detailPoint
    this.setData({ detailVisible: false })
    if (!p) return
    this.openNativeNav(p)
  },

  // 阻止冒泡：点面板内部不关闭弹框
  noop() {},

  // 调起本机地图导航（微信内置地图，可一键唤起高德/百度/腾讯）
  openNativeNav(p) {
    wx.openLocation({
      latitude: p.latNum,
      longitude: p.lngNum,
      name: p.name,
      address: p.area || '',
      scale: 18,
      fail: () => wx.showToast({ title: '打开地图失败', icon: 'none' })
    })
  },

  // 列表项长按：弹出导航方式选择（微信/高德/百度/复制坐标）
  onItemLongPress(e) {
    const id = e.currentTarget.dataset.id
    const point = this.data.points.find(p => p.id === id)
    if (!point) return
    this.setData({ activePointId: id, navTarget: point, navVisible: true })
  },

  // 切换底图：3D 标准地图 / 卫星地图（选择会记住）
  setMapMode(e) {
    const mode = e.currentTarget.dataset.mode
    if (!mode || mode === this.data.mapMode) return
    this.setData({ mapMode: mode })
    wx.setStorageSync('mapMode', mode)
    wx.vibrateShort && wx.vibrateShort({ type: 'light', fail: () => {} })
  },

  // 导航选择（TDesign action-sheet 的 selected 事件结构为 { selected, index }）
  onNavSelect(e) {
    const item = e.detail.selected || {}
    const value = item.value
    const p = this.data.navTarget
    this.setData({ navVisible: false })
    if (!p) return

    if (value === 'wx') {
      this.openNativeNav(p)
    } else if (value === 'amap' || value === 'baidu') {
      // 高德/百度 H5 导航页，页面会尝试拉起对应 App
      const url = value === 'amap'
        ? `https://uri.amap.com/navigation?to=${p.lngNum},${p.latNum},${encodeURIComponent(p.name)}&mode=car&src=brainzhao.site`
        : `https://api.map.baidu.com/direction?destination=latlng:${p.latNum},${p.lngNum}|name:${encodeURIComponent(p.name)}&mode=driving&coord_type=gcj02&output=html&src=brainzhao.site`
      wx.navigateTo({
        url: `/pages/nav/nav?url=${encodeURIComponent(url)}`,
        fail: () => wx.showToast({ title: '打开导航失败', icon: 'none' })
      })
    } else if (value === 'copy') {
      wx.setClipboardData({
        data: `${p.lngNum},${p.latNum}`,
        success: () => wx.showToast({ title: '坐标已复制', icon: 'success' })
      })
    }
  },

  onNavCancel() {
    this.setData({ navVisible: false })
  },

  // 列表点击 → 飞到点位
  flyToPoint(e) {
    const id = e.currentTarget.dataset.id
    const p = this.data.points.find(pt => pt.id === id)
    if (!p) return
    this.setData({
      activePointId: id,
      centerLng: p.lngNum,
      centerLat: p.latNum,
      scale: 17,
    })
  },

  // 抽屉开关
  toggleDrawer() {
    this.setData({ drawerOpen: !this.data.drawerOpen })
  },

  // 页面卸载时清理搜索防抖定时器
  onUnload() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
      this.searchTimer = null
    }
  },

  // 返回上一页
  goBack() {
    wx.navigateBack({ delta: 1, fail: () => wx.switchTab({ url: '/pages/index/index' }) })
  },

  // 遗址切换（chip 点击）
  onSiteTap(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const site = this.data.sites[idx]
    if (!site || idx === this.data.activeSiteIndex) return
    this.setData({ activeSiteIndex: idx })
    this.loadSite(site.id)
  },
})
