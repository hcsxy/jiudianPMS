<template>
  <view class="dt">
    <view v-if="loading" class="state">加载中…</view>
    <block v-else-if="d">
      <view class="hero">
        <text class="hero-biz">{{ d.bizName }}</text>
        <text class="hero-amt">¥{{ money(d.amount) }}</text>
        <text class="hero-status">{{ d.statusName }}</text>
      </view>

      <view class="card">
        <view class="sec-title">申请信息</view>
        <view class="row"><text class="k">申请单号</text><text class="v">{{ d.approveNo }}</text></view>
        <view class="row"><text class="k">业务类型</text><text class="v">{{ d.bizName }}（{{ d.bizType }}）</text></view>
        <view class="row"><text class="k">关联单号</text><text class="v">{{ d.bizNo || '—' }}</text></view>
        <view class="row"><text class="k">申请人</text><text class="v">{{ d.applyUserName }}</text></view>
        <view class="row"><text class="k">申请时间</text><text class="v">{{ fmt(d.applyTime) }}</text></view>
        <view class="row col"><text class="k">申请事由</text><text class="v reason">{{ d.applyReason || '—' }}</text></view>
      </view>

      <view class="card" v-if="d.approverName">
        <view class="sec-title">审批信息</view>
        <view class="row"><text class="k">审批人</text><text class="v">{{ d.approverName }}</text></view>
        <view class="row"><text class="k">审批方式</text><text class="v">{{ wayName(d.approveWay) }}</text></view>
        <view class="row"><text class="k">审批时间</text><text class="v">{{ fmt(d.approveTime) }}</text></view>
        <view class="row col"><text class="k">审批意见</text><text class="v reason">{{ d.approveOpinion || '—' }}</text></view>
      </view>

      <view class="ops" v-if="pending && canAudit">
        <input class="opinion" v-model="opinion" placeholder="审批意见（选填）" />
        <view class="btns">
          <text class="btn reject" @click="submit(false)">驳回</text>
          <text class="btn pass" @click="submit(true)">通过授权</text>
        </view>
      </view>
      <view class="done-tip" v-else-if="!pending">该授权单已处理，当前状态：{{ d.statusName }}</view>
    </block>
  </view>
</template>

<script>
import { approveDetail, auditApprove } from '@/api/hotel/approve'

export default {
  data() {
    return { loading: true, approveId: null, d: null, opinion: '' }
  },
  computed: {
    pending() { return this.d && this.d.approveStatus === '0' },
    canAudit() { return this.$auth.hasPermi('hotel:approve:audit') }
  },
  onLoad(options) {
    this.approveId = options.approveId
    this.load()
  },
  methods: {
    money(v) { const n = parseFloat(v); return isNaN(n) ? '0' : n.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) },
    fmt(t) { return t ? String(t).substring(0, 16) : '—' },
    wayName(w) { return { '1': '移动端扫码', '2': 'PC端', '3': '自动通过' }[w] || '—' },
    load() {
      this.loading = true
      return approveDetail(this.approveId).then(res => {
        this.d = res.data || null
      }).catch(() => { this.d = null }).then(() => { this.loading = false })
    },
    submit(pass) {
      const tip = pass ? '确认通过该敏感操作授权？' : '确认驳回该授权申请？'
      uni.showModal({
        title: pass ? '通过授权' : '驳回',
        content: tip,
        success: m => {
          if (!m.confirm) return
          auditApprove(this.approveId, pass, this.opinion).then(() => {
            uni.showToast({ title: pass ? '已通过' : '已驳回', icon: 'success' })
            this.load()
          }).catch(() => {})
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.dt { min-height: 100vh; background: $pms-page-bg; padding-bottom: 40rpx; }
.state { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 120rpx 0; }
.hero { background: $pms-hero-glow, $pms-hero-bg; padding: 44rpx 30rpx; display: flex; flex-direction: column; align-items: center; }
.hero-biz { color: $pms-hero-sub; font-size: 28rpx; }
.hero-amt { color: $pms-hero-title; font-size: 60rpx; font-weight: 700; margin: 12rpx 0; }
.hero-status { color: $pms-hero-chip-tx; font-size: 24rpx; background: $pms-hero-chip-bg; border: 1rpx solid $pms-hero-chip-bd; padding: 6rpx 22rpx; border-radius: 24rpx; }
.card { background: #fff; border-radius: 16rpx; margin: 20rpx 24rpx; padding: 26rpx; }
.sec-title { font-size: 28rpx; font-weight: 600; color: #1f2937; margin-bottom: 16rpx; }
.row { display: flex; justify-content: space-between; font-size: 26rpx; padding: 12rpx 0; border-bottom: 1rpx solid #f5f6f8; }
.row.col { flex-direction: column; }
.k { color: #9aa4b2; }
.v { color: #1f2937; }
.v.reason { margin-top: 10rpx; color: #4b5563; line-height: 1.5; }
.ops { margin: 24rpx; }
.opinion { background: #fff; border-radius: 12rpx; padding: 22rpx; font-size: 26rpx; }
.btns { display: flex; gap: 20rpx; margin-top: 20rpx; }
.btn { flex: 1; text-align: center; padding: 26rpx 0; border-radius: 44rpx; font-size: 30rpx; font-weight: 600; }
.reject { background: #eef0f5; color: #6b7280; }
.pass { background: $pms-accent-h; color: #fff; }
.done-tip { text-align: center; color: #98a2b3; font-size: 26rpx; padding: 40rpx 0; }
</style>
