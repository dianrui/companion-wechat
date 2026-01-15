<script setup lang="ts">
const globalToast = useGlobalToast()
const globalLoading = useGlobalLoading()
const globalMessage = useGlobalMessage()
const userStore = useUserStore()
const router = useRouter()

function handleClickLeft() {
  uni.navigateBack()
}
async function logout() {
  globalMessage.confirm({
    title: '温馨提示',
    msg: '确认退出登录吗？',
    success: (res) => {
      if (res.action === 'confirm') {
        userStore.logout()
        router.replace({
          name: 'login',
        })
      }
    },
    fail: (res) => {
      console.log('用户取消删除')
    },
  })
}
definePage({
  name: 'setting',
  layout: 'default',
})
async function clearChatHistory() {
  globalLoading.loading('正在清空聊天记录...')
  setTimeout(() => {
    globalLoading.close()
    globalToast.success('聊天记录已清空')
  }, 4000)
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        系统设置
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>
  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <wd-card custom-style="background-color:#31436F;width:80%;padding:16px" @tap="clearChatHistory">
      <wd-text custom-style="color:#fff;font-size:16px;padding:16px" text="清空聊天记录" />
    </wd-card>
    <wd-card custom-style="background-color:#31436F;width:80%;padding:16px" @tap="logout">
      <wd-text custom-style="color:#fff;font-size:16px;padding:16px" text="退出登录" />
    </wd-card>
  </view>
</template>

<style scoped>
  .container {
    display: flex;
    align-items: center; /* 垂直居中所有元素 */
    width: 100%;
  }

  .avatar {
    width: 60px;
    height: 60px;
  }

  .title-box {
    flex: 1; /* 占据中间宽度 */
    display: flex;
    align-items: center; /* 让 text 垂直居中 */
    margin-left: 10px;
  }

  .title {
    color: #ffffff;
    font-weight: bold;
    font-size: 16px;
  }
  .page-bg {
    position: relative;
    width: 100%;
    height: 100vh;
  }
  .content {
    width: 100%;
    display: flex;
    height: 100vh;
    flex-direction: column;
    align-items: center; /* ⬅︎ 水平居中关键 */
  }
  .bg-img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
  }
  .circle {
    width: 24px; /* 圆的大小 */
    height: 24px;
    background-color: white;
    border-radius: 50%; /* 变成圆形 */
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .circle-text {
    color: #000000;
    font-size: 12px;
  }
</style>
