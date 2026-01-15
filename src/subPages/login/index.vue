<script setup lang="ts">
definePage({
  name: 'login',
  layout: 'default',
})

const userStore = useUserStore()
const router = useRouter()

async function getPhoneNumber(e: any) {
  const code = e.detail.code
  console.log('获取到的code:', code)
  if (code) {
    await userStore.phoneLogin(code).catch((e) => {
      console.error(e.message)
    })
    if (userStore.isLoggedIn) {
      uni.showToast({ title: '登录成功！', icon: 'none' })
      router.pushTab({ name: 'home' })
    }
  }
}
function setMode() {
  userStore.touristMode = true
  router.pushTab({ name: 'home' })
}
</script>

<template>
  <view class="t-login">
    <!-- 页面装饰图片 -->
    <image class="img-a" src="@/static/2.png" />
    <image class="img-b" src="@/static/3.png" />
    <!-- 标题 -->
    <view class="t-b">
      欢迎回来！
    </view>
    <view class="login-content">
      <button
        class="wechat-login-btn flex items-center justify-center gap-12rpx"
        open-type="getPhoneNumber"
        @getphonenumber="getPhoneNumber"
      >
        手机号快捷登录
      </button>
    </view>
    <view class="t-b">
      <wd-button type="text" @click="setMode">
        游客模式
      </wd-button>
    </view>
  </view>
</template>

<style>
.img-a {
  position: absolute;
  width: 100%;
  top: -280rpx;
  right: -100rpx;
}

.img-b {
  position: absolute;
  width: 50%;
  bottom: 0;
  left: -50rpx;
  margin-bottom: -200rpx;
}

.t-login {
  width: 600rpx;
  margin: 0 auto;
  font-size: 28rpx;
  color: #000;
}

.t-login .t-b {
  text-align: center;
  font-size: 46rpx;
  color: #000;
  padding: 300rpx 0 120rpx 0;
  font-weight: bold;
}

.login-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 200rpx;
}

.wechat-login-btn {
  font-size: 28rpx;
  background: #5677fc;
  color: #fff;
  height: 90rpx;
  line-height: 90rpx;
  border-radius: 50rpx;
  box-shadow: 0 5px 7px 0 rgba(86, 119, 252, 0.2);
  width: 100%;
}

.wechat-login-btn::after {
  border: none;
}
</style>
