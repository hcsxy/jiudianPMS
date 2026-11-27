<template>
  <view class="rm">
    <view class="hero">
      <view class="hero-top">
        <text class="store">{{ storeName || '当前门店' }}</text>
        <text class="biz" v-if="d && d.bizDate">营业日 {{ d.bizDate }}</text>
      </view>
      <view class="occ-row">
        <view class="occ-ring" :style="ringStyle">
          <view class="occ-in">
            <text class="occ-v">{{ occ }}<text class="occ-pct">%</text></text>
            <text class="occ-k">出租率</text>
          </view>
        </view>
        <view class="occ-side">
          <view class="side-item"><text class="side-v c-w">{{ d.stayCount || 0 }}</text><text class="side-k">在住</text></view>
          <view class="side-item"><text class="side-v c-b">{{ d.roomTotal || 0 }}</text><text class="side-k">总房</text></view>
          <view class="side-item"><text class="side-v c-o">{{ d.waitCleanCount || 0 }}</text><text class="side-k">待清洁</text></view>
        </view>
      </view>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:roomStatus:list 权限</view>

    <block v-else>
      <view class="card">
        <view class="card-title">房态分布</view>
        <view class="stat-grid">
          <view class="stat" v-for="(s, i) in statList" :key="i">
            <view class="stat-dot" :style="'background:' + s.color"></view>
            <text class="stat-v">{{ s.value }}</text>
            <text class="stat-k">{{ s.label }}</text>
          </view>
        </view>
      </view>

      <view class="card">
        <view class="card-title">可售房提示</view>
        <view class="sale">
          <text class="sale-big">空净 {{ stat.VC || 0 }}</text>
          <text class="sale-tip">VC 空净房为当前可直接售卖房源；脏房（VD）需客房清洁后转为可售。</text>
        </view>
      </view>
      <view class="foot">数据实时读房态图，仅供参考，售卖以接待工作台为准</view>
    </block>
  </view>
</template>

<script>
import { optionStoreSelect, roomSummary } from '@/api/hotel/room'

export default {
  data() {
    return {
      loading: true, allowed: true, storeId: null, storeName: '', d: {}, stat: {},
      meta: [
        { code: 'VC', label: '空净', color: '#22c55e' },
        { code: 'VD', label: '空脏', color: '#f59e0b' },
        { code: 'OC', label: '在住净', color: '#2563eb' },
        { code: 'OD', label: '在住脏', color: '#6366f1' },
        { code: 'MO', label: '维修', color: '#ef4444' },
        { code: 'SO', label: '停售', color: '#9ca3af' },
        { code: 'RQ', label: '预订', color: '#a855f7' }
      ]
    }
  },
  computed: {
    occ() {
      const v = parseFloat(this.d.occRate)
      return isNaN(v) ? 0 : Math.round(v)
    },
    ringStyle() {
      const p = this.occ
      return 'background: conic-gradient(#38bdf8 0% ' + p + '%, rgba(96,165,250,.15) ' + p + '% 100%)'
    },
    statList() {
      return this.meta.map(m => ({ label: m.label, color: m.color, value: this.stat[m.code] || 0 }))
    }
  },
  onLoad(options) {
    if (options && options.storeId) {
      this.storeId = options.storeId
      if (options.storeName) this.storeName = decodeURIComponent(options.storeName)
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
    load() {
      if (!this.$auth.hasPermi('hotel:roomStatus:list')) { this.allowed = false; this.loading = false; return Promise.resolve() }
      this.loading = true
      return roomSummary(this.storeId).then(res => {
        const data = res.data || {}
        this.d = data
        this.stat = data.stat || {}
      }).catch(() => {}).then(() => { this.loading = false })
    }
  }
}
</script>

<style lang="scss" scoped>
.rm { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 30rpx 50rpx; }
.hero-top { display: flex; justify-content: space-between; align-items: center; }
.store { color: $pms-hero-title; font-size: 32rpx; font-weight: 700; }
.biz { color: $pms-hero-sub; font-size: 24rpx; }
.occ-row { display: flex; align-items: center; margin-top: 30rpx; }
.occ-ring { width: 200rpx; height: 200rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.occ-in { width: 150rpx; height: 150rpx; border-radius: 50%; background: #14275c; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.occ-v { color: #fff; font-size: 48rpx; font-weight: 700; }
.occ-pct { font-size: 24rpx; }
.occ-k { color: rgba(255,255,255,.7); font-size: 22rpx; margin-top: 4rpx; }
.occ-side { flex: 1; display: flex; justify-content: space-around; margin-left: 20rpx; }
.side-item { display: flex; flex-direction: column; align-items: center; }
.side-v { font-size: 44rpx; font-weight: 700; color: #fff; }
.c-w, .c-b, .c-o { color: #fff; }
.side-k { color: rgba(255,255,255,.72); font-size: 24rpx; margin-top: 6rpx; }

.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.card { background: #fff; border-radius: 16rpx; margin: 20rpx 24rpx; padding: 26rpx; }
.card-title { font-size: 28rpx; font-weight: 600; color: #1f2937; margin-bottom: 20rpx; }

.stat-grid { display: flex; flex-wrap: wrap; }
.stat { width: 33.33%; display: flex; flex-direction: column; align-items: center; padding: 18rpx 0; }
.stat-dot { width: 20rpx; height: 20rpx; border-radius: 50%; }
.stat-v { font-size: 40rpx; font-weight: 700; color: #1f2937; margin: 10rpx 0 4rpx; }
.stat-k { font-size: 24rpx; color: #8a94a6; }

.sale { display: flex; flex-direction: column; }
.sale-big { font-size: 34rpx; font-weight: 700; color: $pms-sky; }
.sale-tip { font-size: 24rpx; color: #6b7280; margin-top: 12rpx; line-height: 1.5; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 10rpx; }
</style>
