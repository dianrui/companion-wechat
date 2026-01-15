<script setup lang="ts">
import { ref } from 'vue'

definePage({
  name: 'renew-manager',
  layout: 'default',
})
const userStore = useUserStore()
function handleClickLeft() {
  uni.navigateBack()
}
const { data: orderResponse, loading, error } = useRequest(() =>
  Apis.miniAppOrderController.listMyOrders({}), {
  immediate: true,
})
const firstOrder = computed(() => {
  return orderResponse?.value?.orders?.[0]
})
const otherOrders = computed(() => {
  const orders = orderResponse?.value?.orders
  if (!Array.isArray(orders))
    return []
  return orders.slice(1)
})
const { send } = useRequest(
  (contractCode: string) =>
    Apis.miniAppOrderController.cancelContract({
      data: {
        contractCode,
      },
    }),
  {
    immediate: false,
  },
)
async function onCancel(contractCode: string) {
  await send(contractCode)
  uni.showToast({ title: '解约成功', icon: 'success' })
}
const showHistory = ref(false)
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        续费管理
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>

  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <view style="display: flex; justify-content: center; align-items: center; width: 100%">
      <image src="@/static/about-line.png" mode="widthFix" style="width: 80%" />
    </view>
    <wd-gap />
    <wd-card
      custom-style="background-color:#31436F;width:85%;padding:20rpx"
    >
      <view style="display: flex; align-items: center;justify-content: space-between;">
        <view>
          <image
            src="@/static/icon-vip.png"
            mode="aspectFit"
            style="width: 12px; height: 12px"
          />
          <wd-text :text="firstOrder?.productName" size="small" custom-style="color:#fff; margin-left: 16rpx" />
          <wd-text text="连续包月" size="small" custom-style="color:#fff; margin-left: 16rpx" />
        </view>
        <view
          style="
            background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
            padding: 6rpx 12rpx;
            border-radius: 12rpx;
            text-align: center;
            width: 120rpx;
            color: white;
          "
        >
          已生效
        </view>
      </view>
      <wd-gap />
      <view style="display: flex;  align-items: center;">
        <wd-text text="签约渠道" size="small" custom-style="color:#fff;width: 240rpx" />
        <wd-text text="签约渠道" size="small" custom-style="color:#fff;" />
      </view>
      <view style="display: flex;  align-items: center;">
        <wd-text text="签约时间" size="small" custom-style="color:#fff;width: 240rpx" />
        <wd-text :text="formatDate(firstOrder?.effectiveAt)" size="small" custom-style="color:#fff;" />
      </view>
      <view style="display: flex;  align-items: center;">
        <wd-text text="下次扣费时间" size="small" custom-style="color:#fff;width: 240rpx" />
        <wd-text :text="formatDate(firstOrder?.paidAt)" size="small" custom-style="color:#fff;" />
      </view>
      <view style="display: flex;  align-items: center;">
        <wd-text text="下次扣费金额" size="small" custom-style="color:#fff;width: 240rpx" />
        <wd-text :text="`${firstOrder?.amount}元`" size="small" custom-style="color:#fff;" />
      </view>
      <view style="display: flex; justify-content: flex-end; align-items: right;width: 100%;gap: 20px">
        <wd-button
          v-if="firstOrder?.remaining?.auto_granted === true"
          plain
          size="small"
          custom-style="color:#fff; border:1px solid #fff; border-radius: 12px; background: transparent;width:22%"
          @click="onCancel(firstOrder?.orderNo)"
        >
          解约
        </wd-button>
      </view>
    </wd-card>
    <view v-if="Array.isArray(otherOrders) && otherOrders?.length > 0" class="history-toggle" @click="showHistory = !showHistory">
      <view class="line left" />

      <text class="history-text">
        {{ showHistory ? '收起历史记录' : '展开历史记录' }}
      </text>

      <view class="line right" />
    </view>

    <scroll-view v-if="showHistory" scroll-y class="history-scroll">
      <wd-card
        v-for="(item, index) in [1, 2, 2, 3, 4]"
        :key="index"
        custom-style="background-color:#31436F;width:85%;padding:20rpx"
      >
        <view style="display: flex; align-items: center;justify-content: space-between;">
          <view>
            <image
              src="@/static/icon-vip.png"
              mode="aspectFit"
              style="width: 12px; height: 12px"
            />
            <wd-text text="会员" size="small" custom-style="color:#fff; margin-left: 16rpx" />
            <wd-text text="连续包月" size="small" custom-style="color:#fff; margin-left: 16rpx" />
          </view>
          <view
            style="
            background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
            padding: 6rpx 12rpx;
            border-radius: 12rpx;
            text-align: center;
            width: 120rpx;
            color: white;
          "
          >
            已生效
          </view>
        </view>
        <wd-gap />
        <view style="display: flex;  align-items: center;">
          <wd-text text="签约渠道" size="small" custom-style="color:#fff;width: 240rpx" />
          <wd-text text="签约渠道" size="small" custom-style="color:#fff;" />
        </view>
        <view style="display: flex;  align-items: center;">
          <wd-text text="签约时间" size="small" custom-style="color:#fff;width: 240rpx" />
          <wd-text text="2025-12-12" size="small" custom-style="color:#fff;" />
        </view>
        <view style="display: flex;  align-items: center;">
          <wd-text text="下次扣费时间" size="small" custom-style="color:#fff;width: 240rpx" />
          <wd-text text="2025-12-12" size="small" custom-style="color:#fff;" />
        </view>
        <view style="display: flex;  align-items: center;">
          <wd-text text="下次扣费金额" size="small" custom-style="color:#fff;width: 240rpx" />
          <wd-text text="9.9元" size="small" custom-style="color:#fff;" />
        </view>
      </wd-card>
      <wd-gap safe-area-bottom height="80" />
    </scroll-view>
  </view>
</template>

<style scoped>
   .content {
    width: 100%;
    display: flex;
    height: 100vh;
    flex-direction: column;
    align-items: center; /* ⬅︎ 水平居中关键 */
  }
  .history-scroll {
  width: 100%;
  flex: 1;            /* ⬅︎ 占用剩余空间 */
  overflow: hidden;   /* ⬅︎ 防止穿透 */
}
.history-toggle {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 12px 16px;
  box-sizing: border-box;
}

.line {
  flex: 1;
  border-top: 1rpx solid #ffffff; /* ⚠️ 用 rpx + border */
  opacity: 0.8;
}

.left {
  margin-right: 12px;
}

.right {
  margin-left: 12px;
}

.history-text {
  color: #ffffff;
  font-size: 14px;
  white-space: nowrap;
}
</style>
