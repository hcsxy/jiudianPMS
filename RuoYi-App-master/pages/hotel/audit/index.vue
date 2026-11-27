<template>
  <view class="na">
    <view class="hero">
      <view class="hero-row">
        <text class="hero-title">夜审状态</text>
        <text class="hero-store" v-if="storeName">{{ storeName }}</text>
      </view>
      <view class="biz" v-if="d">
        <text class="biz-date">{{ d.bizDate }}</text>
        <text class="biz-k">当前营业日</text>
      </view>
      <view class="badge" :class="done ? 'ok' : 'wait'">
        <text class="badge-t">{{ done ? '今日已完成夜审' : '今日待夜审' }}</text>
      </view>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:nightAudit:list 权限</view>

    <block v-else-if="d">
      <!-- 房数概览 -->
      <view class="grid4">
        <view class="kpi"><text class="kpi-v c-blue">{{ d.stayRoom || 0 }}</text><text class="kpi-k">在住</text></view>
        <view class="kpi"><text class="kpi-v c-cyan">{{ d.leaveRoom || 0 }}</text><text class="kpi-k">预离</text></view>
        <view class="kpi"><text class="kpi-v c-orange">{{ d.arrival || 0 }}</text><text class="kpi-k">今日抵店</text></view>
        <view class="kpi"><text class="kpi-v c-purple">{{ d.saleRoom || 0 }}</text><text class="kpi-k">已售</text></view>
      </view>

      <!-- 上次夜审 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">上次夜审</text></view>
        <block v-if="d.lastAuditDate">
          <view class="row"><text class="k">营业日</text><text class="v">{{ d.lastAuditDate }}</text></view>
          <view class="row"><text class="k">批次号</text><text class="v">{{ d.lastAuditNo || '—' }}</text></view>
          <view class="row"><text class="k">完成时间</text><text class="v">{{ d.lastAuditTime || '—' }}</text></view>
        </block>
        <view v-else class="mini-empty">暂无历史夜审记录</view>
      </view>

      <!-- 阻断项 -->
      <view class="card">
        <view class="card-hd">
          <text class="card-title">夜审阻断项</text>
          <text class="cnt" :class="blocks.length ? 'red' : 'green'">{{ blocks.length }} 项</text>
        </view>
        <view v-if="!blocks.length" class="ok-tip">前置检查全部通过，可执行夜审</view>
        <view class="bk" v-for="(b, i) in blocks" :key="'b'+i">
          <view class="bk-hd">
            <text class="bk-dot"></text>
            <text class="bk-name">{{ b.checkName }}</text>
            <text class="bk-num">{{ b.bizCount }}</text>
          </view>
          <text class="bk-tip">{{ tipOf(b.checkCode) }}</text>
        </view>
      </view>
      <view class="foot">移动端仅呈现夜审状态，执行夜审请在门店收银/夜审控制台操作</view>
    </block>
  </view>
</template>

<script>
import { auditStatus, optionStoreSelect } from '@/api/hotel/room'

export default {
  data() {
    return { loading: true, allowed: true, storeId: null, storeName: '', d: null }
  },
  computed: {
    done() { return !!(this.d && this.d.todayAudited) },
    blocks() { return (this.d && this.d.pendingBlocks) || [] }
  },
  onLoad(options) {
    if (options && options.storeId) {
      this.storeId = options.storeId
      this.storeName = options.storeName ? decodeURIComponent(options.storeName) : ''
      this.load()
    } else {
      optionStoreSelect().then(res => {
        const list = res.data || []
        if (list.length) { this.storeId = list[0].storeId; this.storeName = list[0].storeName }
        this.load()
      }).catch(() => this.load())
    }
  },
  onPullDownRefresh() {
    this.load().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    tipOf(code) {
      const m = {
        UNASSIGNED: '今日抵店未排房，请为预订单排房',
        UNBALANCE: '存在已结账但余额不为0的账套',
        LEAVE_NO_OUT: '该走未走（超期在住），需续住或离店',
        OVERBOOK: '渠道超售，需回收库存或转订单',
        SYNC_CONFLICT: '存在待处理同步冲突，需人工裁决',
        LONG_CREDIT: '长期挂账未清，需催收',
        NO_DEPOSIT: '在住无押金',
        INVOICE: '当日结账未开票',
        PAYING: '存在待支付订单，需先对账'
      }
      return m[code] || '该项阻断夜审，请先处理'
    },
    load() {
      if (!this.$auth.hasPermi('hotel:nightAudit:list')) { this.allowed = false; this.loading = false; return Promise.resolve() }
      this.loading = true
      return auditStatus(this.storeId).then(res => {
        this.d = res.data || null
      }).catch(() => { this.d = null }).then(() => { this.loading = false })
    }
  }
}
</script>

<style lang="scss" scoped>
.na { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 30rpx 44rpx; }
.hero-row { display: flex; justify-content: space-between; align-items: center; }
.hero-title { color: $pms-hero-title; font-size: 34rpx; font-weight: 700; }
.hero-store { color: $pms-hero-chip-tx; font-size: 24rpx; background: $pms-hero-chip-bg; border: 1rpx solid $pms-hero-chip-bd; padding: 8rpx 22rpx; border-radius: 30rpx; }
.biz { display: flex; flex-direction: column; align-items: center; margin-top: 34rpx; }
.biz-date { color: #fff; font-size: 56rpx; font-weight: 700; letter-spacing: 2rpx; }
.biz-k { color: rgba(255,255,255,.7); font-size: 22rpx; margin-top: 6rpx; }
.badge { align-self: center; margin-top: 26rpx; padding: 10rpx 34rpx; border-radius: 34rpx; }
.badge.ok { background: rgba(52,211,153,.18); border: 1rpx solid rgba(52,211,153,.5); }
.badge.wait { background: rgba(251,146,60,.18); border: 1rpx solid rgba(251,146,60,.5); }
.badge-t { color: #fff; font-size: 26rpx; font-weight: 600; }

.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.mini-empty { text-align: center; color: #b6bdca; font-size: 24rpx; padding: 20rpx 0; }
.grid4 { display: flex; flex-wrap: wrap; padding: 0 16rpx; margin-top: 16rpx; }
.kpi { width: calc(50% - 16rpx); margin: 8rpx; box-sizing: border-box; background: #fff; border-radius: 18rpx;
  display: flex; flex-direction: column; align-items: center; padding: 28rpx 0; }
.kpi-v { font-size: 44rpx; font-weight: 700; }
.c-blue { color: $pms-sky; } .c-cyan { color: $pms-green; } .c-orange { color: $pms-orange; } .c-purple { color: $pms-indigo; }
.kpi-k { font-size: 24rpx; color: #8a94a6; margin-top: 8rpx; }

.card { background: #fff; border-radius: 16rpx; margin: 16rpx 24rpx; padding: 26rpx; }
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.cnt { font-size: 24rpx; padding: 4rpx 18rpx; border-radius: 20rpx; }
.cnt.red { background: rgba(244,63,94,.12); color: $pms-red; }
.cnt.green { background: rgba(52,211,153,.14); color: #059669; }
.row { display: flex; justify-content: space-between; font-size: 26rpx; padding: 12rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.k { color: #9aa4b2; }
.v { color: #1f2937; }
.ok-tip { font-size: 26rpx; color: #059669; text-align: center; padding: 24rpx 0; }

.bk { padding: 18rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.bk-hd { display: flex; align-items: center; }
.bk-dot { width: 14rpx; height: 14rpx; border-radius: 50%; background: $pms-red; margin-right: 14rpx; }
.bk-name { flex: 1; font-size: 28rpx; color: #1f2937; font-weight: 600; }
.bk-num { font-size: 28rpx; color: $pms-red; font-weight: 700; }
.bk-tip { display: block; font-size: 24rpx; color: #8a94a6; margin-top: 8rpx; padding-left: 28rpx; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 20rpx; padding: 0 30rpx; }
</style>
