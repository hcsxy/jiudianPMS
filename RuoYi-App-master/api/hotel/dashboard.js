import request from '@/utils/request'

// 门店驾驶舱（实时口径：房态+收入+结构+待办+昨日环比）
export function storeBoard(query) {
  return request({
    url: '/hotel/bi/store',
    method: 'get',
    params: query
  })
}

// 集团驾驶舱（多店对比 + 排名 + 风控/敏感操作/AR-AP）
export function groupBoard(query) {
  return request({
    url: '/hotel/bi/group',
    method: 'get',
    params: query
  })
}

// 经营趋势（近 N 天，读夜审日报权威口径）
export function trend(query) {
  return request({
    url: '/hotel/bi/trend',
    method: 'get',
    params: query
  })
}

// 财务驾驶舱（收入结构 + 支付方式 + AR/AP 账龄 + 风控）
export function financeBoard(query) {
  return request({
    url: '/hotel/bi/finance',
    method: 'get',
    params: query
  })
}
