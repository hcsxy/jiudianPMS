<template>
  <view class="ab">
    <view class="hero">
      <view class="hero-row">
        <text class="hero-title">中央稽核</text>
        <text class="hero-range">{{ scope || '集团' }} · {{ d ? d.beginDate + ' ~ ' + d.endDate : '' }}</text>
      </view>
      <view class="rate" v-if="d">
        <text class="rate-v">{{ rateText }}<text class="rate-p">%</text></text>
        <text class="rate-k">异常冲账率</text>
      </view>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:auditBoard:list 权限</view>

    <block v-else-if="d">
      <!-- 四指标 -->
      <view class="grid4">
        <view class="kpi">
          <text class="kpi-v c-red">{{ ov.reversalCount || 0 }}</text>
          <text class="kpi-k">冲账笔数</text>
          <text class="kpi-s">¥{{ money(ov.reversedAmount) }}</text>
        </view>
        <view class="kpi">
          <text class="kpi-v c-orange">{{ ov.freeCount || 0 }}</text>
          <text class="kpi-k">免单笔数</text>
          <text class="kpi-s">¥{{ money(ov.freeAmount) }}</text>
        </view>
        <view class="kpi">
          <text class="kpi-v c-purple">{{ ov.uncheckoutCount || 0 }}</text>
          <text class="kpi-k">反结账</text>
          <text class="kpi-s">区间内</text>
        </view>
        <view class="kpi">
          <text class="kpi-v c-blue">{{ ov.openFlagCount || 0 }}</text>
          <text class="kpi-k">未处理标记</text>
          <text class="kpi-s">待裁决</text>
        </view>
      </view>

      <!-- 门店稽核排行 -->
      <view class="card" v-if="rank.length">
        <view class="card-hd"><text class="card-title">门店风险排行</text><text class="card-tip">按冲账率</text></view>
        <view class="rk" v-for="(s, i) in rank" :key="'r'+i">
          <text class="rk-no">{{ i + 1 }}</text>
          <view class="rk-main">
            <view class="rk-hd">
              <text class="rk-name">{{ s.storeName }}</text>
              <text class="rk-rate" :class="{ hot: parseFloat(s.reversalRate) >= 5 }">{{ num2(s.reversalRate) }}%</text>
            </view>
            <view class="rk-meta">
              <text>冲账 {{ s.reversalCount || 0 }}/{{ s.debitCount || 0 }}</text>
              <text>免单 ¥{{ money(s.freeAmount) }}</text>
              <text>反结账 {{ s.uncheckoutCount || 0 }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 免单经手人排行 -->
      <view class="card" v-if="d.freeOperatorRank && d.freeOperatorRank.length">
        <view class="card-hd"><text class="card-title">免单经手人 TOP</text><text class="card-tip">越权减免核查</text></view>
        <view class="op" v-for="(o, i) in d.freeOperatorRank.slice(0, 8)" :key="'o'+i">
          <text class="op-rank">{{ i + 1 }}</text>
          <text class="op-name">{{ o.operator || '—' }}</text>
          <text class="op-num">{{ o.freeCount }}笔</text>
          <text class="op-amt">¥{{ money(o.freeAmount) }}</text>
        </view>
      </view>
      <view class="foot">{{ d.tip }}</view>
    </block>
  </view>
</template>

<script>
import { auditBoard } from '@/api/hotel/auditBoard'
import { optionStoreSelect } from '@/api/hotel/room'

export default {
  data() {
    return { loading: true, allowed: true, storeId: null, scope: '', d: null }
  },
  computed: {
    ov() { return (this.d && this.d.overview) || {} },
    rank() { return (this.d && this.d.storeRank) || [] },
    rateText() {
      const r = parseFloat(this.d && this.d.reversalRate)
      return isNaN(r) ? '0' : r.toFixed(2)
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
  methods: {
    money(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN', { maximumFractionDigits: 0 }) },
    num2(v) { const n = parseFloat(v); return isNaN(n) ? '0.00' : n.toFixed(2) },
    load() {
      if (!this.$auth.hasPermi('hotel:auditBoard:list')) { this.allowed = false; this.loading = false; return Promise.resolve() }
      this.loading = true
      return auditBoard({ storeId: this.storeId }).then(res => {
        this.d = res.data || null
        this.scope = (this.d && this.d.scope) || '集团'
      }).catch(() => { this.d = null }).then(() => { this.loading = false })
    }
  }
}
</script>

<style lang="scss" scoped>
.ab { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 30rpx 40rpx; }
.hero-row { display: flex; justify-content: space-between; align-items: center; }
.hero-title { color: $pms-hero-title; font-size: 34rpx; font-weight: 700; }
.hero-range { color: $pms-hero-sub; font-size: 22rpx; }
.rate { display: flex; flex-direction: column; align-items: center; margin-top: 28rpx; }
.rate-v { color: #fff; font-size: 64rpx; font-weight: 700; }
.rate-p { font-size: 28rpx; }
.rate-k { color: rgba(255,255,255,.75); font-size: 24rpx; margin-top: 4rpx; }

.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.grid4 { display: flex; flex-wrap: wrap; padding: 0 16rpx; margin-top: 16rpx; }
.kpi { width: calc(50% - 16rpx); margin: 8rpx; box-sizing: border-box; background: #fff; border-radius: 18rpx;
  display: flex; flex-direction: column; align-items: center; padding: 26rpx 0; }
.kpi-v { font-size: 42rpx; font-weight: 700; }
.c-red { color: $pms-red; } .c-orange { color: $pms-orange; } .c-purple { color: $pms-indigo; } .c-blue { color: $pms-sky; }
.kpi-k { font-size: 24rpx; color: #8a94a6; margin-top: 6rpx; }
.kpi-s { font-size: 22rpx; color: #b6bdca; margin-top: 4rpx; }

.card { background: #fff; border-radius: 16rpx; margin: 16rpx 24rpx; padding: 26rpx; }
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
.card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.card-tip { font-size: 22rpx; color: #9aa4b2; }

.rk { display: flex; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.rk-no { width: 40rpx; font-size: 26rpx; font-weight: 700; color: #9aa4b2; text-align: center; margin-right: 14rpx; }
.rk-main { flex: 1; }
.rk-hd { display: flex; justify-content: space-between; align-items: center; }
.rk-name { font-size: 28rpx; color: #1f2937; font-weight: 600; }
.rk-rate { font-size: 26rpx; color: #d97706; font-weight: 700; }
.rk-rate.hot { color: $pms-red; }
.rk-meta { display: flex; justify-content: space-between; font-size: 22rpx; color: #9aa4b2; margin-top: 8rpx; }

.op { display: flex; align-items: center; padding: 14rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.op-rank { width: 40rpx; font-size: 24rpx; color: #9aa4b2; text-align: center; margin-right: 10rpx; }
.op-name { flex: 1; font-size: 26rpx; color: #1f2937; }
.op-num { font-size: 24rpx; color: #8a94a6; margin-right: 20rpx; }
.op-amt { font-size: 26rpx; color: $pms-red; font-weight: 600; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 20rpx; padding: 0 30rpx; }
</style>
