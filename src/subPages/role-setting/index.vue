<script setup lang="ts">
import { ref } from 'vue'
import { createGlobalLoadingMiddleware } from '@/api/core/middleware'

definePage({
  name: 'role-setting',
  layout: 'default',
})
function handleClickLeft() {
  uni.navigateBack()
}
const { data, loading, error } = useRequest(
  Apis.miniAppRoleController.listRoles({}),
  {
    immediate: true,
    middleware: createGlobalLoadingMiddleware({ loadingText: '加载中...' }),
  },
)
const baseSpeed = ref(1.0)
const basePause = ref(1.0)
const baseAge = ref(20)
const baseEmotion = ref(1.0)
const showActionSheet = ref(false)
const actionType = ref('speed')
const actions = ref([
  {
    name: '0.6',
    value: 0.6,
  },
  {
    name: '0.8',
    value: 0.8,
  },
  {
    name: '1.0',
    value: 1.0,
  },
  {
    name: '1.2',
    value: 1.2,
  },
  {
    name: '1.4',
    value: 1.4,
  },
])
const ages = [
  {
    name: '16',
    value: 16,
  },
  {
    name: '18',
    value: 18,
  },
  {
    name: '20',
    value: 20,
  },
  {
    name: '22',
    value: 22,
  },
  {
    name: '24',
    value: 24,
  },
]
function select({ item, index }: { item: { name: string, value: number }, index: number }) {
  switch (actionType.value) {
    case 'speed':
      baseSpeed.value = item.value
      break
    case 'pause':
      basePause.value = item.value
      break
    case 'age':
      baseAge.value = item.value
      break
    case 'emotion':
      baseEmotion.value = item.value
      break
  }
}

function setActionType(type: string) {
  actionType.value = type
  showActionSheet.value = true
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        角色配置
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>
  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <wd-gap />
    <image
      src="@/static/header-connected.png"
      style="width: 240rpx; height: 240rpx"
    />
    <wd-gap />
    <view style="display: flex; align-items: flex-end">
      <wd-text text="星雅" custom-style="color:#fff; font-size:28px;" />
      <image
        src="@/static/icon-edit.png"
        mode="aspectFit"
        style="width: 12px; height: 12px; margin-left: 2px; margin-bottom: 4px"
      />
    </view>
    <text style="color: #657db3; font-size: 24rpx" />
    <wd-gap />
    <image src="@/static/about-line.png" mode="widthFix" style="width: 80%" />
    <wd-gap />
    <view style="width: 90%; display: flex; align-items: center">
      <image
        src="@/static/icon-role.png"
        mode="aspectFit"
        style="width: 24rpx; height: 29rpx; margin-right: 4rpx"
      />
      <text style="color: #ffffff; font-size: 36rpx">
        我的角色
      </text>
    </view>
    <wd-gap />
    <view
      style="
          width: 80%;
          background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
          border: 1rpx solid #ffffff;
          display: flex;
          border-radius: 12rpx;
          padding: 16rpx;
          justify-content: flex-start;
          gap: 12px;
        "
    >
      <image
        src="@/static/avatar-default.png"
        mode="aspectFit"
        style="width: 60px; height: 60px"
      />
      <image
        src="@/static/avatar-unconnected.png"
        mode="aspectFit"
        style="width: 60px; height: 60px"
      />
      <image
        src="@/static/avatar-add.png"
        mode="aspectFit"
        style="width: 60px; height: 60px"
      />
    </view>
    <wd-gap />
    <view style="width: 90%; display: flex; align-items: center">
      <image
        src="@/static/icon-heart.png"
        mode="aspectFit"
        style="width: 24rpx; height: 29rpx; margin-right: 4rpx"
      />
      <text style="color: #ffffff; font-size: 36rpx">
        偏好设置
      </text>
    </view>
    <wd-gap />
    <view style="width: 100%; display: flex; flex-direction: column; align-items: center">
      <!-- 第一行 -->
      <view
        style="
            width: 90%;
            display: flex;
            flex-direction: row;
            justify-content: space-between;
            margin-bottom: 20rpx;
          "
      >
        <!-- 左侧 -->
        <view
          style="
              flex: 1;
              display: flex;
              flex-direction: column;
              justify-content: center;
              margin-right: 10rpx;
            "
        >
          <text style="color: #ffffff; font-size: 30rpx">
            语速
          </text>
          <view
            style="
                flex: 1;
                width: 324rpx;
                height: 128rpx;
                margin-top: 12rpx;
                background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
                border: 1rpx solid #ffffff;
                border-radius: 12rpx;
                padding: 32rpx;
                display: flex;
                justify-content: space-around;
                align-items: center;
                box-sizing: border-box;
              "
            @click="setActionType('speed')"
          >
            <text style="color: white; font-size: 12rpx">
              {{ (baseSpeed - 0.4).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ (baseSpeed - 0.2).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 40rpx">
              {{ baseSpeed.toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ (baseSpeed + 0.2).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 12rpx">
              {{ (baseSpeed + 0.4).toFixed(1) }}
            </text>
          </view>
        </view>

        <!-- 右侧 -->
        <view
          style="
              flex: 1;
              display: flex;
              flex-direction: column;
              justify-content: center;
              margin-left: 10rpx;
            "
        >
          <text style="color: #ffffff; font-size: 30rpx">
            停顿时长
          </text>
          <view
            style="
                flex: 1;
                width: 324rpx;
                height: 128rpx;
                margin-top: 12rpx;
                background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
                border: 1rpx solid #ffffff;
                border-radius: 12rpx;
                padding: 32rpx;
                display: flex;
                justify-content: space-around;
                align-items: center;
                box-sizing: border-box;
              "
            @click="setActionType('pause')"
          >
            <text style="color: white; font-size: 12rpx">
              {{ (basePause - 0.4).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ (basePause - 0.2).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 40rpx">
              {{ basePause.toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ (basePause + 0.2).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 12rpx">
              {{ (basePause + 0.4).toFixed(1) }}
            </text>
          </view>
        </view>
      </view>

      <!-- 第二行 -->
      <view
        style="width: 90%; display: flex; flex-direction: row; justify-content: space-between"
      >
        <!-- 左侧 -->
        <view
          style="
              flex: 1;
              display: flex;
              flex-direction: column;
              justify-content: center;
              margin-right: 10rpx;
            "
        >
          <text style="color: #ffffff; font-size: 30rpx">
            年龄
          </text>
          <view
            style="
                flex: 1;
                width: 324rpx;
                height: 128rpx;
                margin-top: 12rpx;
                background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
                border: 1rpx solid #ffffff;
                border-radius: 12rpx;
                padding: 32rpx;
                display: flex;
                justify-content: space-around;
                align-items: center;
                box-sizing: border-box;
              "
            @click="setActionType('age')"
          >
            <text style="color: white; font-size: 12rpx">
              {{ baseAge - 4 }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ baseAge - 2 }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 40rpx">
              {{ baseAge }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ baseAge + 2 }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 12rpx">
              {{ baseAge + 4 }}
            </text>
          </view>
        </view>

        <!-- 右侧 -->
        <view
          style="
              flex: 1;
              display: flex;
              flex-direction: column;
              justify-content: center;
              margin-left: 10rpx;
            "
        >
          <text style="color: #ffffff; font-size: 30rpx">
            情感
          </text>
          <view
            style="
                flex: 1;
                width: 324rpx;
                height: 128rpx;
                margin-top: 12rpx;
                background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
                border: 1rpx solid #ffffff;
                border-radius: 12rpx;
                padding: 32rpx;
                display: flex;
                justify-content: space-around;
                align-items: center;
                box-sizing: border-box;
              "
            @click="setActionType('emotion')"
          >
            <text style="color: white; font-size: 12rpx">
              {{ (baseEmotion - 0.4).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ (baseEmotion - 0.2).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 40rpx">
              {{ baseEmotion }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 24rpx">
              {{ (baseEmotion + 0.2).toFixed(1) }}
            </text>
            <wd-divider vertical />
            <text style="color: white; font-size: 12rpx">
              {{ (baseEmotion + 0.4).toFixed(1) }}
            </text>
          </view>
        </view>
      </view>
    </view>
    <wd-gap />
    <view style="width: 90%; display: flex; align-items: center; justify-content: space-between">
      <view style="display: flex; align-items: center; justify-content: space-between">
        <image
          src="@/static/icon-mic.png"
          mode="aspectFit"
          style="width: 24rpx; height: 29rpx; margin-right: 4rpx"
        />
        <text style="color: #ffffff; font-size: 36rpx">
          音色更改
        </text>
      </view>
      <image
        src="@/static/icon-gradient-arrow-down.png"
        mode="aspectFit"
        style="width: 22rpx; height: 12rpx"
      />
    </view>
    <wd-gap />
    <wd-action-sheet v-model="showActionSheet" :actions="actionType === 'age' ? ages : actions" @close="showActionSheet = false" @select="select" />
  </view>
</template>

<style scoped>
  .scroll-container {
    position: relative;
    background-color: #1c2742;
    padding: 20rpx 0;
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
</style>
