Component({
  properties: {
    active: {
      type: String,
      value: 'map'
    }
  },

  methods: {
    onTap(e) {
      const key = e.currentTarget.dataset.key
      if (key === this.data.active) return
      const url = key === 'mine' ? '/pages/mine/mine' : '/pages/index/index'
      wx.redirectTo({
        url,
        fail: () => wx.reLaunch({ url })
      })
    }
  }
})
