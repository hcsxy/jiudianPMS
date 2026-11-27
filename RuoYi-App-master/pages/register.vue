<template>
  <view class="login">
    <view class="bg"></view>
    <view class="orb o1"></view>
    <view class="orb o2"></view>
    <view class="orb o3"></view>

    <view class="brand">
      <view class="brand-logo">
        <image class="brand-img" :src="globalConfig.appInfo.logo" mode="aspectFit"></image>
      </view>
      <text class="brand-title">酒店PMS</text>
      <text class="brand-sub">创建您的操作账号</text>
    </view>

    <view class="panel">
      <view class="field">
        <view class="iconfont icon-user f-ico"></view>
        <input v-model="registerForm.username" class="f-input" type="text" placeholder="请输入账号" placeholder-class="ph" maxlength="30" />
      </view>
      <view class="field">
        <view class="iconfont icon-password f-ico"></view>
        <input v-model="registerForm.password" type="password" class="f-input" placeholder="请输入密码" placeholder-class="ph" maxlength="20" />
      </view>
      <view class="field">
        <view class="iconfont icon-password f-ico"></view>
        <input v-model="registerForm.confirmPassword" type="password" class="f-input" placeholder="请再次输入密码" placeholder-class="ph" maxlength="20" />
      </view>
      <view class="field code-field" v-if="captchaEnabled">
        <view class="iconfont icon-code f-ico"></view>
        <input v-model="registerForm.code" class="f-input" type="number" placeholder="请输入验证码" placeholder-class="ph" maxlength="4" />
        <image class="code-img" :src="codeUrl" @click="getCode" mode="aspectFit"></image>
      </view>
      <button class="submit" @click="handleRegister()">注 册</button>
      <view class="reg">
        <text class="reg-b" @click="handleUserLogin">使用已有账号登录</text>
      </view>
    </view>
  </view>
</template>

<script>
  import { getCodeImg, register } from '@/api/login'

  export default {
    data() {
      return {
        codeUrl: "",
        captchaEnabled: true,
        globalConfig: getApp().globalData.config,
        registerForm: {
          username: "",
          password: "",
          confirmPassword: "",
          code: "",
          uuid: ""
        }
      }
    },
    created() {
      this.getCode()
    },
    methods: {
      // 用户登录
      handleUserLogin() {
        this.$tab.navigateTo(`/pages/login`)
      },
      // 获取图形验证码
      getCode() {
        getCodeImg().then(res => {
          this.captchaEnabled = res.captchaEnabled === undefined ? true : res.captchaEnabled
          if (this.captchaEnabled) {
            this.codeUrl = 'data:image/gif;base64,' + res.img
            this.registerForm.uuid = res.uuid
          }
        })
      },
      // 注册方法
      async handleRegister() {
        if (this.registerForm.username === "") {
          this.$modal.msgError("请输入您的账号")
        } else if (this.registerForm.password === "") {
          this.$modal.msgError("请输入您的密码")
        } else if (this.registerForm.confirmPassword === "") {
          this.$modal.msgError("请再次输入您的密码")
        } else if (this.registerForm.password !== this.registerForm.confirmPassword) {
          this.$modal.msgError("两次输入的密码不一致")
        } else if (this.registerForm.code === "" && this.captchaEnabled) {
          this.$modal.msgError("请输入验证码")
        } else {
          this.$modal.loading("注册中，请耐心等待...")
          this.register()
        }
      },
      // 用户注册
      async register() {
        register(this.registerForm).then(res => {
          this.$modal.closeLoading()
          uni.showModal({
          	title: "系统提示",
          	content: "恭喜你，您的账号 " + this.registerForm.username + " 注册成功！",
          	success: function (res) {
          		if (res.confirm) {
                uni.redirectTo({ url: `/pages/login` });
          		}
          	}
          })
        }).catch(() => {
          if (this.captchaEnabled) {
            this.getCode()
          }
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

  .brand { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; margin-top: 110rpx; }
  .brand-logo { width: 112rpx; height: 112rpx; border-radius: 28rpx; background: $pms-accent-h;
    display: flex; align-items: center; justify-content: center; box-shadow: 0 12rpx 40rpx rgba(56,189,248,.4); }
  .brand-img { width: 76rpx; height: 76rpx; border-radius: 16rpx; }
  .brand-title { color: $pms-hero-title; font-size: 44rpx; font-weight: 700; margin-top: 24rpx; letter-spacing: 4rpx; }
  .brand-sub { color: $pms-hero-sub; font-size: 26rpx; margin-top: 10rpx; letter-spacing: 2rpx; }

  .panel { position: relative; z-index: 2; width: 100%; margin-top: 56rpx; padding: 40rpx 36rpx;
    background: rgba(255,255,255,.06); border: 1rpx solid rgba(148,197,255,.18); border-radius: 28rpx; }
  .field { display: flex; align-items: center; height: 88rpx; margin-bottom: 26rpx; padding: 0 24rpx;
    background: rgba(255,255,255,.05); border: 1rpx solid rgba(148,197,255,.16); border-radius: 16rpx; }
  .f-ico { font-size: 40rpx; color: $pms-sky; margin-right: 18rpx; }
  .f-input { flex: 1; color: $pms-hero-title; font-size: 30rpx; text-align: left; }
  .ph { color: rgba(159,182,222,.6); }
  .code-field { padding-right: 12rpx; }
  .code-img { width: 180rpx; height: 66rpx; border-radius: 10rpx; margin-left: 16rpx; background: #fff; }

  .submit { margin-top: 16rpx; height: 92rpx; line-height: 92rpx; border: none; border-radius: 16rpx;
    background: $pms-accent-h; color: #fff; font-size: 32rpx; font-weight: 600; letter-spacing: 8rpx;
    box-shadow: 0 12rpx 32rpx rgba(56,189,248,.32); }
  .submit::after { border: none; }
  .reg { display: flex; justify-content: center; margin-top: 26rpx; }
  .reg-b { color: $pms-sky; font-size: 26rpx; }
</style>
