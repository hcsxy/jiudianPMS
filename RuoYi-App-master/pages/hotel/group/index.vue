<template>
  <view class="grp">
    <view class="hero">
      <view class="hero-row">
        <text class="hero-title">集团驾驶舱</text>
        <text class="hero-range" v-if="d">{{ d.beginDate }} ~ {{ d.endDate }}</text>
      </view>
      <view class="hero-kpis" v-if="d && d.summary">
        <view class="hk"><text class="hk-v">{{ d.storeCount || 0 }}</text><text class="hk-k">在营门店</text></view>
        <view class="hk"><text class="hk-v">{{ money(d.summary.totalRevenue) }}</text><text class="hk-k">区间总收入</text></view>
        <view class="hk"><text class="hk-v">{{ pct(d.summary.occRate) }}<text class="hk-p">%</text></text><text class="hk-k">平均出租率</text></view>
        <view class="hk"><text class="hk-v">{{ money(d.summary.revpar) }}</text><text class="hk-k">RevPAR</text></view>
      </view>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:bi:query 权限</view>

    <block v-else-if="d">
      <!-- 运维待办 -->
      <view class="card" v-if="todoItems.length">
        <view class="card-hd"><text class="card-title">全域待办</text></view>
        <view class="todo-grid">
          <view class="td" v-for="(t, i) in todoItems" :key="'t'+i" @click="openTodo(t)">
            <text class="td-v" :class="t.cls">{{ t.num }}</text>
            <text class="td-k">{{ t.label }}</text>
          </view>
        </view>
      </view>

      <!-- 门店营收排行 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">门店营收排行</text><text class="card-tip">近{{ d.endDate ? '30' : '' }}天</text></view>
        <view class="rk" v-for="(s, i) in rankList" :key="'r'+i">
          <text class="rk-no" :class="'no' + (i < 3 ? i + 1 : 'n')">{{ i + 1 }}</text>
          <view class="rk-main">
            <view class="rk-hd">
              <text class="rk-name">{{ s.storeName }}</text>
              <text class="rk-val">¥{{ money(s.totalRevenue) }}</text>
            </view>
            <view class="rk-bar"><view class="rk-fill" :style="'width:' + s.w + '%'"></view></view>
            <view class="rk-meta">
              <text>出租率 {{ pct(s.occRate) }}%</text>
              <text>ADR ¥{{ money(s.adr) }}</text>
              <text>RevPAR ¥{{ money(s.revpar) }}</text>
            </view>
          </view>
        </view>
        <view v-if="!rankList.length" class="empty">暂无夜审日报数据</view>
      </view>

      <!-- 应收/应付 -->
      <view class="card" v-if="d.arBoard || d.apBoard">
        <view class="card-hd"><text class="card-title">应收 / 应付</text></view>
        <view class="ab-grid">
          <view class="ab">
            <text class="ab-v c-blue">¥{{ money(ar.arBalance) }}</text>
            <text class="ab-k">应收余额（{{ ar.arCount || 0 }}笔）</text>
            <text class="ab-w" v-if="parseFloat(ar.overdueAmount) > 0">逾期 ¥{{ money(ar.overdueAmount) }}（{{ ar.overdueCount || 0 }}笔）</text>
          </view>
          <view class="ab">
            <text class="ab-v c-orange">¥{{ money(ap.apBalance) }}</text>
            <text class="ab-k">应付余额（{{ ap.apCount || 0 }}笔）</text>
            <text class="ab-w" v-if="parseFloat(ap.overdueAmount) > 0">逾期 ¥{{ money(ap.overdueAmount) }}</text>
          </view>
        </view>
        <view class="ag" v-for="(g, i) in (d.arAging || [])" :key="'g'+i">
          <text class="ag-k">{{ bucketName(g.bucket) }}</text>
          <view class="ag-track"><view class="ag-fill" :style="'width:' + g.w + '%'"></view></view>
          <text class="ag-v">¥{{ money(g.amount) }}</text>
        </view>
      </view>

      <!-- 风控异常 -->
      <view class="card" v-if="d.risk && d.risk.length">
        <view class="card-hd"><text class="card-title">风控异常待处理</text></view>
        <view class="rp" v-for="(r, i) in d.risk.slice(0, 6)" :key="'p'+i">
          <text class="rp-lv" :class="'lv' + (r.riskLevel || '3')">L{{ r.riskLevel || '-' }}</text>
          <text class="rp-name">{{ riskName(r.riskType) }}</text>
          <text class="rp-num">{{ r.num }}笔</text>
          <text class="rp-amt">¥{{ money(r.amount) }}</text>
        </view>
      </view>

      <!-- 会员资产 -->
      <view class="card" v-if="d.memberAsset">
        <view class="card-hd"><text class="card-title">会员资产</text></view>
        <view class="mb-grid">
          <view class="mb"><text class="mb-v">{{ d.memberAsset.memberCount || 0 }}</text><text class="mb-k">会员总数</text></view>
          <view class="mb"><text class="mb-v">{{ d.memberAsset.newMember || 0 }}</text><text class="mb-k">区间新增</text></view>
          <view class="mb"><text class="mb-v">¥{{ money(d.memberAsset.storedBalance) }}</text><text class="mb-k">储值余额</text></view>
          <view class="mb"><text class="mb-v">{{ num(d.memberAsset.points) }}</text><text class="mb-k">积分总量</text></view>
        </view>
      </view>
      <view class="foot">{{ d.tip }}</view>
    </block>
  </view>
</template>

<script>
import { groupBoard } from '@/api/hotel/dashboard'

export default {
  data() {
    return { loading: true, allowed: true, d: null }
  },
  computed: {
    rankList() {
      const rank = (this.d && this.d.storeRank) || []
      const max = rank.length ? parseFloat(rank[0].totalRevenue) || 1 : 1
      return rank.map(s => {
        const v = parseFloat(s.totalRevenue) || 0
        return Object.assign({}, s, { w: Math.max(2, Math.round(v / max * 100)) })
      })
    },
    ar() { return (this.d && this.d.arBoard) || {} },
    ap() { return (this.d && this.d.apBoard) || {} },
    todoItems() {
      const t = (this.d && this.d.todo) || {}
      const arr = []
      const push = (num, label, cls, path) => { if (parseInt(num) > 0) arr.push({ num, label, cls, path }) }
      push(t.pendingApprove, '待授权审批', 'orange', '/pages/hotel/approve/list')
      push(t.openAlarm, '未处理告警', 'red', '/pages/hotel/alert/index')
      push(t.riskFlag, '风控标记', 'purple', '/pages/hotel/auditboard/index')
      push(t.pendingSync, '同步积压', 'blue', '/pages/hotel/ops/index')
      push(t.disputeSettle, '清算争议', 'orange', '')
      push(t.offlineDevice, '离线设备', 'red', '')
      push(t.draftVoucher, '凭证草稿', 'blue', '')
      return arr
    }
  },
  onShow() {
    this.load()
  },
  onPullDownRefresh() {
    this.load().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    money(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN', { maximumFractionDigits: 0 }) },
    num(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN') },
    pct(v) { const n = parseFloat(v); return isNaN(n) ? 0 : Math.round(n) },
    bucketName(b) { return { '0': '30天内', '1': '31-60天', '2': '61-90天', '3': '91-180天', '4': '180天以上' }[b] || ('区间' + b) },
    riskName(t) {
      const m = { reversal: '异常冲账', free: '大额免单', uncheckout: '反结账', largeCredit: '大额挂账', longCredit: '长期挂账' }
      return m[t] || (t || '异常')
    },
    openTodo(t) { if (t.path) uni.navigateTo({ url: t.path }) },
    load() {
      if (!this.$auth.hasPermi('hotel:bi:query')) {
        this.allowed = false
        this.loading = false
        return Promise.resolve()
      }
      this.loading = true
      return groupBoard({}).then(res => {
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
.grp { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 30rpx 40rpx; }
.hero-row { display: flex; justify-content: space-between; align-items: center; }
.hero-title { color: $pms-hero-title; font-size: 34rpx; font-weight: 700; }
.hero-range { color: $pms-hero-sub; font-size: 22rpx; }
.hero-kpis { display: flex; margin-top: 30rpx; }
.hk { flex: 1; display: flex; flex-direction: column; align-items: center; }
.hk-v { color: #fff; font-size: 36rpx; font-weight: 700; }
.hk-p { font-size: 22rpx; }
.hk-k { color: rgba(255,255,255,.75); font-size: 22rpx; margin-top: 6rpx; }

.state, .empty { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.card { background: #fff; border-radius: 16rpx; margin: 20rpx 24rpx; padding: 26rpx; }
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18rpx; }
.card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.card-tip { font-size: 22rpx; color: #9aa4b2; }

.todo-grid { display: flex; flex-wrap: wrap; }
.td { width: 25%; display: flex; flex-direction: column; align-items: center; padding: 12rpx 0; }
.td-v { font-size: 40rpx; font-weight: 700; }
.td-v.red { color: $pms-red; } .td-v.orange { color: #d97706; } .td-v.blue { color: $pms-sky; } .td-v.purple { color: $pms-indigo; }
.td-k { font-size: 22rpx; color: #8a94a6; margin-top: 6rpx; }

.rk { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.rk-no { width: 48rpx; height: 48rpx; border-radius: 12rpx; text-align: center; line-height: 48rpx; font-size: 24rpx; font-weight: 700; color: #fff; margin-right: 18rpx; background: #cbd5e1; }
.rk-no.no1 { background: $pms-ico-orange; } .rk-no.no2 { background: $pms-ico-blue; } .rk-no.no3 { background: $pms-ico-green; }
.rk-main { flex: 1; }
.rk-hd { display: flex; justify-content: space-between; align-items: center; }
.rk-name { font-size: 28rpx; color: #1f2937; font-weight: 600; }
.rk-val { font-size: 26rpx; color: $pms-indigo; font-weight: 600; }
.rk-bar { height: 12rpx; background: #f0f2f6; border-radius: 8rpx; overflow: hidden; margin: 12rpx 0 8rpx; }
.rk-fill { height: 100%; border-radius: 8rpx; background: $pms-fill-a; }
.rk-meta { display: flex; justify-content: space-between; font-size: 22rpx; color: #9aa4b2; }

.ab-grid { display: flex; margin-bottom: 10rpx; }
.ab { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 12rpx 0; }
.ab-v { font-size: 34rpx; font-weight: 700; }
.ab-v.c-blue { color: $pms-sky; } .ab-v.c-orange { color: #d97706; }
.ab-k { font-size: 22rpx; color: #8a94a6; margin-top: 6rpx; }
.ab-w { font-size: 22rpx; color: $pms-red; margin-top: 6rpx; }
.ag { display: flex; align-items: center; padding: 10rpx 0; }
.ag-k { width: 140rpx; font-size: 24rpx; color: #4b5563; }
.ag-track { flex: 1; height: 14rpx; background: #f0f2f6; border-radius: 8rpx; overflow: hidden; }
.ag-fill { height: 100%; border-radius: 8rpx; background: $pms-fill-b; }
.ag-v { width: 180rpx; text-align: right; font-size: 24rpx; color: #1f2937; }

.rp { display: flex; align-items: center; padding: 14rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.rp-lv { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 8rpx; color: #fff; margin-right: 14rpx; background: #6b7280; }
.rp-lv.lv1 { background: #dc2626; } .rp-lv.lv2 { background: #ea580c; }
.rp-name { flex: 1; font-size: 26rpx; color: #1f2937; }
.rp-num { font-size: 24rpx; color: #8a94a6; margin-right: 20rpx; }
.rp-amt { font-size: 26rpx; color: $pms-red; font-weight: 600; }

.mb-grid { display: flex; }
.mb { flex: 1; display: flex; flex-direction: column; align-items: center; }
.mb-v { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.mb-k { font-size: 22rpx; color: #8a94a6; margin-top: 6rpx; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 20rpx; padding: 0 30rpx; }
</style>
