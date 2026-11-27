<template>
  <view class="dash">
    <!-- 顶部渐变头 + 门店切换 -->
    <view class="hero">
      <view class="hero-bg"></view>
      <view class="hero-row">
        <view class="hello">
          <text class="hello-main">{{ greeting }}，{{ nick }}</text>
          <text class="hello-sub">酒店PMS · 移动经营控制台</text>
        </view>
        <picker mode="selector" :range="stores" range-key="storeName" @change="onStoreChange">
          <view class="store-chip">
            <text class="store-name">{{ storeName || '选择门店' }}</text>
            <text class="store-caret">▾</text>
          </view>
        </picker>
      </view>
      <view class="bizdate" v-if="board && board.core">营业日 {{ board.core.bizDate }}</view>
    </view>

    <!-- 待办提醒条 -->
    <view class="todo-bar">
      <view class="todo-item" @click="goApprove">
        <text class="todo-num warn">{{ pendingCount }}</text>
        <text class="todo-label">待授权审批</text>
      </view>
      <view class="todo-split"></view>
      <view class="todo-item" @click="goAlert">
        <text class="todo-num danger">{{ alertCount }}</text>
        <text class="todo-label">实时预警</text>
      </view>
    </view>

    <view v-if="loading" class="state">数据加载中…</view>
    <view v-else-if="!board" class="state">暂无看板数据（无 hotel:bi:query 权限或门店未就绪）</view>

    <block v-else>
      <!-- 核心 KPI -->
      <view class="grid4">
        <view class="kpi">
          <text class="kpi-v c-blue">{{ occ }}<text class="kpi-pct">%</text></text>
          <text class="kpi-k">出租率</text>
        </view>
        <view class="kpi">
          <text class="kpi-v c-cyan">{{ core.stayRoom }}</text>
          <text class="kpi-k">在住房</text>
        </view>
        <view class="kpi">
          <text class="kpi-v c-orange">{{ core.repairRoom }}</text>
          <text class="kpi-k">维修房</text>
        </view>
        <view class="kpi">
          <text class="kpi-v c-purple">{{ core.roomTotal }}</text>
          <text class="kpi-k">总房量</text>
        </view>
      </view>

      <!-- 收入概览 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">今日营收</text><text class="card-tip">较昨日 {{ chainText }}</text></view>
        <view class="rev-row">
          <view class="rev-main">
            <text class="rev-money">¥{{ money(core.totalRevenue) }}</text>
            <view class="rev-sub">
              <text class="tag tag-a">ADR ¥{{ money(core.adr) }}</text>
              <text class="tag tag-b">RevPAR ¥{{ money(core.revpar) }}</text>
            </view>
          </view>
          <view class="rev-mini">
            <view class="mini-line"><text>房费</text><text class="mini-v">¥{{ money(core.roomRevenue) }}</text></view>
            <view class="mini-line"><text>餐饮</text><text class="mini-v">¥{{ money(core.mealRevenue) }}</text></view>
            <view class="mini-line"><text>其他</text><text class="mini-v">¥{{ money(core.otherRevenue) }}</text></view>
          </view>
        </view>
      </view>

      <!-- 收入结构 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">收入结构</text></view>
        <view class="bar" v-for="(it, i) in incomeList" :key="'in'+i">
          <text class="bar-name">{{ it.name }}</text>
          <view class="bar-track"><view class="bar-fill fill-a" :style="'width:' + it.ratio + '%'"></view></view>
          <text class="bar-val">¥{{ money(it.amount) }}</text>
        </view>
        <view v-if="!incomeList.length" class="bar-empty">今日暂无收入流水</view>
      </view>

      <!-- 渠道贡献 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">渠道贡献</text></view>
        <view class="bar" v-for="(it, i) in board.channel" :key="'ch'+i">
          <text class="bar-name">{{ it.name }}</text>
          <view class="bar-track"><view class="bar-fill fill-b" :style="'width:' + it.ratio + '%'"></view></view>
          <text class="bar-val">{{ it.ratio }}%</text>
        </view>
        <view v-if="!(board.channel && board.channel.length)" class="bar-empty">暂无渠道数据</view>
      </view>

      <!-- 支付方式 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">支付方式</text></view>
        <view class="bar" v-for="(it, i) in board.payWay" :key="'pw'+i">
          <text class="bar-name">{{ it.name }}</text>
          <view class="bar-track"><view class="bar-fill fill-c" :style="'width:' + it.ratio + '%'"></view></view>
          <text class="bar-val">¥{{ money(it.amount) }}</text>
        </view>
        <view v-if="!(board.payWay && board.payWay.length)" class="bar-empty">暂无支付数据</view>
      </view>

      <!-- 快捷入口 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">快捷功能</text></view>
        <view class="entry-grid">
          <view class="entry" v-if="canApprove" @click="goApprove">
            <view class="entry-ico e-a"><text>审</text></view><text class="entry-t">移动审批</text>
          </view>
          <view class="entry" @click="goAlert">
            <view class="entry-ico e-b"><text>警</text></view><text class="entry-t">预警中心</text>
          </view>
          <view class="entry" @click="goRoom">
            <view class="entry-ico e-c"><text>房</text></view><text class="entry-t">房态速览</text>
          </view>
          <view class="entry" @click="goTrend">
            <view class="entry-ico e-d"><text>趋</text></view><text class="entry-t">经营趋势</text>
          </view>
          <view class="entry" v-if="canBi" @click="goGroup">
            <view class="entry-ico e-e"><text>集</text></view><text class="entry-t">集团驾驶舱</text>
          </view>
          <view class="entry" v-if="canBi" @click="goFinance">
            <view class="entry-ico e-f"><text>财</text></view><text class="entry-t">财务驾驶舱</text>
          </view>
          <view class="entry" v-if="canNight" @click="goAudit">
            <view class="entry-ico e-g"><text>夜</text></view><text class="entry-t">夜审状态</text>
          </view>
        </view>
      </view>
      <view class="foot">数据口径：当日实时读账本流水，历史读夜审日报</view>
    </block>
  </view>
</template>

<script>
import { storeBoard } from '@/api/hotel/dashboard'
import { optionStoreSelect } from '@/api/hotel/room'
import { pendingApprove } from '@/api/hotel/approve'
import { activeAlerts } from '@/api/hotel/alert'

export default {
  data() {
    return {
      loading: true,
      stores: [],
      storeId: null,
      storeName: '',
      board: null,
      pendingCount: 0,
      alertCount: 0
    }
  },
  computed: {
    nick() {
      return this.$store.getters.name || '管理员'
    },
    greeting() {
      const h = new Date().getHours()
      if (h < 6) return '凌晨好'
      if (h < 12) return '上午好'
      if (h < 14) return '中午好'
      if (h < 18) return '下午好'
      return '晚上好'
    },
    core() {
      return (this.board && this.board.core) || {}
    },
    occ() {
      const v = parseFloat(this.core.occRate)
      return isNaN(v) ? 0 : Math.round(v)
    },
    incomeList() {
      const detail = (this.board && this.board.incomeDetail) || []
      const total = detail.reduce((s, d) => s + Math.abs(parseFloat(d.amount) || 0), 0)
      return detail.map(d => {
        const amt = parseFloat(d.amount) || 0
        return { name: d.name, amount: amt, ratio: total ? Math.round(Math.abs(amt) / total * 100) : 0 }
      })
    },
    chainText() {
      const y = (this.board && this.board.yesterday) || {}
      const rate = parseFloat(y.revenueRate)
      if (isNaN(rate)) return '—'
      const chain = parseFloat(y.revenueChain) || 0
      const arrow = chain >= 0 ? '↑' : '↓'
      return (rate >= 0 ? '+' : '') + rate.toFixed(1) + '% ' + arrow
    },
    canApprove() {
      return this.$auth.hasPermi('hotel:approve:audit') || this.$auth.hasPermi('hotel:approve:list')
    },
    canBi() {
      return this.$auth.hasPermi('hotel:bi:query')
    },
    canNight() {
      return this.$auth.hasPermi('hotel:nightAudit:list')
    }
  },
  onShow() {
    this.initStores()
  },
  onPullDownRefresh() {
    this.loadAll().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    money(v) {
      const n = parseFloat(v)
      if (isNaN(n)) return '0'
      return n.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
    },
    initStores() {
      optionStoreSelect().then(res => {
        this.stores = res.data || []
        if (this.stores.length) {
          const s = this.stores[0]
          this.storeId = s.storeId
          this.storeName = s.storeName
        }
        this.loadAll()
      }).catch(() => { this.loading = false })
    },
    onStoreChange(e) {
      const s = this.stores[e.detail.value]
      if (s) {
        this.storeId = s.storeId
        this.storeName = s.storeName
        this.loadAll()
      }
    },
    loadAll() {
      this.loading = true
      const tasks = []
      if (this.$auth.hasPermi('hotel:bi:query')) {
        tasks.push(storeBoard({ storeId: this.storeId }).then(res => { this.board = res.data }).catch(() => { this.board = null }))
      } else {
        this.board = null
      }
      if (this.$auth.hasPermi('hotel:approve:list')) {
        tasks.push(pendingApprove({ storeId: this.storeId }).then(res => { this.pendingCount = (res.data || []).length }).catch(() => {}))
      }
      if (this.$auth.hasPermi('hotel:ops:alert') || this.$auth.hasPermi('hotel:ops:monitor')) {
        tasks.push(activeAlerts(this.storeId).then(res => { this.alertCount = (res.data || []).length }).catch(() => {}))
      }
      return Promise.all(tasks).then(() => { this.loading = false; this.refreshBadge() })
    },
    refreshBadge() {
      const n = this.pendingCount + this.alertCount
      if (n > 0) {
        uni.setTabBarBadge({ index: 1, text: n > 99 ? '99+' : String(n) })
      } else {
        uni.removeTabBarBadge({ index: 1 })
      }
    },
    goApprove() { uni.navigateTo({ url: '/pages/hotel/approve/list?storeId=' + (this.storeId || '') + '&storeName=' + encodeURIComponent(this.storeName || '') }) },
    goAlert() { uni.navigateTo({ url: '/pages/hotel/alert/index?storeId=' + (this.storeId || '') + '&storeName=' + encodeURIComponent(this.storeName || '') }) },
    goRoom() { uni.navigateTo({ url: '/pages/hotel/room/index?storeId=' + (this.storeId || '') + '&storeName=' + encodeURIComponent(this.storeName || '') }) },
    goTrend() { uni.navigateTo({ url: '/pages/hotel/trend/index?storeId=' + (this.storeId || '') + '&storeName=' + encodeURIComponent(this.storeName || '') }) },
    goGroup() { uni.navigateTo({ url: '/pages/hotel/group/index' }) },
    goFinance() { uni.navigateTo({ url: '/pages/hotel/finance/index?storeId=' + (this.storeId || '') }) },
    goAudit() { uni.navigateTo({ url: '/pages/hotel/audit/index?storeId=' + (this.storeId || '') + '&storeName=' + encodeURIComponent(this.storeName || '') }) }
  }
}
</script>

<style lang="scss" scoped>
.dash { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { position: relative; padding: 40rpx 30rpx 60rpx; overflow: hidden; }
.hero-bg { position: absolute; inset: 0; background: $pms-hero-glow, $pms-hero-bg; }
.hero-row { position: relative; display: flex; justify-content: space-between; align-items: center; }
.hello { display: flex; flex-direction: column; }
.hello-main { color: $pms-hero-title; font-size: 38rpx; font-weight: 700; }
.hello-sub { color: $pms-hero-sub; font-size: 24rpx; margin-top: 8rpx; }
.store-chip { display: flex; align-items: center; background: $pms-hero-chip-bg; border: 1rpx solid $pms-hero-chip-bd; border-radius: 40rpx; padding: 12rpx 24rpx; }
.store-name { color: $pms-hero-chip-tx; font-size: 26rpx; max-width: 260rpx; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.store-caret { color: $pms-hero-chip-tx; margin-left: 10rpx; font-size: 22rpx; }
.bizdate { position: relative; margin-top: 24rpx; color: $pms-hero-sub; font-size: 24rpx; }

.todo-bar { display: flex; margin: -36rpx 24rpx 20rpx; background: #fff; border-radius: 20rpx; padding: 26rpx 0; box-shadow: $pms-card-shadow; position: relative; }
.todo-item { flex: 1; display: flex; flex-direction: column; align-items: center; }
.todo-split { width: 1rpx; background: #eef0f5; }
.todo-num { font-size: 44rpx; font-weight: 700; }
.todo-num.warn { color: #d97706; }
.todo-num.danger { color: #dc2626; }
.todo-label { font-size: 24rpx; color: #8a94a6; margin-top: 6rpx; }

.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 60rpx 0; }

.grid4 { display: flex; flex-wrap: wrap; padding: 0 16rpx; }
.kpi { width: calc(50% - 16rpx); margin: 8rpx; box-sizing: border-box; background: #fff; border-radius: 18rpx;
  display: flex; flex-direction: column; align-items: center; padding: 30rpx 0; }
.kpi-v { font-size: 48rpx; font-weight: 700; }
.kpi-pct { font-size: 24rpx; }
.c-blue { color: $pms-sky; } .c-cyan { color: $pms-green; } .c-orange { color: $pms-orange; } .c-purple { color: $pms-indigo; }
.kpi-k { font-size: 24rpx; color: #8a94a6; margin-top: 8rpx; }

.card { background: #fff; border-radius: 18rpx; margin: 16rpx 24rpx; padding: 26rpx; }
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; }
.card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.card-tip { font-size: 22rpx; color: #6b7280; }

.rev-row { display: flex; }
.rev-main { flex: 1; }
.rev-money { font-size: 52rpx; font-weight: 700; color: $pms-indigo; }
.rev-sub { margin-top: 14rpx; display: flex; }
.tag { font-size: 22rpx; padding: 6rpx 14rpx; border-radius: 8rpx; margin-right: 12rpx; }
.tag-a { background: rgba(37,99,235,.1); color: #2563eb; }
.tag-b { background: rgba(124,58,237,.1); color: #7c3aed; }
.rev-mini { width: 260rpx; border-left: 1rpx solid #eef0f5; padding-left: 24rpx; }
.mini-line { display: flex; justify-content: space-between; font-size: 24rpx; color: #8a94a6; padding: 10rpx 0; }
.mini-v { color: #1f2937; font-weight: 600; }

.bar { display: flex; align-items: center; padding: 12rpx 0; }
.bar-name { width: 150rpx; font-size: 24rpx; color: #4b5563; }
.bar-track { flex: 1; height: 16rpx; background: #f0f2f6; border-radius: 10rpx; overflow: hidden; }
.bar-fill { height: 100%; border-radius: 10rpx; }
.fill-a { background: $pms-fill-a; }
.fill-b { background: $pms-fill-b; }
.fill-c { background: $pms-fill-c; }
.bar-val { width: 160rpx; text-align: right; font-size: 24rpx; color: #1f2937; }
.bar-empty { text-align: center; color: #b6bdca; font-size: 24rpx; padding: 20rpx 0; }

.entry-grid { display: flex; flex-wrap: wrap; }
.entry { width: 25%; display: flex; flex-direction: column; align-items: center; padding: 16rpx 0; }
.entry-ico { width: 84rpx; height: 84rpx; border-radius: 22rpx; display: flex; align-items: center; justify-content: center; }
.entry-ico text { color: #fff; font-size: 34rpx; font-weight: 700; }
.e-a { background: $pms-ico-blue; }
.e-b { background: $pms-ico-red; }
.e-c { background: $pms-ico-green; }
.e-d { background: $pms-ico-purple; }
.e-e { background: $pms-ico-indigo; }
.e-f { background: $pms-ico-cyan; }
.e-g { background: $pms-ico-orange; }
.entry-t { font-size: 24rpx; color: #4b5563; margin-top: 12rpx; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 20rpx; }
</style>
