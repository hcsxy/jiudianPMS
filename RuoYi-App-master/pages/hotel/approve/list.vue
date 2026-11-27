<template>
  <view class="apv">
    <view class="bar">
      <text class="bar-title">待我授权</text>
      <text class="scan" @click="doScan">扫码授权</text>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无审批权限（hotel:approve:list）</view>
    <view v-else-if="!list.length" class="empty">暂无待审批的敏感操作</view>

    <scroll-view v-else scroll-y class="list">
      <view class="card" v-for="(it, i) in list" :key="i" @click="goDetail(it)">
        <view class="hd">
          <text class="biz">{{ it.bizName }}</text>
          <text class="amt">¥{{ money(it.amount) }}</text>
        </view>
        <view class="row"><text class="k">申请单号</text><text class="v">{{ it.approveNo }}</text></view>
        <view class="row"><text class="k">申请人</text><text class="v">{{ it.applyUserName }}</text></view>
        <view class="row"><text class="k">关联单号</text><text class="v">{{ it.bizNo || '—' }}</text></view>
        <view class="row"><text class="k">申请时间</text><text class="v">{{ fmt(it.applyTime) }}</text></view>
        <view class="foot">
          <text class="status st-pending">{{ it.statusName }}</text>
          <text class="more">查看详情 ›</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { optionStoreSelect } from '@/api/hotel/room'
import { pendingApprove, scanApprove } from '@/api/hotel/approve'

export default {
  data() {
    return { loading: true, allowed: true, storeId: null, list: [] }
  },
  onShow() {
    this.init()
  },
  onPullDownRefresh() {
    this.load().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    money(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) },
    fmt(t) { return t ? String(t).substring(0, 16) : '—' },
    init() {
      if (!this.$auth.hasPermi('hotel:approve:list')) { this.allowed = false; this.loading = false; return }
      optionStoreSelect().then(res => {
        const list = res.data || []
        if (list.length) this.storeId = list[0].storeId
        this.load()
      }).catch(() => this.load())
    },
    load() {
      this.loading = true
      return pendingApprove({ storeId: this.storeId }).then(res => {
        this.list = res.data || []
      }).catch(() => { this.list = [] }).then(() => { this.loading = false })
    },
    goDetail(it) {
      uni.navigateTo({ url: '/pages/hotel/approve/detail?approveId=' + it.approveId })
    },
    doScan() {
      uni.scanCode({
        success: r => {
          const token = r.result || ''
          if (!token) { uni.showToast({ title: '二维码无效', icon: 'none' }); return }
          this.confirmScan(token)
        },
        fail: () => { uni.showToast({ title: '已取消扫码', icon: 'none' }) }
      })
    },
    confirmScan(token) {
      uni.showModal({
        title: '扫码授权',
        content: '确认通过该敏感操作授权？',
        success: m => {
          if (!m.confirm) return
          scanApprove(token, true, '移动端扫码通过').then(res => {
            uni.showToast({ title: '授权成功', icon: 'success' })
            this.load()
          }).catch(() => {})
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.apv { min-height: 100vh; background: $pms-page-bg; }
.bar { display: flex; justify-content: space-between; align-items: center; background: $pms-hero-glow, $pms-hero-bg; padding: 28rpx 30rpx; }
.bar-title { color: $pms-hero-title; font-size: 32rpx; font-weight: 700; }
.scan { color: $pms-hero-chip-tx; font-size: 26rpx; background: $pms-hero-chip-bg; border: 1rpx solid $pms-hero-chip-bd; padding: 10rpx 26rpx; border-radius: 30rpx; }
.state, .empty { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 100rpx 0; }
.list { padding: 20rpx 24rpx; }
.card { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 20rpx; }
.hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
.biz { font-size: 32rpx; font-weight: 700; color: #1f2937; }
.amt { font-size: 36rpx; font-weight: 700; color: #dc2626; }
.row { display: flex; justify-content: space-between; font-size: 24rpx; padding: 8rpx 0; }
.k { color: #9aa4b2; }
.v { color: #4b5563; }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid #f0f2f6; }
.status { font-size: 24rpx; padding: 6rpx 18rpx; border-radius: 20rpx; }
.st-pending { background: rgba(217,119,6,.12); color: #d97706; }
.more { font-size: 24rpx; color: $pms-indigo; }
</style>
