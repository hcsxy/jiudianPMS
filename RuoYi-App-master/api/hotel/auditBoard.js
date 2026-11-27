import request from '@/utils/request'

// 集团中央稽核看板总览（异常冲账率/免单/反结账/大额挂账 + 门店排行 + 经手人排行）
export function auditBoard(query) {
  return request({ url: '/hotel/auditBoard/board', method: 'get', params: query })
}

export default { auditBoard }
