<template>
  <view class="ops">
    <view class="hero">
      <view class="hero-row">
        <text class="hero-title">运维健康</text>
        <text class="chip" :class="linkCls">{{ ov.linkStatus || '—' }}</text>
      </view>
      <view class="link-time" v-if="ov.lastSuccessTime">最近成功同步：{{ ov.lastSuccessTime }}</view>
    </view>

    <view v-if="loading" class="state">加载中…</view>
    <view v-else-if="!allowed" class="state">无 hotel:ops:monitor 权限（仅管理员可见）</view>

    <block v-else>
      <!-- 同步队列 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">同步队列</text><text class="card-tip">本地 ⇄ 集团云</text></view>
        <view class="q-grid">
          <view class="q"><text class="q-v c-blue">{{ ov.waitingTask || 0 }}</text><text class="q-k">待同步</text></view>
          <view class="q"><text class="q-v c-red">{{ ov.failedTask || 0 }}</text><text class="q-k">失败</text></view>
          <view class="q"><text class="q-v c-orange">{{ ov.conflictTask || 0 }}</text><text class="q-k">冲突</text></view>
          <view class="q"><text class="q-v c-purple">{{ ov.offlineTask || 0 }}</text><text class="q-k">离线暂存</text></view>
        </view>
        <view class="row" v-if="ov.pendingRowTotal != null"><text class="k">待补通行数</text><text class="v">{{ ov.pendingRowTotal }}</text></view>
      </view>

      <!-- 链路状态 -->
      <view class="card">
        <view class="card-hd"><text class="card-title">链路状态</text></view>
        <view class="row"><text class="k">当前门店</text><text class="v">{{ storeName || '集团视角' }}</text></view>
        <view class="row"><text class="k">连通状态</text><text class="v" :class="linkCls === 'ok' ? 'ok' : 'bad'">{{ ov.linkStatus || '未知' }}</text></view>
        <view class="row"><text class="k">可用性</text><text class="v">{{ ov.linkAvailable ? '链路正常，可实时同步' : '链路异常，本地模式运行' }}</text></view>
      </view>

      <!-- 未处理冲突 -->
      <view class="card">
        <view class="card-hd">
          <text class="card-title">同步冲突</text>
          <text class="cnt" :class="conflicts.length ? 'red' : 'green'">{{ conflicts.length }} 待裁决</text>
        </view>
        <view v-if="!conflicts.length" class="ok-tip">没有未处理的同步冲突</view>
        <view class="cf" v-for="(c, i) in conflicts.slice(0, 20)" :key="'c'+i">
          <view class="cf-hd">
            <text class="cf-table">{{ c.dataTable }}</text>
            <text class="cf-field">{{ c.fieldName }}</text>
          </view>
          <view class="cf-val"><text class="cf-l">本地：{{ c.localValue || '—' }}</text></view>
          <view class="cf-val"><text class="cf-r">云端：{{ c.cloudValue || '—' }}</text></view>
          <text class="cf-time" v-if="c.createTime">{{ c.createTime }}</text>
        </view>
        <view class="cf-more" v-if="conflicts.length > 20">仅展示前 20 条，请在 PC 端运维控制台处理</view>
        <view class="cf-tip" v-else-if="conflicts.length">冲突裁决为敏感操作，请在 PC 端运维控制台执行</view>
      </view>
    </block>
  </view>
</template>

<script>
import { opsOverview, syncConflicts } from '@/api/hotel/alert'
import { optionStoreSelect } from '@/api/hotel/room'

export default {
  data() {
    return { loading: true, allowed: true, storeId: null, storeName: '', ov: {}, conflicts: [] }
  },
  computed: {
    linkCls() {
      const s = String(this.ov.connStatus || '')
      if (s === '1') return 'ok'
      if (s === '2') return 'bad'
      return 'warn'
    }
  },
  onLoad(options) {
    if (options && options.storeId) {
      this.storeId = options.storeId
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
      if (!this.$auth.hasPermi('hotel:ops:monitor')) { this.allowed = false; this.loading = false; return Promise.resolve() }
      this.loading = true
      return Promise.all([
        opsOverview(this.storeId).then(res => { this.ov = res.data || {} }).catch(() => { this.ov = {} }),
        syncConflicts(this.storeId).then(res => { this.conflicts = res.data || [] }).catch(() => { this.conflicts = [] })
      ]).then(() => { this.loading = false })
    }
  }
}
</script>

<style lang="scss" scoped>
.ops { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 30rpx 30rpx 40rpx; }
.hero-row { display: flex; justify-content: space-between; align-items: center; }
.hero-title { color: $pms-hero-title; font-size: 34rpx; font-weight: 700; }
.chip { font-size: 24rpx; padding: 8rpx 24rpx; border-radius: 30rpx; color: #fff; }
.chip.ok { background: rgba(52,211,153,.25); border: 1rpx solid rgba(52,211,153,.55); }
.chip.warn { background: rgba(251,146,60,.25); border: 1rpx solid rgba(251,146,60,.55); }
.chip.bad { background: rgba(244,63,94,.25); border: 1rpx solid rgba(244,63,94,.55); }
.link-time { color: $pms-hero-sub; font-size: 22rpx; margin-top: 20rpx; }

.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 80rpx 0; }
.card { background: #fff; border-radius: 16rpx; margin: 16rpx 24rpx; padding: 26rpx; }
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; }
.card-tip { font-size: 22rpx; color: #9aa4b2; }
.cnt { font-size: 24rpx; padding: 4rpx 18rpx; border-radius: 20rpx; }
.cnt.red { background: rgba(244,63,94,.12); color: $pms-red; }
.cnt.green { background: rgba(52,211,153,.14); color: #059669; }

.q-grid { display: flex; margin-bottom: 8rpx; }
.q { flex: 1; display: flex; flex-direction: column; align-items: center; }
.q-v { font-size: 42rpx; font-weight: 700; }
.q-v.c-blue { color: $pms-sky; } .q-v.c-red { color: $pms-red; } .q-v.c-orange { color: #d97706; } .q-v.c-purple { color: $pms-indigo; }
.q-k { font-size: 22rpx; color: #8a94a6; margin-top: 6rpx; }

.row { display: flex; justify-content: space-between; font-size: 26rpx; padding: 12rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.row:last-child { border-bottom: none; }
.k { color: #9aa4b2; }
.v { color: #1f2937; }
.v.ok { color: #059669; }
.v.bad { color: $pms-red; }

.ok-tip { font-size: 26rpx; color: #059669; text-align: center; padding: 24rpx 0; }
.cf { padding: 18rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.cf-hd { display: flex; justify-content: space-between; align-items: center; }
.cf-table { font-size: 26rpx; color: #1f2937; font-weight: 600; }
.cf-field { font-size: 22rpx; color: $pms-indigo; background: rgba(99,102,241,.1); padding: 4rpx 16rpx; border-radius: 8rpx; }
.cf-val { margin-top: 10rpx; font-size: 24rpx; }
.cf-l { color: #059669; }
.cf-r { color: #d97706; }
.cf-time { display: block; font-size: 22rpx; color: #9aa4b2; margin-top: 8rpx; }
.cf-more { font-size: 22rpx; color: #b45309; text-align: center; padding-top: 16rpx; }
.cf-tip { font-size: 22rpx; color: #b45309; background: rgba(234,88,12,.08); padding: 14rpx 18rpx; border-radius: 10rpx; margin-top: 16rpx; }
</style>
