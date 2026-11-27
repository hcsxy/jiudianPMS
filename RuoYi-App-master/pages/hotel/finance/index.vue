<template>
  <view class="fin">
    <view class="hero">
      <view class="hero-row">
        <text class="hero-title">财务驾驶舱</text>
        <text class="hero-range" v-if="d">{{ d.beginDate }} ~ {{ d.endDate }}</text>
      </view>
      <view class="hero-kpis" v-if="ps">
        <view class="hk"><text class="hk-v">{{ money(ps.totalRevenue) }}</text><text class="hk-k">区间总收入</text></view>
        <view class="hk"><text class="hk-v">{{ money(ps.adr) }}</text><text class="hk-k">均价ADR</text></view>
        <view class="hk"><text class="hk-v">{{ money(ps.discountTotal) }}</text><text class="hk-k">折扣总额</text></view>
        <view class="hk"><text class="hk-v">{{ money(ps.refundTotal) }}</text><text class="hk-k">退款总额</text></view>
      </view>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:bi:query 权限</view>

    <block v-else-if="d">
      <!-- 应收/应付/账龄 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">应收账款（AR）</text></view>
        <view class="ab-grid">
          <view class="ab"><text class="ab-v c-blue">¥{{ money(ar.arBalance) }}</text><text class="ab-k">未收余额</text></view>
          <view class="ab"><text class="ab-v">{{ ar.arCount || 0 }}</text><text class="ab-k">挂账笔数</text></view>
          <view class="ab"><text class="ab-v c-red">¥{{ money(ar.overdueAmount) }}</text><text class="ab-k">逾期金额</text></view>
        </view>
        <view class="sec-sub">账龄分布</view>
        <view class="ag" v-for="(g, i) in (d.arAging || [])" :key="'g'+i">
          <text class="ag-k">{{ bucketName(g.bucket) }}</text>
          <view class="ag-track"><view class="ag-fill" :class="{ warn: g.bucket >= 3 }" :style="'width:' + g.w + '%'"></view></view>
          <text class="ag-v">¥{{ money(g.amount) }}（{{ g.num }}）</text>
        </view>
        <view v-if="!(d.arAging && d.arAging.length)" class="mini-empty">暂无挂账</view>
      </view>

      <view class="card">
        <view class="card-hd"><text class="card-title">应付账款（AP）</text></view>
        <view class="ab-grid">
          <view class="ab"><text class="ab-v c-orange">¥{{ money(ap.apBalance) }}</text><text class="ab-k">未付余额</text></view>
          <view class="ab"><text class="ab-v">{{ ap.apCount || 0 }}</text><text class="ab-k">应付笔数</text></view>
          <view class="ab"><text class="ab-v c-red">¥{{ money(ap.overdueAmount) }}</text><text class="ab-k">逾期未付</text></view>
        </view>
      </view>

      <!-- 收入结构 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">收入构成</text></view>
        <view class="bar" v-for="(it, i) in incomeList" :key="'in'+i">
          <text class="bar-name">{{ it.name }}</text>
          <view class="bar-track"><view class="bar-fill fill-a" :style="'width:' + it.ratio + '%'"></view></view>
          <text class="bar-val">¥{{ money(it.amount) }}</text>
        </view>
        <view v-if="!incomeList.length" class="mini-empty">区间暂无收入流水</view>
      </view>

      <!-- 支付方式 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">支付方式</text></view>
        <view class="bar" v-for="(it, i) in payList" :key="'pw'+i">
          <text class="bar-name">{{ it.name }}</text>
          <view class="bar-track"><view class="bar-fill fill-c" :style="'width:' + it.ratio + '%'"></view></view>
          <text class="bar-val">¥{{ money(it.amount) }}</text>
        </view>
        <view v-if="!payList.length" class="mini-empty">区间暂无收款</view>
      </view>

      <!-- 敏感操作统计 -->
      <view class="card" v-if="d.sensitive && d.sensitive.length">
        <view class="card-hd"><text class="card-title">敏感操作统计</text><text class="card-tip">已授权通过</text></view>
        <view class="sp" v-for="(s, i) in d.sensitive" :key="'s'+i">
          <text class="sp-name">{{ bizName(s.bizType) }}</text>
          <text class="sp-num">{{ s.num }}笔</text>
          <text class="sp-amt">¥{{ money(s.amount) }}</text>
        </view>
      </view>

      <!-- 风控异常 -->
      <view class="card" v-if="d.risk && d.risk.length">
        <view class="card-hd"><text class="card-title">风控异常待处理</text><text class="card-tip" @click="goAudit" style="color:#6366f1">去稽核 ›</text></view>
        <view class="rp" v-for="(r, i) in d.risk.slice(0, 6)" :key="'p'+i">
          <text class="rp-lv" :class="'lv' + (r.riskLevel || '3')">L{{ r.riskLevel || '-' }}</text>
          <text class="rp-name">{{ riskName(r.riskType) }}</text>
          <text class="rp-num">{{ r.num }}笔</text>
          <text class="rp-amt">¥{{ money(r.amount) }}</text>
        </view>
      </view>
    </block>
  </view>
</template>

<script>
import { financeBoard } from '@/api/hotel/dashboard'
import { optionStoreSelect } from '@/api/hotel/room'

export default {
  data() {
    return { loading: true, allowed: true, storeId: null, d: null }
  },
  computed: {
    ps() { return (this.d && this.d.periodSummary) || null },
    ar() { return (this.d && this.d.arBoard) || {} },
    ap() { return (this.d && this.d.apBoard) || {} },
    incomeList() {
      const detail = (this.d && this.d.incomeDetail) || []
      const total = detail.reduce((s, d) => s + Math.abs(parseFloat(d.amount) || 0), 0)
      return detail.map(d => {
        const amt = parseFloat(d.amount) || 0
        return { name: d.name, amount: amt, ratio: total ? Math.round(Math.abs(amt) / total * 100) : 0 }
      })
    },
    payList() {
      const pw = (this.d && this.d.payWay) || []
      const total = pw.reduce((s, d) => s + Math.abs(parseFloat(d.amount) || 0), 0)
      return pw.map(d => {
        const amt = parseFloat(d.amount) || 0
        return { name: d.name, amount: amt, ratio: total ? Math.round(Math.abs(amt) / total * 100) : 0 }
      })
    }
  },
  onLoad(options) {
    if (options && options.storeId) { this.storeId = options.storeId; this.load() }
    else {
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
    money(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN', { maximumFractionDigits: 0 }) },
    bucketName(b) { return { '0': '30天内', '1': '31-60天', '2': '61-90天', '3': '91-180天', '4': '180天以上' }[b] || ('区间' + b) },
    bizName(t) { return { '1': '减免', '2': '免单', '3': '冲账', '4': '反结账', '5': '调账', '6': '强制夜审', '7': '提额' }[t] || (t || '敏感操作') },
    riskName(t) { return { reversal: '异常冲账', free: '大额免单', uncheckout: '反结账', largeCredit: '大额挂账', longCredit: '长期挂账' }[t] || (t || '异常') },
    goAudit() { uni.navigateTo({ url: '/pages/hotel/auditboard/index?storeId=' + (this.storeId || '') }) },
    load() {
      if (!this.$auth.hasPermi('hotel:bi:query')) { this.allowed = false; this.loading = false; return Promise.resolve() }
      this.loading = true
      return financeBoard({ storeId: this.storeId }).then(res => {
        this.d = res.data || null
        const aging = (this.d && this.d.arAging) || []
        const maxAmt = aging.reduce((m, g) => Math.max(m, parseFloat(g.amount) || 0), 0) || 1
        aging.forEach(g => { g.w = Math.max(2, Math.round((parseFloat(g.amount) || 0) / maxAmt * 100)) })
      }).catch(() => { this.d = null }).then(() => { this.loading = false })
    }
  }
}
</script>

<style lang="scss" scoped>
.fin { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 30rpx 40rpx; }
.hero-row { display: flex; justify-content: space-between; align-items: center; }
.hero-title { color: $pms-hero-title; font-size: 34rpx; font-weight: 700; }
.hero-range { color: $pms-hero-sub; font-size: 22rpx; }
.hero-kpis { display: flex; margin-top: 30rpx; }
.hk { flex: 1; display: flex; flex-direction: column; align-items: center; }
.hk-v { color: #fff; font-size: 32rpx; font-weight: 700; }
.hk-k { color: rgba(255,255,255,.75); font-size: 22rpx; margin-top: 6rpx; }

.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.mini-empty { text-align: center; color: #b6bdca; font-size: 24rpx; padding: 20rpx 0; }
.card { background: #fff; border-radius: 16rpx; margin: 20rpx 24rpx; padding: 26rpx; }
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18rpx; }
.card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.card-tip { font-size: 22rpx; color: #9aa4b2; }
.sec-sub { font-size: 24rpx; color: #6b7280; margin: 10rpx 0 6rpx; }

.ab-grid { display: flex; margin-bottom: 10rpx; }
.ab { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 12rpx 0; }
.ab-v { font-size: 32rpx; font-weight: 700; color: #1f2937; }
.ab-v.c-blue { color: $pms-sky; } .ab-v.c-orange { color: #d97706; } .ab-v.c-red { color: $pms-red; }
.ab-k { font-size: 22rpx; color: #8a94a6; margin-top: 6rpx; }

.ag { display: flex; align-items: center; padding: 10rpx 0; }
.ag-k { width: 140rpx; font-size: 24rpx; color: #4b5563; }
.ag-track { flex: 1; height: 14rpx; background: #f0f2f6; border-radius: 8rpx; overflow: hidden; }
.ag-fill { height: 100%; border-radius: 8rpx; background: $pms-fill-a; }
.ag-fill.warn { background: $pms-fill-b; }
.ag-v { width: 220rpx; text-align: right; font-size: 22rpx; color: #1f2937; }

.bar { display: flex; align-items: center; padding: 12rpx 0; }
.bar-name { width: 140rpx; font-size: 24rpx; color: #4b5563; }
.bar-track { flex: 1; height: 16rpx; background: #f0f2f6; border-radius: 10rpx; overflow: hidden; }
.bar-fill { height: 100%; border-radius: 10rpx; }
.fill-a { background: $pms-fill-a; }
.fill-c { background: $pms-fill-c; }
.bar-val { width: 180rpx; text-align: right; font-size: 24rpx; color: #1f2937; }

.sp { display: flex; align-items: center; padding: 14rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.sp-name { flex: 1; font-size: 26rpx; color: #1f2937; }
.sp-num { font-size: 24rpx; color: #8a94a6; margin-right: 20rpx; }
.sp-amt { font-size: 26rpx; color: #d97706; font-weight: 600; }

.rp { display: flex; align-items: center; padding: 14rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.rp-lv { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 8rpx; color: #fff; margin-right: 14rpx; background: #6b7280; }
.rp-lv.lv1 { background: #dc2626; } .rp-lv.lv2 { background: #ea580c; }
.rp-name { flex: 1; font-size: 26rpx; color: #1f2937; }
.rp-num { font-size: 24rpx; color: #8a94a6; margin-right: 20rpx; }
.rp-amt { font-size: 26rpx; color: $pms-red; font-weight: 600; }
</style>
