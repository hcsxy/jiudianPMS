<template>
  <view class="login">
    <!-- 背景光晕 -->
    <view class="bg"></view>
    <view class="orb o1"></view>
    <view class="orb o2"></view>
    <view class="orb o3"></view>

    <!-- 品牌区 -->
    <view class="brand">
      <view class="brand-logo">
        <image class="brand-img" :src="globalConfig.appInfo.logo" mode="aspectFit"></image>
      </view>
      <text class="brand-title">酒店PMS</text>
      <text class="brand-sub">移动经营管控平台</text>
    </view>

    <!-- 玻璃拟态表单 -->
    <view class="panel">
      <view class="field">
        <view class="iconfont icon-user f-ico"></view>
        <input v-model="loginForm.username" class="f-input" type="text" placeholder="请输入账号" placeholder-class="ph" maxlength="30" />
      </view>
      <view class="field">
        <view class="iconfont icon-password f-ico"></view>
        <input v-model="loginForm.password" type="password" class="f-input" placeholder="请输入密码" placeholder-class="ph" maxlength="20" />
      </view>
      <view class="field code-field" v-if="captchaEnabled">
        <view class="iconfont icon-code f-ico"></view>
        <input v-model="loginForm.code" class="f-input" type="number" placeholder="请输入验证码" placeholder-class="ph" maxlength="4" />
        <image class="code-img" :src="codeUrl" @click="getCode" mode="aspectFit"></image>
      </view>
      <button class="submit" :loading="loading" @click="handleLogin">登 录</button>
      <view class="reg" v-if="register">
        <text class="reg-a">没有账号？</text>
        <text class="reg-b" @click="handleUserRegister">立即注册</text>
      </view>
    </view>

    <view class="agreement">
      <text class="ag-a">登录即代表同意</text>
      <text class="ag-b" @click="handleUserAgrement">《用户协议》</text>
      <text class="ag-b" @click="handlePrivacy">《隐私协议》</text>
    </view>

    <!-- 登录成功动效 -->
    <view class="ok-overlay" v-if="success">
      <view class="ok-ring">
        <text class="ok-mark">✓</text>
      </view>
      <text class="ok-text">身份验证通过</text>
    </view>
  </view>
</template>

<script>
  import { getCodeImg } from '@/api/login'
  import { getToken } from '@/utils/auth'

  export default {
    data() {
      return {
        codeUrl: "",
        captchaEnabled: true,
        // 用户注册开关
        register: false,
        loading: false,
        success: false,
        globalConfig: getApp().globalData.config,
        loginForm: {
          username: "admin",
          password: "admin123",
          code: "",
          uuid: ""
        }
      }
    },
    created() {
      this.getCode()
    },
    onLoad() {
      //#ifdef H5
      if (getToken()) {
        this.$tab.reLaunch('/pages/index')
      }
      //#endif
    },
    methods: {
      // 用户注册
      handleUserRegister() {
        this.$tab.redirectTo(`/pages/register`)
      },
      // 隐私协议
      handlePrivacy() {
        let site = this.globalConfig.appInfo.agreements[0]
        this.$tab.navigateTo(`/pages/common/webview/index?title=${site.title}&url=${site.url}`)
      },
      // 用户协议
      handleUserAgrement() {
        let site = this.globalConfig.appInfo.agreements[1]
        this.$tab.navigateTo(`/pages/common/webview/index?title=${site.title}&url=${site.url}`)
      },
      // 获取图形验证码
      getCode() {
        getCodeImg().then(res => {
          this.captchaEnabled = res.captchaEnabled === undefined ? true : res.captchaEnabled
          if (this.captchaEnabled) {
            this.codeUrl = 'data:image/gif;base64,' + res.img
            this.loginForm.uuid = res.uuid
          }
        })
      },
      // 登录方法
      async handleLogin() {
        if (this.loginForm.username === "") {
          this.$modal.msgError("请输入账号")
        } else if (this.loginForm.password === "") {
          this.$modal.msgError("请输入密码")
        } else if (this.loginForm.code === "" && this.captchaEnabled) {
          this.$modal.msgError("请输入验证码")
        } else {
          this.pwdLogin()
        }
      },
      // 密码登录
      async pwdLogin() {
        this.loading = true
        this.$store.dispatch('Login', this.loginForm).then(() => {
          this.loading = false
          this.success = true
          setTimeout(() => { this.loginSuccess() }, 900)
        }).catch(() => {
          this.loading = false
          if (this.captchaEnabled) {
            this.getCode()
          }
        })
      },
      // 登录成功后，处理函数
      loginSuccess(result) {
        // 设置用户信息
        this.$store.dispatch('GetInfo').then(res => {
          this.$tab.reLaunch('/pages/index')
        })
      }
    }
  }
</script>

<style lang="scss" scoped>
  page { background-color: #0b1734; }

  .login {
    position: relative; min-height: 100vh; overflow: hidden;
    display: flex; flex-direction: column; align-items: center;
    padding: 0 48rpx; box-sizing: border-box;
  }
  .bg { position: absolute; inset: 0; background: $pms-hero-bg; z-index: 0; }
  .orb { position: absolute; border-radius: 50%; filter: blur(60rpx); z-index: 0; }
  .o1 { width: 420rpx; height: 420rpx; top: -80rpx; right: -100rpx; background: rgba(56,189,248,.28); }
  .o2 { width: 360rpx; height: 360rpx; top: 340rpx; left: -120rpx; background: rgba(99,102,241,.30); }
  .o3 { width: 300rpx; height: 300rpx; bottom: -60rpx; right: 40rpx; background: rgba(124,58,237,.26); }

  /* 品牌 */
  .brand { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; margin-top: 130rpx; }
  .brand-logo { width: 128rpx; height: 128rpx; border-radius: 32rpx; background: $pms-accent-h;
    display: flex; align-items: center; justify-content: center; box-shadow: 0 12rpx 40rpx rgba(56,189,248,.4); }
  .brand-img { width: 84rpx; height: 84rpx; border-radius: 16rpx; }
  .brand-title { color: $pms-hero-title; font-size: 48rpx; font-weight: 700; margin-top: 28rpx; letter-spacing: 4rpx; }
  .brand-sub { color: $pms-hero-sub; font-size: 26rpx; margin-top: 12rpx; letter-spacing: 2rpx; }

  /* 玻璃表单 */
  .panel { position: relative; z-index: 2; width: 100%; margin-top: 70rpx; padding: 44rpx 36rpx;
    background: rgba(255,255,255,.06); border: 1rpx solid rgba(148,197,255,.18); border-radius: 28rpx; }
  .field { display: flex; align-items: center; height: 92rpx; margin-bottom: 30rpx; padding: 0 24rpx;
    background: rgba(255,255,255,.05); border: 1rpx solid rgba(148,197,255,.16); border-radius: 16rpx; }
  .f-ico { font-size: 40rpx; color: $pms-sky; margin-right: 18rpx; }
  .f-input { flex: 1; color: $pms-hero-title; font-size: 30rpx; text-align: left; }
  .ph { color: rgba(159,182,222,.6); }
  .code-field { padding-right: 12rpx; }
  .code-img { width: 180rpx; height: 68rpx; border-radius: 10rpx; margin-left: 16rpx; background: #fff; }

  .submit { margin-top: 20rpx; height: 96rpx; line-height: 96rpx; border: none; border-radius: 16rpx;
    background: $pms-accent-h; color: #fff; font-size: 34rpx; font-weight: 600; letter-spacing: 8rpx;
    box-shadow: 0 12rpx 32rpx rgba(56,189,248,.32); }
  .submit::after { border: none; }
  .reg { display: flex; justify-content: center; margin-top: 28rpx; }
  .reg-a { color: $pms-hero-sub; font-size: 26rpx; }
  .reg-b { color: $pms-sky; font-size: 26rpx; margin-left: 8rpx; }

  .agreement { position: relative; z-index: 2; margin-top: auto; padding: 60rpx 0 40rpx; }
  .ag-a { color: rgba(159,182,222,.7); font-size: 24rpx; }
  .ag-b { color: rgba(165,216,255,.85); font-size: 24rpx; margin: 0 4rpx; }

  /* 登录成功遮罩 */
  .ok-overlay { position: fixed; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center;
    background: rgba(11,23,52,.72); }
  .ok-ring { width: 160rpx; height: 160rpx; border-radius: 50%; border: 4rpx solid $pms-green;
    display: flex; align-items: center; justify-content: center; box-shadow: 0 0 60rpx rgba(52,211,153,.5);
    animation: ok-pop .5s cubic-bezier(.2,.9,.3,1.4) forwards; }
  .ok-mark { color: $pms-green; font-size: 92rpx; font-weight: 700; line-height: 1; }
  .ok-text { color: $pms-hero-title; font-size: 30rpx; margin-top: 32rpx; letter-spacing: 2rpx;
    animation: ok-fade .5s .2s forwards; opacity: 0; }
  @keyframes ok-pop { 0% { transform: scale(.4); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
  @keyframes ok-fade { 0% { opacity: 0; } 100% { opacity: 1; } }
</style>
