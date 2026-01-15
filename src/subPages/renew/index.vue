<script setup lang="ts">
import type { MembershipCode } from '@/constants/membership'
import { ref } from 'vue'
import { extractLevelEntitlements, isVip, MembershipByCode } from '@/constants/membership'

definePage({
  name: 'renew',
  layout: 'default',
})
const userStore = useUserStore()
const code: MembershipCode = (userStore.userInfo?.membership?.product?.productCode || 'vip_free') as MembershipCode
const vipInfo = MembershipByCode[code]
function handleClickLeft() {
  uni.navigateBack()
}

const router = useRouter()
const progress = ref(30) // 初始进度
// 点击
function onTap(e) {
  updateProgress(e.detail.x)
}
const selectedPakageIndex = ref(1)
const { data: packagesResponse } = useRequest(
  () => Apis.miniAppPackageController.listPackages(),
  {
    immediate: true,
  },
)
const levelEntitlements = computed(() => {
  return extractLevelEntitlements(packagesResponse.value)
})
// 滑动
function onTouch(e) {
  updateProgress(e.touches[0].pageX)
}
// 更新进度
function updateProgress(x) {
  const query = uni.createSelectorQuery()
  query
    .select('.slider-container')
    .boundingClientRect((rect) => {
      if (!rect)
        return
      let p = ((x - rect.left) / rect.width) * 100
      p = Math.max(0, Math.min(100, p)) // 限制 0-100
      progress.value = p
    })
    .exec()
}
const richText = computed(() => `
  <span style="color:#677993;font-size:11px">会员积分</span>
  <span style="color:#ffffff;font-size:11px">
    ${packagesResponse.value?.pointsBalance ?? 0}
  </span>
  <span style="color:#677993;font-size:11px">，积分最多可抵</span>
  <span style="color:#ffffff;font-size:11px">${packagesResponse.value?.pointsRedemptionRatio * 100}%</span>
  <span style="color:#677993;font-size:11px">金额。</span>
`)
const activeIndex = ref(0)

const tabs = [
  {
    normal: '/static/img-none-normal.png',
    selected: '/static/img-none-selected.png',
    indicatorGradient: '#F895B6;',
  },
  {
    normal: '/static/img-vip-normal.png',
    selected: '/static/img-vip-selected.png',
    indicatorGradient: 'linear-gradient(90deg, #8048FF 0%, #FF9AB1 100%);',
  },
  {
    normal: '/static/img-svip-normal.png',
    selected: '/static/img-svip-selected.png',
    indicatorGradient: 'linear-gradient(90deg, #49BEFF 0%, #8048FF 100%);',
  },
]

function selectTab(i: number) {
  activeIndex.value = i
}
const { send, loading, data, error } = useRequest(
  order =>
    Apis.miniAppOrderController.createOrderAndPay({
      data: order,
    }),
  {
    immediate: false,
  },
)
function submit() {
  send({
    productId: packagesResponse.value?.packages[selectedPakageIndex.value]?.productId,
    openId: 'WECHAT_MINI_PROGRAM',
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
        睿灵会员
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>
  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <view style="width: 90%; display: flex; flex-direction: column">
      <text style="color: white; font-size: 24px">
        您好,
      </text>
      <view style="display: flex; align-items: center">
        <text style="color: white; font-size: 24px; margin-right: 4px">
          {{ vipInfo?.name }}
        </text>
        <image
          v-if="isVip(code)" src="@/static/icon-vip.png" mode="aspectFit"
          style="width: 18px; height: 18px"
        />
      </view>
    </view>
    <view style="width: 90%; display: flex; align-items: center; gap: 10px">
      <view style="width: 78%; display: flex; flex-direction: column">
        <!-- <view class="slider-container" @touchstart="onTouch" @touchmove="onTouch" @tap="onTap">
          <view class="slider-track" />
          <view class="slider-fill" :style="{ width: `${progress}%` }" />
          <view class="slider-thumb" :style="{ left: `${progress}%` }" />
        </view> -->
        <rich-text :nodes="richText" />
      </view>
      <wd-button
        plain size="small"
        custom-style="color:#fff; border:1px solid #fff; border-radius: 12px; background: transparent;width:22%"
        @click="router.push({ name: 'renew-manager' })"
      >
        续费管理
      </wd-button>
    </view>
    <wd-gap />
    <view class="bottom-nav">
      <view v-for="(tab, index) in tabs" :key="index" class="tab-item" @tap="selectTab(index)">
        <!-- tab图标 -->
        <image
          :src="activeIndex === index ? tab.selected : tab.normal"
          :class="activeIndex === index ? 'img-selected' : 'img-normal'" mode="aspectFit"
        />
        <wd-gap />
      </view>
    </view>
    <view
      style="
          display: flex;
          flex-direction: row;
          width: 80%;
          height: 6rpx; /* 可根据需求调整 */
          background-color: #677993;
        "
    >
      <view
        v-for="(tab, index) in tabs" :key="index" style="
            flex: 1;
            display: flex;
            justify-content: center;
            align-items: center;
            position: relative;
          "
      >
        <view
          v-if="activeIndex === index" class="tab-indicator" :style="{
            background: tab.indicatorGradient,
            height: '2rpx',
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
          }"
        />
      </view>
    </view>
    <wd-gap />
    <wd-row v-if="activeIndex === 0" custom-style="width:90%">
      <wd-col :span="8" custom-style="display:flex; justify-content:center;">
        <wd-text text="记忆重置时间" custom-style="color:#F895B6" />
      </wd-col>
      <wd-col :span="8" custom-style="display:flex; justify-content:center;">
        <wd-text text="记忆条数" custom-style="color:#F895B6" />
      </wd-col>
      <wd-col :span="8" custom-style="display:flex; justify-content:center;">
        <wd-text text="对话条数" custom-style="color:#F895B6" />
      </wd-col>
    </wd-row>

    <wd-gap />
    <view v-if="activeIndex === 0" class="gradient-bg">
      <view style="width: 6rpx; height: 48rpx; background-color: #707070" />

      <!-- 文本1 -->
      <view style="flex: 1; display: flex; justify-content: center; align-items: center">
        <text style="color: #f895b6; font-size: 24px">
          {{ levelEntitlements?.FREE?.['capability.memory_reset_days'] ?? '-' }}天/次
        </text>
      </view>
      <view style="width: 6rpx; height: 48rpx; background-color: #707070" />

      <!-- 文本2 -->
      <view style="flex: 1; display: flex; justify-content: center; align-items: center">
        <text style="color: #f895b6; font-size: 24px">
          {{ levelEntitlements?.FREE?.['capability.max_chat_contexts'] ?? '-' }}条
        </text>
      </view>
      <view style="width: 6rpx; height: 48rpx; background-color: #707070" />

      <!-- 文本3 -->
      <view style="flex: 1; display: flex; justify-content: center; align-items: center">
        <text style="color: #f895b6; font-size: 24px">
          {{ levelEntitlements?.FREE?.['capability.daily_conversation_limit'] ?? '-' }}条
        </text>
      </view>
      <view style="width: 6rpx; height: 48rpx; background-color: #707070" />
    </view>
    <wd-gap v-if="activeIndex === 0" />
    <view v-if="activeIndex === 0" style="width: 90%; display: flex; align-items: center; gap: 10px">
      <image src="@/static/icon-info.png" style="width: 30rpx; height: 30rpx" />
      <text style="font-size: 24rpx; color: #f895b6">
        登录/注册即可领取全部免费权益
      </text>
    </view>
    <wd-row v-if="activeIndex !== 0" custom-style="width:90%">
      <wd-col :span="8" custom-style="display:flex; justify-content:center;">
        <view
          class="gradient-border"
          :class="{ active: activeIndex === 1 ? selectedPakageIndex === 1 : selectedPakageIndex === 4 }"
          @click="activeIndex === 1 ? selectedPakageIndex = 1 : selectedPakageIndex = 4"
        >
          <view
            style="width: 100%;  background-color: #2c3d68; border-radius: 12rpx;display: flex;flex-direction: column;align-items: center;justify-content: center;padding: 40rpx 0;"
          >
            <wd-text text="月付会员" custom-style="color:#fff" />
            <view>
              <wd-text text="¥" custom-style="color:#fff;font-size:36rpx" />
              <wd-text
                :text="activeIndex === 1 ? packagesResponse?.packages[1]?.price || '0.00' : packagesResponse?.packages[4]?.price || '0.00'"
                custom-style="color:#fff;font-size:60rpx"
              />
            </view>
          </view>
        </view>
      </wd-col>
      <wd-col :span="8" custom-style="display:flex; justify-content:center;">
        <view
          class="gradient-border" :class="{ active: activeIndex === 1 ? selectedPakageIndex === 2 : selectedPakageIndex === 5 }"
          @click="activeIndex === 1 ? selectedPakageIndex = 2 : selectedPakageIndex = 5"
        >
          <view
            style="width: 100%; background-color: #2c3d68; border-radius: 12rpx;display: flex;flex-direction: column;align-items: center;justify-content: center;padding: 40rpx 0;"
          >
            <wd-text text="季付会员" custom-style="color:#fff" />
            <view>
              <wd-text text="¥" custom-style="color:#fff;font-size:36rpx" />
              <wd-text
                :text="activeIndex === 1 ? packagesResponse?.packages[2]?.price || '0.00' : packagesResponse?.packages[5]?.price || '0.00'"
                custom-style="color:#fff;font-size:60rpx"
              />
            </view>
          </view>
        </view>
      </wd-col>
      <wd-col :span="8" custom-style="display:flex; justify-content:center;">
        <view
          class="gradient-border" :class="{ active: activeIndex === 1 ? selectedPakageIndex === 3 : selectedPakageIndex === 6 }"
          @click="activeIndex === 1 ? selectedPakageIndex = 3 : selectedPakageIndex = 6"
        >
          <view
            style="width: 100%;  background-color: #2c3d68; border-radius: 12rpx;display: flex;flex-direction: column;align-items: center;justify-content: center;padding: 40rpx 0;"
          >
            <wd-text text="年付会员" custom-style="color:#fff" />
            <view>
              <wd-text text="¥" custom-style="color:#fff;font-size:36rpx" />
              <wd-text
                :text="activeIndex === 1 ? packagesResponse?.packages[3]?.price || '0.00' : packagesResponse?.packages[6]?.price || '0.00'"
                custom-style="color:#fff;font-size:60rpx"
              />
            </view>
          </view>
        </view>
      </wd-col>
    </wd-row>
    <wd-gap v-if="activeIndex !== 0" />
    <text style="color: #ffffff; font-size: 42rpx">
      专属养成系统
    </text>
    <image src="@/static/vip-normal-line.png" style="width: 90%; height: 76rpx" mode="aspectFit" />
    <view class="tab-bg" />
    <view class="privilege-table">
      <view class="header-row table-row">
        <view class="header-cell table-cell">
          权益内容
        </view>
        <view class="header-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          普通会员
        </view>
        <view class="header-cell vip-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          <image src="/static/img-vip-selected.png" mode="aspectFit" style="width: 100rpx; height: 32rpx" />
        </view>
        <view class="header-cell svip-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          <image src="/static/img-svip-selected.png" mode="aspectFit" style="width: 100rpx; height: 32rpx" />
        </view>
      </view>

      <view class="data-row table-row">
        <view class="content-cell table-cell">
          记忆条数
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          {{ levelEntitlements?.FREE?.['capability.daily_conversation_limit'] ?? '-' }}条
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          {{ levelEntitlements?.VIP?.['capability.daily_conversation_limit'] ?? '-' }}条
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          {{
            levelEntitlements?.SVIP?.['capability.daily_conversation_limit'] === -1
              ? '无上限'
              : `${levelEntitlements?.SVIP?.['capability.daily_conversation_limit'] ?? '-'}条`
          }}
        </view>
      </view>

      <view class="data-row table-row">
        <view class="content-cell table-cell">
          对话条数
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          {{ levelEntitlements?.FREE?.['capability.max_chat_contexts'] ?? '-' }}条
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          {{ levelEntitlements?.VIP?.['capability.max_chat_contexts'] ?? '-' }}条
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          {{ levelEntitlements?.SVIP?.['capability.max_chat_contexts'] ?? '-' }}条
        </view>
      </view>

      <view class="data-row table-row">
        <view class="content-cell table-cell">
          记忆重置时间
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          {{ levelEntitlements?.FREE?.['capability.memory_reset_days'] ?? '-' }}天
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          {{ levelEntitlements?.VIP?.['capability.memory_reset_days'] ?? '-' }}天
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          {{ levelEntitlements?.SVIP?.['capability.memory_reset_days'] ?? '-' }}天
        </view>
      </view>
      <view class="data-row table-row">
        <view class="content-cell table-cell">
          角色更改
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          {{ levelEntitlements?.FREE?.['feature.can_set_pts_role'] === '1'
            ? '可更改'
            : '-' }}
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          {{ levelEntitlements?.VIP?.['feature.can_set_pts_role'] === '1'
            ? '可更改'
            : '-' }}
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          {{ levelEntitlements?.SVIP?.['feature.can_set_pts_role'] === '1'
            ? '可更改'
            : '-' }}
        </view>
      </view>
      <view class="data-row table-row">
        <view class="content-cell table-cell">
          角色音色调节
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          固定角色
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          TTS四选一
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          四种调节模式
          <view class="small-text">
            (轻柔, 甜美, 自然, 治愈)
          </view>
        </view>
      </view>

      <view class="data-row table-row">
        <view class="content-cell table-cell">
          角色姓名更改
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 0 }">
          {{ levelEntitlements?.FREE?.['feature.can_modify_pts_role_name'] === '1'
            ? '可更改'
            : '-' }}
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 1 }">
          {{ levelEntitlements?.VIP?.['feature.can_modify_pts_role_name'] === '1'
            ? '可更改'
            : '-' }}
        </view>
        <view class="data-cell table-cell" :class="{ 'highlight-column': activeIndex === 2 }">
          {{ levelEntitlements?.SVIP?.['feature.can_modify_pts_role_name'] === '1'
            ? '可更改'
            : '-' }}
        </view>
      </view>
    </view>
    <view
      v-if="activeIndex !== 0" style="
            background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
            padding: 12rpx 24rpx;
            border-radius: 12rpx;
            border: solid 4rpx white;
            text-align: center;
            width: 40%;
            color: white;
            margin-bottom: 60rpx; /* 底部留白，防止到底部很难点 */
          " @click="submit"
    >
      立即购买
    </view>
  </view>
  <wd-gap safe-area-bottom height="0" />
</template>

<style scoped>
.tab-bg {
  background-image: linear-gradient(90deg, #49beff 0%, #8048ff 100%);
  width: 90%;
  padding: 2px;
  border-radius: 12px;
  border: #ffffff solid 2px;
}

.gradient-border {
  width: 90%;
  padding: 2rpx;
  border-radius: 12rpx;
  background-color: #ffffff;
  display: flex;
  justify-content: center;
  align-items: center;
}

.gradient-border.active {
  background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
}

/* 外部容器样式 */
.privilege-table {
  width: 90%;
  margin: 20rpx auto;
  border-radius: 10rpx;
  overflow: hidden;
  /* 隐藏超出圆角的边框 */
  /* 背景色可以根据图片调整，例如一个深色背景 */
  background-color: #2c273b;
  color: #f0f0f0;
}

/* 每一行基础样式 (Flex 布局) */
.table-row {
  display: flex;
  border-bottom: 1rpx solid rgba(255, 255, 255, 0.1);
  /* 行分隔线 */
}

/* 最后一个行没有底边框 */
.last-row {
  border-bottom: none;
}

/* 单元格基础样式 */
.table-cell {
  flex: 1;
  /* 默认平均分配宽度 */
  padding: 16rpx 6rpx;
  text-align: center;
  display: flex;
  flex-direction: column;
  /* 允许内部元素垂直排列 */
  justify-content: center;
  align-items: center;
  font-size: 22rpx;
  border-right: 1rpx solid rgba(255, 255, 255, 0.1);
  /* 列分隔线 */
  min-height: 70rpx;
  /* 最小高度，保证内容撑开 */
  box-sizing: border-box;
}

/* 最后一列没有右边框 */
.table-row view:last-child {
  border-right: none;
}

/* --- 表头样式 --- */
.header-row {
  font-weight: bold;
  background-color: #3f3950;
  /* 表头背景色 */
}

.header-cell {
  color: #fff;
  font-size: 24rpx;
  padding: 16rpx 6rpx;
}

/* 针对 VIP 和 SVIP 标题颜色/背景的特殊处理 */
.vip-cell {
  color: #f7b500;
  /* VIP 亮色 */
}

.svip-cell {
  color: #4dc2ff;
  /* SVIP 亮色 */
}

.vip-icon {
  margin-right: 4rpx;
  font-size: 18rpx;
}

/* --- 数据内容样式 --- */
.content-cell {
  /* 第一列（权益内容）可以给一个固定宽度或更大的 flex 比例 */
  flex: 1;
  text-align: center;
  font-weight: bold;
  background-color: rgba(0, 0, 0, 0.1);
  /* 第一列背景色稍深 */
  padding: 16rpx 6rpx;
  font-size: 22rpx;
}

.data-cell {
  font-size: 22rpx;
  text-align: center;
  padding: 16rpx 6rpx;
  /* 普通数据单元格的背景色 */
  background-color: rgba(255, 255, 255, 0.05);
}

.small-text {
  font-size: 18rpx;
  opacity: 0.8;
  margin-top: 4rpx;
}

/* --- 高亮列样式 --- */
.highlight-column {
  background-color: rgba(255, 255, 255, 0.15) !important;
  border-left: 2rpx solid rgba(255, 255, 255, 0.3);
  border-right: 2rpx solid rgba(255, 255, 255, 0.3);
}

/* --- 斜线单元格实现 (背景故事设定 - 普通会员) --- */
.no-privilege-cell {
  position: relative;
  overflow: hidden;
}

.diagonal-line {
  position: absolute;
  width: 200%;
  /* 确保线能覆盖整个单元格 */
  height: 1rpx;
  /* 线的粗细 */
  background-color: rgba(255, 255, 255, 0.5);
  /* 斜线的颜色 */
  top: 50%;
  left: -50%;
  transform: rotate(135deg);
  /* 旋转角度实现斜线 */
  transform-origin: 0 0;
  /* 旋转中心点 */
}

.gradient-bg {
  display: flex;
  align-items: center;
  width: 90%;
  background-image: linear-gradient(0deg,
      #8048ff00 0%,
      #8048ff 50%,
      #ae66e3b5 65%,
      #da82c863 80%,
      #f593b724 93%,
      #ff9ab100 100%);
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
  align-items: center;
  /* ⬅︎ 水平居中关键 */
}

.bg-img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}

.slider-container {
  position: relative;
  width: 100%;
  height: 14px;
  margin-top: 10px;
  margin-bottom: 4px;
}

.slider-fill {
  position: absolute;
  left: 0;
  top: 50%;
  height: 8px;
  margin-left: 1px;
  margin-right: 1px;
  background-image: linear-gradient(90deg, #49beff 0%, #8048ff 100%);
  border-radius: 4px;
  transform: translateY(-50%);
}

.slider-track {
  position: absolute;
  top: 50%;
  width: 100%;
  height: 10px;
  background-color: transparent;
  border: 1px solid #ffffff;
  border-radius: 5px;
  transform: translateY(-50%);
}

.slider-thumb {
  position: absolute;
  top: 50%;
  width: 20px;
  height: 20px;
  background:
    linear-gradient(90deg, #8048ff, #ff9ab1) border-box,
    transparent padding-box;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}

.bottom-nav {
  display: flex;
  width: 80%;
  height: 70rpx;
  /* 高度略高 */
  justify-content: space-around;
  /* 平分屏幕 */
  align-items: flex-end;
  /* 指示器靠底 */
}

.tab-item {
  flex: 1;
  /* 平分导航栏 */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  /* 图标 + 指示器靠底 */
  position: relative;
}

.img-normal {
  width: 113rpx;
  height: 36rpx;
}

.img-selected {
  width: 158rpx;
  height: 52rpx;
}

.tab-indicator {
  width: 100%;
  /* 指示器宽度 */
  height: 4rpx;
  /* 指示器高度 */
  border: 1px solid #fff;
  /* 白色边框 */
  border-radius: 2rpx;
}
</style>
