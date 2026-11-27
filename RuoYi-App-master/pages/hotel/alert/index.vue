<template>
  <view class="alert">
    <!-- 汇总 -->
    <view class="sum">
      <view class="sum-item">
        <text class="sum-v">{{ ov.alarmCount || 0 }}</text>
        <text class="sum-k">未处理告警</text>
      </view>
      <view class="sum-item">
        <text class="sum-v">{{ ov.abnormalCount || 0 }}</text>
        <text class="sum-k">异常接口</text>
      </view>
      <view class="sum-item">
        <text class="sum-v">{{ ov.avgSuccessRate || '—' }}<text class="sum-unit" v-if="ov.avgSuccessRate">%</text></text>
        <text class="sum-k">平均连通率</text>
      </view>
    </view>

    <view class="tabs">
      <text class="tab" :class="{ on: tab === 'alarm' }" @click="tab = 'alarm'">告警记录</text>
      <text class="tab" :class="{ on: tab === 'iface' }" @click="tab = 'iface'">接口状态</text>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:ops:alert 权限，无法查看预警</view>

    <block v-else>
      <!-- 告警记录 -->
      <scroll-view v-if="tab === 'alarm'" scroll-y class="list">
        <view v-if="!alarms.length" class="empty">当前没有未处理告警，一切正常</view>
        <view class="al" v-for="(a, i) in alarms" :key="'a'+i">
          <view class="al-hd">
            <text class="lv" :class="'lv' + (a.alarmLevel || '3')">L{{ a.alarmLevel || '-' }}</text>
            <text class="al-title">{{ a.title || typeName(a.alarmType) }}</text>
          </view>
          <text class="al-content">{{ a.content }}</text>
          <view class="al-meta">
            <text class="al-biz" v-if="a.bizNo">关联：{{ a.bizNo }}</text>
            <text class="al-time">{{ a.createTime }}</text>
          </view>
          <view class="al-acts">
            <text class="act act-ok" @click="doHandle(a, '1')">确认</text>
            <text class="act act-done" @click="doHandle(a, '2')">处理</text>
            <text class="act act-ign" @click="doHandle(a, '4')">忽略</text>
          </view>
        </view>
      </scroll-view>

      <!-- 接口状态 -->
      <scroll-view v-else scroll-y class="list">
        <view v-if="!interfaces.length" class="empty">暂无接口监控数据</view>
        <view class="if" v-for="(it, i) in interfaces" :key="'i'+i">
          <view class="if-hd">
            <text class="if-name">{{ it.interfaceName }}</text>
            <text class="dot" :class="'st' + it.connStatus"></text>
            <text class="if-status" :class="'st' + it.connStatus">{{ it.connStatusName }}</text>
          </view>
          <view class="if-bar"><view class="if-fill" :class="'st' + it.connStatus" :style="'width:' + (parseFloat(it.successRate)||0) + '%'"></view></view>
          <view class="if-meta">
            <text>连通率 {{ it.successRate == null ? '—' : it.successRate + '%' }}</text>
            <text>成 {{ it.successCount }} / 败 {{ it.failCount }}</text>
            <text>均耗时 {{ it.avgCostMs }}ms</text>
          </view>
          <text class="if-tip" v-if="it.tipMsg">{{ it.tipMsg }}</text>
        </view>
      </scroll-view>
    </block>
  </view>
</template>

<script>
import { optionStoreSelect } from '@/api/hotel/room'
import { interfaceMonitor, handleAlarm } from '@/api/hotel/alert'

export default {
  data() {
    return {
      loading: true,
      allowed: true,
      storeId: null,
      tab: 'alarm',
      ov: {},
      alarms: [],
      interfaces: []
    }
  },
  onLoad(options) {
    if (options && options.storeId) {
      this.storeId = options.storeId
      this.load()
    } else {
      optionStoreSelect().then(res => {
        const list = res.data || []
        if (list.length) this.storeId = list[0].storeId
        this.load()
      }).catch(() => this.load())
    }
  },
  onPullDownRefresh() {
    this.load().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    typeName(t) {
      const m = { iface: '接口异常', repair: '维修超时', night: '夜审阻断', diff: '长短款', ledger: '账本不一致', credit: '挂账超限', lock: '门锁失败' }
      return m[t] || (t || '告警')
    },
    load() {
      if (!this.$auth.hasPermi('hotel:ops:alert')) {
        this.allowed = false
        this.loading = false
        return Promise.resolve()
      }
      this.loading = true
      return interfaceMonitor(this.storeId).then(res => {
        const d = res.data || {}
        this.ov = d
        this.alarms = d.alarms || []
        this.interfaces = d.interfaces || []
      }).catch(() => {}).then(() => { this.loading = false })
    },
    doHandle(a, toStatus) {
      const map = { '1': '已确认', '2': '已处理', '4': '已忽略' }
      uni.showModal({
        title: '处理告警',
        content: '确定将该告警标记为「' + map[toStatus] + '」？',
        success: r => {
          if (!r.confirm) return
          handleAlarm(a.alarmId, toStatus, map[toStatus]).then(() => {
            uni.showToast({ title: '已' + map[toStatus], icon: 'success' })
            this.load()
          }).catch(() => {})
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.alert { min-height: 100vh; background: $pms-page-bg; }
.sum { display: flex; background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 0; }
.sum-item { flex: 1; display: flex; flex-direction: column; align-items: center; }
.sum-v { color: #fff; font-size: 48rpx; font-weight: 700; }
.sum-unit { font-size: 24rpx; }
.sum-k { color: rgba(255,255,255,.8); font-size: 24rpx; margin-top: 6rpx; }

.tabs { display: flex; background: #fff; }
.tab { flex: 1; text-align: center; padding: 26rpx 0; font-size: 28rpx; color: #6b7280; }
.tab.on { color: $pms-indigo; font-weight: 600; border-bottom: 4rpx solid $pms-indigo; }

.state, .empty { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.list { padding: 20rpx 24rpx; }

.al { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 20rpx; }
.al-hd { display: flex; align-items: center; }
.lv { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 8rpx; margin-right: 12rpx; color: #fff; }
.lv1 { background: #dc2626; } .lv2 { background: #ea580c; } .lv3 { background: #6b7280; }
.al-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.al-content { display: block; font-size: 26rpx; color: #4b5563; margin-top: 12rpx; line-height: 1.5; }
.al-meta { display: flex; justify-content: space-between; margin-top: 12rpx; font-size: 22rpx; color: #9aa4b2; }
.al-acts { display: flex; gap: 16rpx; margin-top: 18rpx; }
.act { font-size: 24rpx; padding: 10rpx 28rpx; border-radius: 30rpx; }
.act-ok { background: rgba(99,102,241,.12); color: $pms-indigo; }
.act-done { background: rgba(52,211,153,.14); color: #059669; }
.act-ign { background: #eef0f5; color: #6b7280; }

.if { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 18rpx; }
.if-hd { display: flex; align-items: center; }
.if-name { font-size: 28rpx; font-weight: 600; color: #1f2937; margin-right: 12rpx; }
.dot { width: 16rpx; height: 16rpx; border-radius: 50%; margin-right: 8rpx; background: #22c55e; }
.if-status { font-size: 24rpx; color: #22c55e; }
.if-status.st2 { color: #dc2626; } .if-status.st3 { color: #ea580c; } .if-status.st4 { color: #7c3aed; }
.dot.st2 { background: #dc2626; } .dot.st3 { background: #ea580c; } .dot.st4 { background: #7c3aed; }
.if-bar { height: 12rpx; background: #f0f2f6; border-radius: 8rpx; overflow: hidden; margin: 16rpx 0 10rpx; }
.if-fill { height: 100%; border-radius: 8rpx; background: #22c55e; }
.if-fill.st2 { background: #dc2626; } .if-fill.st3 { background: #ea580c; } .if-fill.st4 { background: #7c3aed; }
.if-meta { display: flex; justify-content: space-between; font-size: 22rpx; color: #9aa4b2; }
.if-tip { display: block; font-size: 22rpx; color: #b45309; margin-top: 10rpx; background: rgba(234,88,12,.08); padding: 8rpx 12rpx; border-radius: 8rpx; }
</style>
