const api = require('../../utils/api')
const app = getApp()

Page({
  data: {
    sites: [],
    loading: true,
    theme: 'dark'
  },

  onLoad() {
    app.onThemeChange(theme => {
      this.setData({ theme })
      this.applyNavBar(theme)
    })
    this.loadSites()
  },

  applyNavBar(theme) {
    wx.setBackgroundColor({
      backgroundColor: theme === 'light' ? '#f2f3f7' : '#0a0a1a'
    })
    wx.setNavigationBarColor({
      frontColor: theme === 'light' ? '#000000' : '#ffffff',
      backgroundColor: theme === 'light' ? '#f2f3f7' : '#0a0a1a',
      animation: { duration: 200, timingFunc: 'easeIn' }
    })
  },

  async loadSites() {
    this.setData({ loading: true })
    try {
      const sites = await api.getSites()
      this.setData({ sites: sites || [] })
    } catch (e) {
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  goMap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/map/map?siteId=${id}` })
  }
})
