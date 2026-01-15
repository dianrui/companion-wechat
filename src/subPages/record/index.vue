<script setup lang="ts">
import { useGlobalToast } from '@/composables/useGlobalToast'

const globalToast = useGlobalToast()
function handleClickLeft() {
  uni.navigateBack()
}
definePage({
  name: 'record',
  layout: 'default',
})

const { data, onSuccess, onError } = useRequest(
  () => Apis.miniAppPointsController.getUsageLogs(),
  {
    immediate: true,
  },
)
// 监听请求状态
onSuccess((res) => {
  console.log('onSuccess')
  if (res?.data?.total === 0) {
    globalToast.warning('暂无记录')
  }
})

onError((error) => {
  console.error('请求失败:', error)
})
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        兑换记录
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>

  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />

    <scroll-view
      :scroll-y="true"
      style="height: 80vh; width: 100%;"
      :show-scrollbar="false"
    >
      <wd-card
        v-for="(item, index) in data?.logs || []"
        :key="index"
        custom-style="background-color:#31436F;width:85%;margin-bottom: 8px;"
      >
        <template #title>
          <view style="display: flex;justify-content: space-between;align-items: center;">
            <wd-text :text="`${item.points}`" custom-style="font-size:26rpx" type="error" />
            <wd-text :text="`剩余积分:${item.balanceAfter ?? 0}`" custom-style="color:#fff;font-size:26rpx" />
          </view>
        </template>
        <wd-text :text="`${item.reason}`" size="small" :lines="1" custom-style="color:#fff;font-size:24rpx" />
        <wd-text :text="`关联订单:${item.bizRef}`" size="small" :lines="1" custom-style="color:#fff;font-size:24rpx" />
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
