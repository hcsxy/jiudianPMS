import request from '@/utils/request'

// 门店下拉（集团/老板账号切换门店；此接口无权限限制，也用于默认门店兜底）
export function optionStoreSelect() {
  return request({
    url: '/hotel/store/optionselect',
    method: 'get'
  })
}

// 房态概览卡（出租率/在住/脏房/维修/待清洁，不含房间明细）
export function roomSummary(storeId) {
  return request({
    url: '/hotel/roomStatus/summary',
    method: 'get',
    params: { storeId }
  })
}

// 夜审工作台状态（当前营业日、是否已过、待办阻断项）
export function auditStatus(storeId) {
  return request({
    url: '/hotel/auditConsole/status',
    method: 'get',
    params: { storeId }
  })
}
