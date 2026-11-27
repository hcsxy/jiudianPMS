import request from '@/utils/request'

// 待我审批列表（敏感操作：减免/免单/冲账/反结账/调账/强制夜审/提额）
export function pendingApprove(query) {
  return request({ url: '/hotel/approve/pending', method: 'get', params: query })
}

// 审批查询（全状态，供审计追溯）
export function listApprove(query) {
  return request({ url: '/hotel/approve/list', method: 'get', params: query })
}

// 审批单详情
export function approveDetail(approveId) {
  return request({ url: '/hotel/approve/detail', method: 'get', params: { approveId } })
}

// PC/移动端手动审批（通过/驳回）
export function auditApprove(approveId, pass, opinion) {
  return request({ url: '/hotel/approve/audit', method: 'post', params: { approveId, pass, opinion } })
}

// 移动端扫码审批（一次性令牌直接完成，最贴合"店长扫码授权"需求）
export function scanApprove(qrToken, pass, opinion) {
  return request({ url: '/hotel/approve/scan', method: 'post', params: { qrToken, pass, opinion } })
}

// 当前生效的敏感操作授权阈值
export function approveThresholds(storeId) {
  return request({ url: '/hotel/approve/thresholds', method: 'get', params: { storeId } })
}

// 审批中心统计（风控看板）
export function approveStat(query) {
  return request({ url: '/hotel/approve/stat', method: 'get', params: query })
}
