<template>
  <view class="work">
    <view class="topbar">
      <text class="tb-title">工作台</text>
      <text class="tb-sub">酒店PMS · 移动管控中心</text>
    </view>

    <!-- 待办提醒 -->
    <view class="todo" v-if="allowedApprove || allowedAlert">
      <view class="todo-cell" @click="open('/pages/hotel/approve/list')" v-if="allowedApprove">
        <text class="td-num orange">{{ pendingCount }}</text>
        <text class="td-label">待授权审批</text>
      </view>
      <view class="td-split" v-if="allowedApprove && allowedAlert"></view>
      <view class="todo-cell" @click="open('/pages/hotel/alert/index')" v-if="allowedAlert">
        <text class="td-num red">{{ alertCount }}</text>
        <text class="td-label">未处理告警</text>
      </view>
    </view>

    <view class="section">经营管控</view>
    <view class="grid">
      <view class="cell" v-for="(f, i) in visibleFuncs" :key="i" @click="open(f.url)">
        <view class="ico" :class="f.color"><text>{{ f.badge }}</text></view>
        <text class="name">{{ f.name }}</text>
        <text class="badge" v-if="f.count > 0">{{ f.count > 99 ? '99+' : f.count }}</text>
      </view>
    </view>

    <view class="section">数据洞察</view>
    <view class="grid">
      <view class="cell" v-for="(f, i) in visibleBoards" :key="'b'+i" @click="open(f.url)">
        <view class="ico" :class="f.color"><text>{{ f.badge }}</text></view>
        <text class="name">{{ f.name }}</text>
      </view>
    </view>

    <view class="foot">{{ nick }} · {{ storeName || '未选择门店' }}</view>
  </view>
</template>

<script>
import { optionStoreSelect } from '@/api/hotel/room'
import { pendingApprove } from '@/api/hotel/approve'
import { interfaceMonitor } from '@/api/hotel/alert'

export default {
  data() {
    return {
      storeId: null,
      storeName: '',
      pendingCount: 0,
      alertCount: 0
    }
  },
  computed: {
    nick() { return this.$store.getters.name || '操作员' },
    allowedApprove() { return this.$auth.hasPermi('hotel:approve:list') },
    allowedAlert() { return this.$auth.hasPermi('hotel:ops:alert') },
    allowedRoom() { return this.$auth.hasPermi('hotel:roomStatus:list') },
    allowedBi() { return this.$auth.hasPermi('hotel:bi:query') },
    allowedNight() { return this.$auth.hasPermi('hotel:nightAudit:list') },
    allowedAuditBoard() { return this.$auth.hasPermi('hotel:auditBoard:list') },
    allowedOps() { return this.$auth.hasPermi('hotel:ops:monitor') },
    visibleFuncs() {
      const arr = [
        { name: '移动审批', badge: '审', color: 'i-blue', url: '/pages/hotel/approve/list', show: this.allowedApprove, count: this.pendingCount },
        { name: '预警中心', badge: '警', color: 'i-red', url: '/pages/hotel/alert/index', show: this.allowedAlert, count: this.alertCount },
        { name: '房态速览', badge: '房', color: 'i-green', url: '/pages/hotel/room/index', show: this.allowedRoom, count: 0 },
        { name: '夜审状态', badge: '夜', color: 'i-indigo', url: '/pages/hotel/audit/index', show: this.allowedNight, count: 0 },
        { name: '中央稽核', badge: '稽', color: 'i-orange', url: '/pages/hotel/auditboard/index', show: this.allowedAuditBoard, count: 0 },
        { name: '运维健康', badge: '维', color: 'i-cyan', url: '/pages/hotel/ops/index', show: this.allowedOps, count: 0 }
      ]
      return arr.filter(a => a.show)
    },
    visibleBoards() {
      const arr = [
        { name: '驾驶舱', badge: '舱', color: 'i-indigo', url: 'TAB:index', show: true },
        { name: '集团驾驶舱', badge: '集', color: 'i-purple', url: '/pages/hotel/group/index', show: this.allowedBi },
        { name: '财务驾驶舱', badge: '财', color: 'i-blue', url: '/pages/hotel/finance/index', show: this.allowedBi },
        { name: '经营趋势', badge: '趋', color: 'i-green', url: '/pages/hotel/trend/index', show: this.allowedBi }
      ]
      return arr.filter(a => a.show)
    }
  },
  onShow() {
    this.refresh()
  },
  methods: {
    refresh() {
      optionStoreSelect().then(res => {
        const list = res.data || []
        if (list.length) { this.storeId = list[0].storeId; this.storeName = list[0].storeName }
        this.loadCounts()
      }).catch(() => this.loadCounts())
    },
    loadCounts() {
      if (this.allowedApprove) {
        pendingApprove({ storeId: this.storeId }).then(res => { this.pendingCount = (res.data || []).length }).catch(() => {})
      }
      if (this.allowedAlert) {
        interfaceMonitor(this.storeId).then(res => {
          const d = res.data || {}
          this.alertCount = (d.alarms || []).length
        }).catch(() => {})
      }
      this.updateBadge()
    },
    updateBadge() {
      const n = this.pendingCount + this.alertCount
      try {
        if (n > 0) uni.setTabBarBadge({ index: 1, text: n > 99 ? '99+' : String(n) })
        else uni.removeTabBarBadge({ index: 1 })
      } catch (e) {}
    },
    open(url) {
      if (url === 'TAB:index') { uni.switchTab({ url: '/pages/index' }); return }
      uni.navigateTo({ url: url + '?storeId=' + (this.storeId || '') + '&storeName=' + encodeURIComponent(this.storeName || '') })
    }
  }
}
</script>

<style lang="scss" scoped>
.work { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.topbar { background: $pms-hero-glow, $pms-hero-bg; padding: 40rpx 30rpx; }
.tb-title { color: $pms-hero-title; font-size: 40rpx; font-weight: 700; display: block; }
.tb-sub { color: $pms-hero-sub; font-size: 24rpx; margin-top: 8rpx; }

.todo { display: flex; margin: -24rpx 24rpx 0; background: #fff; border-radius: 18rpx; padding: 26rpx 0; position: relative; box-shadow: $pms-card-shadow; }
.todo-cell { flex: 1; display: flex; flex-direction: column; align-items: center; }
.td-split { width: 1rpx; background: #eef0f5; }
.td-num { font-size: 46rpx; font-weight: 700; }
.td-num.orange { color: #d97706; }
.td-num.red { color: #dc2626; }
.td-label { font-size: 24rpx; color: #8a94a6; margin-top: 6rpx; }

.section { font-size: 26rpx; color: #6b7280; margin: 30rpx 30rpx 10rpx; }
.grid { display: flex; flex-wrap: wrap; background: #fff; margin: 0 24rpx; border-radius: 18rpx; padding: 10rpx 0; }
.cell { width: 25%; display: flex; flex-direction: column; align-items: center; padding: 22rpx 0; position: relative; }
.ico { width: 88rpx; height: 88rpx; border-radius: 24rpx; display: flex; align-items: center; justify-content: center; }
.ico text { color: #fff; font-size: 36rpx; font-weight: 700; }
.i-blue { background: $pms-ico-blue; }
.i-red { background: $pms-ico-red; }
.i-green { background: $pms-ico-green; }
.i-purple { background: $pms-ico-purple; }
.i-indigo { background: $pms-ico-indigo; }
.i-orange { background: $pms-ico-orange; }
.i-cyan { background: $pms-ico-cyan; }
.i-orange { background: $pms-ico-orange; }
.i-cyan { background: $pms-ico-cyan; }
.name { font-size: 24rpx; color: #4b5563; margin-top: 12rpx; }
.badge { position: absolute; top: 14rpx; right: 34rpx; min-width: 32rpx; height: 32rpx; line-height: 32rpx; text-align: center; padding: 0 6rpx; background: #dc2626; color: #fff; font-size: 20rpx; border-radius: 16rpx; }
.foot { text-align: center; color: #b6bdca; font-size: 22rpx; margin-top: 40rpx; }
</style>
