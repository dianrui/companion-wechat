<script setup lang="ts">
import type { NoticeItemDTO } from '@/api/globals'
import { useGlobalToast } from '@/composables/useGlobalToast'

const globalToast = useGlobalToast()
const globalMessage = useGlobalMessage()
function handleClickLeft() {
  uni.navigateBack()
}
definePage({
  name: 'notice',
  layout: 'default',
})

const { data, loading, error, onSuccess, onError } = useRequest(
  () => Apis.miniAppNoticeController.getNotices({}),
  {
    immediate: true,
  },
)
// 监听请求状态
onSuccess((res) => {
  console.log('onSuccess')
  if (!Array.isArray(res?.data?.notices) || res?.data?.notices?.length === 0) {
    globalToast.warning('暂无通知')
  }
})

onError((error) => {
  console.error('请求失败:', error)
})
const msgCount = computed(() => {
  return (
    data.value?.notices?.filter(item => item.type === '2').length ?? 0
  )
})
const notices = computed(() => {
  return (
    data.value?.notices?.filter(item => item.type === '1') ?? []
  )
})
const router = useRouter()
function toMessage() {
  router.push({ name: 'message' })
}
function openUrl(item: NoticeItemDTO) {
  globalMessage.alert({
    title: item.title,
    msg: item.content,
  })
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        系统消息盒子
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>

  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <wd-card
      custom-style="box-shadow: 0 3px 1px -2px rgb(0 0 0 / 20%), 0 2px 2px 0 rgb(0 0 0 / 14%), 0 1px 5px 0 rgb(0 0 0 / 12%); border-radius: 12px;padding:12px; background-color:#3D5E8E;width:85%"
    >
      <view class="container" @click="toMessage">
        <image src="@/static/avatar-default.png" class="avatar" />

        <view class="title-box">
          <text class="title">
            消息通知
          </text>
        </view>

        <view class="circle">
          <text class="circle-text">
            {{ msgCount || 0 }}
          </text>
        </view>
      </view>
    </wd-card>
    <wd-gap />
    <view style="width: 90%">
      <wd-text text="公告列表" :lines="1" custom-style="color:#fff" size="large" />
    </view>
    <wd-gap />

    <scroll-view
      :scroll-y="true"
      style="height: 60vh; width: 100%;"
      :show-scrollbar="false"
    >
      <wd-card
        v-for="(item, index) in notices || []"
        :key="index"
        custom-style="background-color:#31436F;width:85%;margin-bottom: 8px;"
        @tap="openUrl(item)"
      >
        <template #title>
          <wd-text :text="`${item.title}`" custom-style="color:#fff;font-size:26rpx" />
        </template>
        <wd-text :text="item.content" size="small" :lines="1" custom-style="color:#fff;font-size:24rpx" />
        <template #footer>
          <wd-text :text="formatDateTime(item.createdAt || '')" size="small" :lines="1" custom-style="color:#fff;font-size:20rpx" />
        </template>
      </wd-card>
    </scroll-view>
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
