const app = getApp()

Page({
  data: {
    theme: 'dark',
    themeSetting: 'auto',
    systemThemeText: ''
  },

  onLoad() {
    app.onThemeChange(theme => {
      const sys = app.globalData.systemTheme || theme
      this.setData({
        theme,
        themeSetting: app.globalData.themeSetting,
        systemThemeText: sys === 'light' ? '当前浅色' : '当前深色'
      })
      this.applyNavBar(theme)
    })
  },

  setTheme(e) {
    const setting = e.currentTarget.dataset.theme
    app.setThemeSetting(setting)
    // app.setThemeSetting 内部会广播，onThemeChange 回调已更新 UI
    wx.showToast({
      title: setting === 'auto' ? '已跟随系统' : setting === 'dark' ? '已切换深色' : '已切换浅色',
      icon: 'none',
      duration: 1200
    })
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
  }
})
