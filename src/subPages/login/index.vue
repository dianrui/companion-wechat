<script setup lang="ts">
import { ref } from 'vue'

definePage({
  name: 'login',
  layout: 'default',
})

const platform = ref('unknown')

// #ifdef APP-PLUS
platform.value = 'APP-PLUS'
// #endif

// #ifdef MP-WEIXIN
platform.value = 'MP-WEIXIN'
// #endif

const userStore = useUserStore()
const router = useRouter()
const second = ref(60)
const showText = ref(true)
const phone = ref('')
const yzm = ref('')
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

async function login() {
  if (!phone.value) {
    uni.showToast({ title: '请输入手机号', icon: 'none' })
    return
  }

  if (!/^1[3,45789]\d{9}$/.test(phone.value)) {
    uni.showToast({ title: '请输入正确手机号', icon: 'none' })
    return
  }

  if (!yzm.value) {
    uni.showToast({ title: '请输入验证码', icon: 'none' })
    return
  }
  await userStore.login(phone.value, yzm.value).catch((e) => {
    console.error(e.message)
  })
  if (userStore.isLoggedIn) {
    uni.showToast({ title: '登录成功！', icon: 'success' })
    router.pushTab({ name: 'home' })
  }
}
const { data: captchaRes, send: getCaptchaCode } = useRequest(() => Apis.authController.getCaptcha(), {
  immediate: false,
  onSuccess(res: any) {
    console.log('获取验证码成功', res)
  },
  onError(err: any) {
    console.error('获取验证码失败', err)
  },
})
function getCode() {
  showText.value = false
  getCaptchaCode({ phone: phone.value })
  let count = second.value

  const interval = setInterval(() => {
    count--
    second.value = count

    if (count <= 0) {
      clearInterval(interval)
      second.value = 60
      showText.value = true
    }
  }, 1000)
}
</script>

<template>
  <view class="t-login">
    <!-- 页面装饰图片 -->
    <image class="img-a" src="@/static/2.png" />
    <image class="img-b" src="@/static/3.png" />
    <!-- 标题 -->
    <view class="t-b">
      欢迎回来！{{ platform }}
    </view>
    <!-- 微信小程序 -->
    <!-- #ifdef MP-WEIXIN -->
    <view class="login-content">
      <button class="wechat-login-btn" open-type="getPhoneNumber" @getphonenumber="getPhoneNumber">
        手机号快捷登录
      </button>
    </view>
    <view class="t-b">
      <wd-button type="text" @click="setMode">
        游客模式
      </wd-button>
    </view>
    <!-- #endif -->
    <!-- APP端微信登录 -->
    <form class="cl">
      <view class="t-a">
        <image src="@/static/sj.png" />
        <input v-model="phone" type="number" name="phone" placeholder="请输入手机号" maxlength="11">
      </view>
      <view class="t-a">
        <image src="@/static/yz.png" />
        <input v-model="yzm" type="number" name="code" :maxlength="6" placeholder="请输入验证码">
        <view v-if="showText" class="t-c" @tap="getCode">
          发送短信
        </view>
        <view v-else class="t-c" style="background-color: #a7a7a7">
          重新发送({{ second }})
        </view>
      </view>
      <button @tap="login">
        登 录
      </button>
    </form>
  </view>
</template>

<style>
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

.icon-btn {
  padding: 0;
  margin: 0;
  background: #00000000;
  border: none;

  /* 关键 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-btn::after {
  border: none;
  /* 去掉小程序默认点击边框 */
}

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

.t-login button {
  font-size: 28rpx;
  background: #5677fc;
  color: #fff;
  height: 90rpx;
  line-height: 90rpx;
  border-radius: 50rpx;
  box-shadow: 0 5px 7px 0 rgba(86, 119, 252, 0.2);
}

.t-login input {
  padding: 0 20rpx 0 120rpx;
  height: 90rpx;
  line-height: 90rpx;
  margin-bottom: 50rpx;
  background: #f8f7fc;
  border: 1px solid #e9e9e9;
  font-size: 28rpx;
  border-radius: 50rpx;
}

.t-login .t-a {
  position: relative;
}

.t-login .t-a image {
  width: 40rpx;
  height: 40rpx;
  position: absolute;
  left: 40rpx;
  top: 28rpx;
  border-right: 2rpx solid #dedede;
  padding-right: 20rpx;
}

.t-login .t-b {
  text-align: left;
  font-size: 46rpx;
  color: #000;
  padding: 300rpx 0 120rpx 0;
  font-weight: bold;
}

.t-login .t-c {
  position: absolute;
  right: 22rpx;
  top: 22rpx;
  background: #5677fc;
  color: #fff;
  font-size: 24rpx;
  border-radius: 50rpx;
  height: 50rpx;
  line-height: 50rpx;
  padding: 0 25rpx;
}

.t-login .t-d {
  text-align: center;
  color: #999;
  margin: 80rpx 0;
}

.t-login .t-e {
  text-align: center;
  width: 250rpx;
  margin: 80rpx auto 0;
}

.t-login .t-g {
  float: left;
  width: 50%;
}

.t-login .t-e image {
  width: 50rpx;
  height: 50rpx;
}

.t-login .t-f {
  text-align: center;
  margin: 200rpx 0 0 0;
  color: #666;
}

.t-login .t-f text {
  margin-left: 20rpx;
  color: #aaaaaa;
  font-size: 27rpx;
}

.t-login .uni-input-placeholder {
  color: #000;
}

.cl {
  zoom: 1;
}

.cl:after {
  clear: both;
  display: block;
  visibility: hidden;
  height: 0;
  content: '\20';
}
</style>
