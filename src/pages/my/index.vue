<script setup lang="ts">
import type { MembershipCode } from "@/constants/membership";
import { computed, ref } from "vue";
import { isVip, MembershipByCode } from "@/constants/membership";

const userStore = useUserStore();
const code: MembershipCode = (userStore.userInfo?.membership?.product
  ?.productCode || "vip_free") as MembershipCode;
const vipInfo = MembershipByCode[code];
definePage({
  name: "my",
  layout: "tabbar",
  style: {
    navigationBarTitleText: "我的",
  },
});
const router = useRouter();

// 根据性别显示头像（0=男性，1=女性）
const avatarUrl = computed(() => {
  const gender = userStore.userInfo?.gender;
  if (gender === "1") {
    return "https://bot-images.oss-cn-beijing.aliyuncs.com/avatar_female.png";
  }
  // 默认使用男性头像（gender === 0 或未设置）
  return "https://bot-images.oss-cn-beijing.aliyuncs.com/avatar_male.png";
});
function toPersonal() {
  router.push({ name: "personal" });
}
function toVip() {
  router.push({ name: "vip" });
}
function toAbout() {
  router.push({ name: "about" });
}
function toMsg() {
  router.push({ name: "notice" });
}
function toSetting() {
  router.push({ name: "setting" });
}
function toFeedback() {
  router.push({ name: "feedback" });
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;"
    :bordered="false"
    placeholder
    safe-area-inset-top
    fixed
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        我的
      </text>
    </template>
    <!-- <template #left>
      <view class="header-left">
        <image src="@/static/icon-notification.png" mode="aspectFit" class="icon" @click.stop="navigateTo('message')" />
        <image src="@/static/icon-setting.png" mode="aspectFit" class="icon" @click.stop="navigateTo('setting')" />
      </view>
    </template> -->
  </wd-navbar>
  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <view class="avatar-container">
      <image
        :src="avatarUrl"
        mode="aspectFit"
        class="avatar-img"
        @click="toPersonal"
      />
    </view>
    <wd-gap />
    <text class="header-text">
      {{
        userStore.touristMode
          ? "游客"
          : userStore?.userInfo?.nickname ||
            `用户${userStore?.userInfo?.userId}`
      }}
    </text>
    <wd-gap />
    <view
      v-if="!userStore.touristMode"
      style="display: flex; align-items: center"
      @click="toVip"
    >
      <image
        v-if="isVip(code)"
        src="@/static/icon-vip.png"
        mode="aspectFit"
        style="width: 12px; height: 12px"
      />
      <wd-text :text="vipInfo?.name" size="small" custom-style="color:#fff;" />
    </view>
    <wd-gap />
    <wd-divider />
    <wd-card custom-style="background-color: #31436f;width:80%">
      <view class="cell-group">
              
        <view class="cell-item" @click="toMsg" v-if="!userStore.touristMode">
          <view class="cell-left">
            <image
              class="cell-icon"
              src="@/static/icon-notification.png"
            />
            <wd-text text="系统消息" custom-style="color:white" />
          </view>
          <image class="cell-arrow" src="@/static/icon-arrow-right.png" />
        </view>
        <view class="cell-item" @click="toFeedback" v-if="false">
          <view class="cell-left">
            <image class="cell-icon" src="@/static/icon-chat.png" />
            <wd-text text="咨询反馈" custom-style="color:white" />
          </view>
          <image class="cell-arrow" src="@/static/icon-arrow-right.png" />
        </view>
        <view class="cell-item" @click="toAbout">
          <view class="cell-left">
            <image class="cell-icon" src="@/static/icon-about.png" />
            <wd-text text="关于睿灵REALING" custom-style="color:white" />
          </view>
          <image class="cell-arrow" src="@/static/icon-arrow-right.png" />
        </view>
        <view class="cell-item" @click="toSetting">
          <view class="cell-left">
            <image class="cell-icon" src="@/static/icon-setting.png" />
            <wd-text text="系统设置" custom-style="color:white" />
          </view>
          <image class="cell-arrow" src="@/static/icon-arrow-right.png" />
        </view>
        <view
          class="cell-item"
          @click="toPersonal"
          v-if="!userStore.touristMode"
        >
          <view class="cell-left">
            <image class="cell-icon" src="@/static/icon-setting.png" />
            <wd-text text="个人信息" custom-style="color:white" />
          </view>
          <image class="cell-arrow" src="@/static/icon-arrow-right.png" />
        </view>
        <view
          class="cell-item"
          @click="router.push({ name: 'login', params: { toLogin: 'true' } })"
          v-if="userStore.touristMode"
        >
          <view class="cell-left">
            <image class="cell-icon" src="@/static/avatar-connected.png" />
            <wd-text text="立即登录" custom-style="color:white" />
          </view>
          <image class="cell-arrow" src="@/static/icon-arrow-right.png" />
        </view>
      </view>
    </wd-card>
  </view>
</template>

<style scoped>
.avatar-container {
  width: 100px;
  height: 100px;
  background-image: url("@/static/avatar-default.png");
  background-size: cover;
  background-position: center;
  border-radius: 50%;
  overflow: hidden;
}

.avatar-img {
  width: 100%;
  height: 100%;
}

.full-card {
  flex: 1 !important; /* 自动占满剩余空间 */
  width: 100%;
  box-sizing: border-box;
}

.cell-group {
  width: 100%;
  padding: 10px 0;
  background: transparent;
}

.white-arrow {
  fill: #ffffff !important;
  color: #ffffff !important;
}

.cell-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;

  padding: 16px 20px;
  background-color: transparent; /* 🔥 透明背景 */

  border-bottom: 1px solid rgba(255, 255, 255, 0.2); /* 可选分割线 */
}

.cell-left {
  display: flex;
  flex-direction: row;
  align-items: center;
}

.cell-icon {
  width: 14px;
  height: 14px;
  margin-right: 12px;
}

.cell-title {
  font-size: 16px;
  color: #fff; /* 按需求修改 */
}

.cell-arrow {
  width: 9px;
  height: 18px;
  opacity: 0.8;
}

.content-fun {
  width: 750px;
  height: 748px;
  background: linear-gradient(
    161deg,
    #ff7bac 0%,
    #ff7bac 0%,
    rgba(255, 123, 172, 0.76) 12%,
    rgba(255, 123, 172, 0.56) 25%,
    rgba(255, 123, 172, 0.39) 37%,
    rgba(255, 123, 172, 0.25) 50%,
    rgba(255, 123, 172, 0.14) 62%,
    rgba(255, 123, 172, 0.06) 75%,
    rgba(255, 123, 172, 0.02) 87%,
    rgba(255, 123, 172, 0) 100%
  );
  border-radius: 0px 0px 0px 0px;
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
