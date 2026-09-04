const app = getApp()

/**
 * 统一请求封装，后端返回 { code: 200, data: ... }
 */
function request(path, method = 'GET', data = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: app.globalData.baseUrl + path,
      method,
      data,
      header: { 'content-type': 'application/json' },
      success: res => {
        if (res.statusCode === 200 && res.data && res.data.code === 200) {
          resolve(res.data.data)
        } else {
          const msg = (res.data && res.data.msg) || `请求失败(${res.statusCode})`
          reject(new Error(msg))
        }
      },
      fail: err => reject(err)
    })
  })
}

module.exports = {
  // 遗址列表
  getSites: () => request('/heritage/sites'),
  // 遗址详情
  getSite: (id) => request(`/heritage/site/${id}`),
  // 某遗址下全部坐标点
  getPoints: (id) => request(`/heritage/site/${id}/points`)
}
