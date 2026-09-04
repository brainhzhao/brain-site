App({
  globalData: {
    // 后端 API 基址（需在小程序后台「开发设置-服务器域名」配置 request 合法域名）
    baseUrl: 'https://www.brainzhao.site/api',
    theme: 'dark',        // 当前生效主题: dark | light
    themeSetting: 'auto'  // 用户设置: auto | dark | light
  },

  onLaunch() {
    const setting = wx.getStorageSync('theme') || 'auto'
    this.globalData.themeSetting = setting
    this.resolveTheme()

    // 跟随手机系统主题变化
    if (wx.onThemeChange) {
      wx.onThemeChange(res => {
        this.globalData.systemTheme = res.theme
        if (this.globalData.themeSetting === 'auto') {
          this.resolveTheme()
        }
      })
    }
  },

  // 按设置解析出实际主题并广播
  resolveTheme() {
    let theme = this.globalData.themeSetting
    if (theme === 'auto') {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      theme = info.theme || 'dark'
    }
    if (theme === this.globalData.theme) return
    this.globalData.theme = theme
    if (this._cbs) this._cbs.forEach(cb => cb(theme))
  },

  // 用户切换主题设置
  setThemeSetting(setting) {
    wx.setStorageSync('theme', setting)
    this.globalData.themeSetting = setting
    this.resolveTheme()
  },

  // 页面订阅主题变化（订阅时会立即回调一次当前主题）
  onThemeChange(cb) {
    if (!this._cbs) this._cbs = []
    this._cbs.push(cb)
    cb(this.globalData.theme)
  }
})
