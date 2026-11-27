import request from '@/utils/request'

// 实时告警列表（外网中断/接口异常/门锁失败/维修超时/挂账超限/夜审阻断/长短款/账本不一致）
export function activeAlerts(storeId) {
  return request({ url: '/hotel/opsConsole/alerts', method: 'get', params: { storeId } })
}

// 同步与接口健康总览（管理员）
export function opsOverview(storeId) {
  return request({ url: '/hotel/ops/overview', method: 'get', params: { storeId } })
}

// 接口监控明细（管理员）
export function interfaceMonitor(storeId) {
  return request({ url: '/hotel/opsConsole/monitor', method: 'get', params: { storeId } })
}

// 告警处理（1确认 2处理 4忽略）
export function handleAlarm(alarmId, toStatus, result) {
  return request({ url: '/hotel/opsConsole/handleAlarm', method: 'post', params: { alarmId, toStatus, result } })
}

// 同步冲突列表（未处理，管理员）
export function syncConflicts(storeId) {
  return request({ url: '/hotel/ops/conflicts', method: 'get', params: { storeId } })
}
