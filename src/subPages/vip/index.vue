<script setup>
definePage({
  name: 'vip',
  layout: 'default',
})
const router = useRouter()
const globalToast = useGlobalToast()
const userStore = useUserStore()
const userInfo = userStore.userInfo
function handleBack() {
  uni.navigateBack()
}
const { data } = useRequest(
  () => Apis.miniAppPointsController.getSummary(),
  {
    immediate: true,
  },
)
function toRenew() {
  router.push({ name: 'renew' })
}
function toRecord() {
  router.push({ name: 'record' })
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleBack"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        会员信息
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>

  <!-- 页面内容 -->
  <view class="content">
    <view style="display: flex; align-items: center; gap: 20px">
      <image
        src="@/static/avatar-default.png"
        mode="aspectFit"
        style="width: 100px; height: 100px"
      />
      <view>
        <wd-text size="large" custom-style="color:white" text="睿灵AI智能陪伴机器人" />
        <view v-if="userInfo?.membershipInfo?.memberType !== 0" style="display: flex; align-items: center">
          <image
            src="@/static/icon-vip.png"
            mode="aspectFit"
            style="width: 12px; height: 12px"
          />
          <wd-text text="VIP会员" size="small" custom-style="color:#fff;" />
        </view>
      </view>
    </view>
    <wd-gap />
    <view class="points-card">
      <view style="display: flex;flex-direction: row;align-items: center;justify-content: space-between;">
        <view>
          <wd-text :text="`${data?.balance || 0}`" custom-style="color:#fff" bold />
          <wd-text text=" 积分" custom-style="color:#fff" />
        </view>

        <wd-text text="积分记录 >" custom-style="color:#fff" @click="toRecord" />
      </view>
      <wd-gap />
      <wd-gap />
      <wd-row>
        <wd-col :span="8" :offset="16" class="col-bottom">
          <button class="recharge-btn" @click="toRenew">
            会员充值
          </button>
        </wd-col>
      </wd-row>
    </view>

    <view class="wrap">
      <wd-text text="会员特权" custom-style="color:#fff;font-size=52px" />
      <wd-text text="查看详情 >" custom-style="color:#fff;font-size=52px" @click="toRenew" />
    </view>
    <view class="native-grid">
      <view class="grid-item">
        <image class="grid-icon" src="@/static/vip-voice.png" mode="aspectFit" />
        <text class="grid-text">
          音色切换特权
        </text>
      </view>
      <view class="grid-item">
        <image class="grid-icon" src="@/static/vip-role.png" mode="aspectFit" />
        <text class="grid-text">
          角色切换特权
        </text>
      </view>
      <view class="grid-item">
        <image class="grid-icon" src="@/static/vip-birthday.png" mode="aspectFit" />
        <text class="grid-text">
          生日提醒特权
        </text>
      </view>
      <view class="grid-item">
        <image class="grid-icon" src="@/static/vip-chat.png" mode="aspectFit" />
        <text class="grid-text">
          80条对话特权
        </text>
      </view>
    </view>
    <view class="native-grid">
      <view class="grid-item">
        <image class="grid-icon" src="@/static/vip-memery.png" mode="aspectFit" />
        <text class="grid-text">
          30天记忆特权
        </text>
      </view>
      <view class="grid-item">
        <image class="grid-icon" src="@/static/vip-story.png" mode="aspectFit" />
        <text class="grid-text">
          设定背景故事
        </text>
      </view>
      <view class="grid-item" />
      <view class="grid-item" />
    </view>
  </view>
</template>

<style scoped>
  .native-grid {
    width: 90%;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between; /* 可改为 center 或 flex-start */
    background-color: transparent;
  }

  .grid-item {
    width: 25%; /* ⬅ 4 列关键 */
    padding: 16px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .grid-icon {
    width: 78px;
    height: 84px;
    margin-bottom: 6px;
  }

  .grid-text {
    color: #fff;
    font-size: 14px;
  }
  .wrap {
    display: flex;
    justify-content: space-between; /* 两组分别靠左右 */
    align-items: center;
    padding: 16px;
    width: 90%;
    /* 如果需要占满屏幕宽度，外层父容器通常就是 body/页面根，不用额外设置 */
  }

  .col-bottom {
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    height: 100%;
  }
  .points-card {
    width: 90%;
    height: 30vw; /* 高度可按宽度比例调整 */
    border-radius: 12px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: linear-gradient(90deg, #49beff 0%, #8048ff 100%);
    color: #fff;
    position: relative;
    margin: 20px auto;
    box-sizing: border-box;
  }

  /* 上半部分：左右布局 */
  .points-left {
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .points-num {
    font-size: 36px;
    font-weight: bold;
    line-height: 1;
    margin-right: 4px;
  }

  .points-text {
    font-size: 14px;
    opacity: 0.8;
  }

  .points-right {
    position: absolute;
    top: 16px;
    right: 16px;
    display: flex;
    flex-direction: row;
    gap: 12px;
  }

  .points-action {
    font-size: 14px;
    opacity: 0.8;
  }

  /* 底部按钮 */
  .recharge-btn {
    align-self: flex-end;
    border-radius: 20px;
    background-color: #fff;
    color: #8048ff;
    font-size: 14px;
    border: none;
  }
  .gradient-rect {
    width: 90%; /* 屏幕宽度的90% */
    height: 30vw; /* 高度可按宽度比例调整 */
    border-radius: 2vw; /* 圆角相对屏幕宽度 */
    background: linear-gradient(90deg, #49beff 0%, #8048ff 100%);
  }

  /* 箭头 */
  .card-arrow {
    width: 16px;
    height: 16px;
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

  /* 导航栏容器 */
  .header-wrapper {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
    height: 44px; /* 可根据导航栏高度调整 */
  }

  /* 左侧图标靠左 */
  .header-left {
    display: flex;
    position: absolute;
    left: 16px;
    align-items: center;
  }

  .icon {
    width: 14px;
    height: 14px;
    margin-right: 14px;
  }

  /* 中间文字水平居中 */
  .header-center {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .header-text {
    color: white;
    font-size: 16px;
    font-weight: bold;
  }
</style>
