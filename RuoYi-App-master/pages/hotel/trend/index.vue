<template>
  <view class="tr">
    <view class="head">
      <text class="title">经营趋势</text>
      <text class="range" v-if="d">{{ d.beginDate }} ~ {{ d.endDate }}</text>
    </view>

    <view class="seg">
      <text class="seg-i" :class="{ on: days === 7 }" @click="switchDays(7)">近7天</text>
      <text class="seg-i" :class="{ on: days === 30 }" @click="switchDays(30)">近30天</text>
      <text class="seg-i" :class="{ on: days === 90 }" @click="switchDays(90)">近90天</text>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:bi:query 权限</view>

    <block v-else>
      <!-- 日均概览 -->
      <view class="avg">
        <view class="avg-i">
          <text class="avg-v">¥{{ money(avg.avgTotalFee) }}</text>
          <text class="avg-k">日均营收</text>
        </view>
        <view class="avg-i">
          <text class="avg-v">{{ fix(avg.avgOccRate) }}%</text>
          <text class="avg-k">平均出租率</text>
        </view>
        <view class="avg-i">
          <text class="avg-v">¥{{ money(avg.avgAdr) }}</text>
          <text class="avg-k">均价 ADR</text>
        </view>
      </view>

      <!-- 营收柱状图 -->
      <view class="card">
        <view class="card-title">每日营收</view>
        <view v-if="tip" class="empty">{{ tip }}</view>
        <scroll-view v-else scroll-x class="chart-x">
          <view class="chart">
            <view class="col" v-for="(s, i) in series" :key="i">
              <text class="col-val">{{ kMoney(s.totalFee) }}</text>
              <view class="bar-wrap">
                <view class="bar" :style="'height:' + barH(s.totalFee) + 'rpx'"></view>
              </view>
              <text class="col-day">{{ dayLabel(s.bizDate) }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 出租率折线（条形近似） -->
      <view class="card">
        <view class="card-title">出租率</view>
        <view v-if="!series.length" class="empty">暂无数据</view>
        <view class="occ-list" v-else>
          <view class="occ-row2" v-for="(s, i) in series.slice(-10)" :key="'o'+i">
            <text class="occ-day">{{ dayLabel(s.bizDate) }}</text>
            <view class="occ-track"><view class="occ-fill" :style="'width:' + (parseFloat(s.occRate)||0) + '%'"></view></view>
            <text class="occ-pct">{{ fix(s.occRate) }}%</text>
          </view>
        </view>
      </view>

      <!-- 明细列表 -->
      <view class="card">
        <view class="card-title">明细（近 10 天）</view>
        <view class="tb-hd"><text>日期</text><text>营收</text><text>出租率</text><text>ADR</text></view>
        <view class="tb-row" v-for="(s, i) in series.slice(-10).reverse()" :key="'r'+i">
          <text>{{ fmtDate(s.bizDate) }}</text>
          <text>¥{{ money(s.totalFee) }}</text>
          <text>{{ fix(s.occRate) }}%</text>
          <text>¥{{ money(s.adr) }}</text>
        </view>
      </view>
      <view class="foot">口径：夜审日报权威数据，未完成夜审的当日不计入</view>
    </block>
  </view>
</template>

<script>
import { optionStoreSelect } from '@/api/hotel/room'
import { trend } from '@/api/hotel/dashboard'

export default {
  data() {
    return { loading: true, allowed: true, storeId: null, storeName: '', days: 30, d: null, series: [], avg: {}, tip: '' }
  },
  onLoad(options) {
    const go = () => this.load()
    if (options && options.storeId) {
      this.storeId = options.storeId
      if (options.storeName) this.storeName = decodeURIComponent(options.storeName)
      go()
    } else {
      optionStoreSelect().then(res => {
        const list = res.data || []
        if (list.length) { this.storeId = list[0].storeId; this.storeName = list[0].storeName }
        go()
      }).catch(go)
    }
  },
  computed: {
    maxFee() {
      return this.series.reduce((m, s) => Math.max(m, parseFloat(s.totalFee) || 0), 0)
    }
  },
  methods: {
    money(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN', { maximumFractionDigits: 0 }) },
    fix(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toFixed(1) },
    kMoney(v) { const n = parseFloat(v) || 0; return n >= 10000 ? (n / 10000).toFixed(1) + 'w' : Math.round(n) },
    fmtDate(t) { return t ? String(t).substring(5, 10) : '—' },
    dayLabel(t) { return t ? String(t).substring(8, 10) : '' },
    barH(v) {
      const n = parseFloat(v) || 0
      if (!this.maxFee) return 4
      return Math.max(4, Math.round(n / this.maxFee * 200))
    },
    switchDays(n) { this.days = n; this.load() },
    load() {
      if (!this.$auth.hasPermi('hotel:bi:query')) { this.allowed = false; this.loading = false; return }
      this.loading = true
      return trend({ storeId: this.storeId, days: this.days }).then(res => {
        const data = res.data || {}
        this.d = data
        this.series = data.series || []
        this.avg = data.average || {}
        this.tip = data.tip || ''
      }).catch(() => {}).then(() => { this.loading = false })
    }
  }
}
</script>

<style lang="scss" scoped>
.tr { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.head { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx; }
.title { color: $pms-hero-title; font-size: 34rpx; font-weight: 700; display: block; }
.range { color: $pms-hero-sub; font-size: 24rpx; margin-top: 8rpx; }
.seg { display: flex; background: #fff; padding: 16rpx 24rpx; gap: 16rpx; }
.seg-i { flex: 1; text-align: center; font-size: 26rpx; color: #6b7280; padding: 14rpx 0; border-radius: 30rpx; background: #f2f4f8; }
.seg-i.on { background: $pms-indigo; color: #fff; font-weight: 600; }
.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 100rpx 0; }
.avg { display: flex; background: #fff; margin: 20rpx 24rpx; border-radius: 16rpx; padding: 26rpx 0; }
.avg-i { flex: 1; display: flex; flex-direction: column; align-items: center; }
.avg-v { font-size: 34rpx; font-weight: 700; color: $pms-indigo; }
.avg-k { font-size: 24rpx; color: #8a94a6; margin-top: 8rpx; }
.card { background: #fff; border-radius: 16rpx; margin: 20rpx 24rpx; padding: 26rpx; }
.card-title { font-size: 28rpx; font-weight: 600; color: #1f2937; margin-bottom: 20rpx; }
.empty { text-align: center; color: #b6bdca; font-size: 24rpx; padding: 40rpx 0; }

.chart-x { white-space: nowrap; }
.chart { display: inline-flex; align-items: flex-end; height: 280rpx; }
.col { width: 64rpx; display: flex; flex-direction: column; align-items: center; margin-right: 12rpx; }
.col-val { font-size: 18rpx; color: #6b7280; height: 30rpx; }
.bar-wrap { height: 200rpx; display: flex; align-items: flex-end; }
.bar { width: 40rpx; background: $pms-accent; border-radius: 8rpx 8rpx 0 0; }
.col-day { font-size: 18rpx; color: #9aa4b2; margin-top: 8rpx; }

.occ-list { display: flex; flex-direction: column; }
.occ-row2 { display: flex; align-items: center; padding: 10rpx 0; }
.occ-day { width: 80rpx; font-size: 22rpx; color: #6b7280; }
.occ-track { flex: 1; height: 16rpx; background: #f0f2f6; border-radius: 8rpx; overflow: hidden; }
.occ-fill { height: 100%; background: linear-gradient(90deg, #34d399, #059669); border-radius: 8rpx; }
.occ-pct { width: 90rpx; text-align: right; font-size: 22rpx; color: #1f2937; }

.tb-hd, .tb-row { display: flex; font-size: 24rpx; padding: 14rpx 0; }
.tb-hd { color: #9aa4b2; border-bottom: 1rpx solid #f0f2f6; }
.tb-row { color: #4b5563; border-bottom: 1rpx solid #f7f8fa; }
.tb-hd text, .tb-row text { flex: 1; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 10rpx; }
</style>
