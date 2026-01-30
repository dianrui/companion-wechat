<script setup lang="ts">
import type { BannersResponse } from '@/api/globals'
import { createGlobalLoadingMiddleware } from '@/api/core/middleware'
import { parseLastOnlineAtToMs } from '@/utils'

const userStore = useUserStore()
const volumeMessage = useMessage('wd-message-box-slot')

const router = useRouter()
const globalMessage = useGlobalMessage()
const globalToast = useGlobalToast()
definePage({
  name: 'home',
  layout: 'tabbar',
  style: {
    navigationBarTitleText: '首页',
  },
})
// 响应式状态
const { send: getBanners, data: bannersResponse } = useRequest(
  () => Apis.miniAppNoticeController.getBanners({}),
  {
    immediate: false,
    onSuccess(res: BannersResponse) {
      console.log('banners', res)
    },
  },
)
const {
  send,
  data: myDevicesResponse,
  loading,
  onSuccess,
} = useRequest(() => Apis.miniAppDeviceController.getMyDevices({}), {
  immediate: false,
  middleware: createGlobalLoadingMiddleware({
    delay: 500,
    loadingText: '正在获取设备...',
  }),
})
onShow(() => {
  console.log('onShow', '首页')
  getBanners()

  // Only fetch devices when authenticated; some states may have token but it's expired/invalid.
  if (userStore.isAuthenticated) {
    send()
  }
})

const refreshing = ref(false)

async function refreshDevices() {
  if (!userStore.isAuthenticated) {
    globalToast.error('请先登录')
    return
  }

  if (refreshing.value) {
    return
  }

  refreshing.value = true
  try {
    await send()
    globalToast.success('刷新成功')
  }
  catch (error: any) {
    console.error('刷新设备失败:', error)
    globalToast.error('刷新失败')
  }
  finally {
    refreshing.value = false
  }
}

function isOnline(lastOnlineAt?: string | number): boolean {
  const lastMs = parseLastOnlineAtToMs(lastOnlineAt ?? null)
  if (lastMs == null)
    return false
  return Date.now() - lastMs <= 2 * 60 * 1000
}

const selectedDeviceIndex = ref(0)

// Not authenticated: show a demo device so users can browse the UI without logging in.
const uiDevices = computed<any[]>(() => {
  const devices = myDevicesResponse.value?.devices || []
  if (userStore.isAuthenticated)
    return devices

  return [
    {
      deviceSn: 'DEMO-0001',
      ptsRoleNameAlias: null,
      ptsRoleName: '星雅',
      modelName: '演示设备',
      updatedAt: 0,
      deviceInfo: {
        volume: { percent: 35 },
        battery: { percent: 80 },
        bluetooth: { name: 'DemoBot' },
      },
      isDemo: true,
    },
  ]
})
const selectedDevice = computed(() => {
  return uiDevices.value[selectedDeviceIndex.value] || null
})

// 设备显示名称：蓝牙名称(角色名称)
const deviceDisplayName = computed(() => {
  const device = selectedDevice.value
  if (!device) return '未知设备'

  const bluetoothName = device.deviceInfo?.bluetooth?.name || device.deviceSn || '未命名设备'
  const roleName = device.ptsRoleNameAlias || device.ptsRoleName || '默认'

  return `${bluetoothName}(${roleName})`
})

const sliderVolume = ref(35)
// watch(
//   () => selectedDevice.value?.deviceInfo?.volume?.percent,
//   (val) => {
//     sliderVolume.value = val ?? 0
//   },
//   { immediate: true },
// )
const unbinding = ref(false)

onSuccess((res) => {
  const devices = res.data.devices || []
  userStore.setMyDevices(devices)

  if (devices.length === 0) {
    selectedDeviceIndex.value = 0
    userStore.currentDevice = null
    return
  }

  if (selectedDeviceIndex.value >= devices.length) {
    selectedDeviceIndex.value = devices.length - 1
  }

  const current = devices[selectedDeviceIndex.value]
  if (current) {
    userStore.setCurrentDevice(current)
  }
})

watch(
  () => uiDevices.value.length,
  (len) => {
    if (len === 0) {
      selectedDeviceIndex.value = 0
      return
    }
    if (selectedDeviceIndex.value >= len) {
      selectedDeviceIndex.value = len - 1
    }
  },
)

const checked = computed(() => {
  const device = selectedDevice.value
  return isOnline(device?.updatedAt)
})

function navigateTo(name: string) {
  router.push({
    name,
  })
}
function toDeviceTab() {
  userStore.currentDevice = selectedDevice.value
  router.pushTab({ name: 'device' })
}

async function handleUnbindSelectedDevice() {
  if (!userStore.isAuthenticated) {
    return
  }

  const device = selectedDevice.value
  if (!device?.deviceSn) {
    globalToast.error('暂无可解绑设备')
    return
  }

  const confirmed = await new Promise<boolean>((resolve) => {
    globalMessage.confirm({
      title: '解绑设备',
      msg: '确定要解绑当前设备吗？',
      confirmButtonText: '解绑',
      cancelButtonText: '取消',
      success: res => resolve(res.action === 'confirm'),
      fail: () => resolve(false),
    })
  })

  if (!confirmed) {
    return
  }

  if (unbinding.value) {
    return
  }

  unbinding.value = true
  try {
    await Apis.miniAppDeviceController.unbindDevice({
      data: { deviceSn: device.deviceSn },
    })
    globalToast.success('解绑成功')
    // 解绑成功后刷新“我的绑定设备”
    try {
      await send()
    }
    catch {
      globalToast.error('设备列表刷新失败，请下拉刷新或重新进入页面')
    }
  }
  catch (error: any) {
    globalToast.error(error?.message || '解绑失败')
  }
  finally {
    unbinding.value = false
  }
}

const banners = computed(() =>
  bannersResponse.value?.banners ? [...bannersResponse.value.banners] : [],
)
const swiperKey = ref(0)

watch(
  () => bannersResponse.value?.banners,
  (val) => {
    if (val?.length)
      swiperKey.value++
  },
  { deep: true },
)
const updatingVolume = ref(false)

function setVolume() {
  console.log('[setVolume] 开始调用')
  console.log('[setVolume] isAuthenticated:', userStore.isAuthenticated)
  console.log('[setVolume] selectedDevice:', selectedDevice.value)

  if (!userStore.isAuthenticated) {
    globalToast.error('请先登录')
    return
  }

  const device = selectedDevice.value
  console.log('[setVolume] device:', device)
  console.log('[setVolume] device?.deviceId:', device?.deviceId)

  if (!device) {
    globalToast.error('暂无设备')
    return
  }

  if (!device.deviceId) {
    globalToast.error('设备信息不完整，请刷新页面')
    return
  }

  // 初始化滑块值为当前设备音量
  sliderVolume.value = device?.deviceInfo?.volume?.percent ?? 35

  volumeMessage
    .confirm({
      title: '音量调节',
    })
    .then(async () => {
      console.log('[setVolume] 用户点击确认')
      console.log('[setVolume] device at confirm:', device)
      console.log('[setVolume] device.deviceId at confirm:', device.deviceId)

      // 用户确认，调用 API 更新音量
      if (updatingVolume.value) {
        return
      }

      updatingVolume.value = true
      try {
        await Apis.miniAppDeviceController.setDeviceVolume({
          pathParams: {
            deviceId: device.deviceId,
          },
          data: { volume: sliderVolume.value },
        })

        // 立即更新本地设备对象的音量显示（乐观更新）
        // 需要更新 myDevicesResponse 中的数据以触发响应式更新
        if (myDevicesResponse.value?.devices) {
          const deviceIndex = myDevicesResponse.value.devices.findIndex(
            d => d.deviceId === device.deviceId
          )
          if (deviceIndex !== -1) {
            const targetDevice = myDevicesResponse.value.devices[deviceIndex]
            if (targetDevice.deviceInfo && targetDevice.deviceInfo.volume) {
              targetDevice.deviceInfo.volume.percent = sliderVolume.value
            }
          }
        }

        globalToast.success('音量调节成功')
      }
      catch (error: any) {
        console.error('[setVolume] API 调用失败:', error)
        globalToast.error(error?.message || '音量调节失败')
      }
      finally {
        updatingVolume.value = false
      }
    })
    .catch((error) => {
      console.log('[setVolume] 用户取消音量调节', error)
    })
}
function handleVolumeSliderChanging(e: any) {
  sliderVolume.value = clampVolume(e?.detail?.value ?? 0)
}
function clampVolume(volume: number) {
  if (!Number.isFinite(volume))
    return 0
  return Math.min(100, Math.max(0, Math.round(volume)))
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top fixed
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        首页
      </text>
    </template>
    <template #left>
      <view class="header-left">
        <image src="@/static/icon-notification.png" mode="aspectFit" class="icon" @click.stop="navigateTo('notice')" />
      </view>
    </template>
  </wd-navbar>
  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <!-- 原生 swiper -->
    <view class="grad-card">
      <swiper :key="swiperKey" class="my-swiper" indicator-dots autoplay :interval="3000" :duration="500">
        <swiper-item v-for="item in banners" :key="Date.now()">
          <image :src="item.banner?.[0]" mode="aspectFill" class="swiper-image" />
        </swiper-item>
      </swiper>
    </view>

    <wd-gap />
    <wd-gap />
    <view style="width: 90%; display: flex; justify-content: flex-start; align-items: center; gap: 12px">
      <image
        v-for="(item, index) in uiDevices" :key="index" :src="index === selectedDeviceIndex
          ? '/static/avatar-connected.png'
          : '/static/avatar-unconnected.png'
        " mode="aspectFit" style="width: 60px; height: 60px" @click="selectedDeviceIndex = index"
      />
      <image
        src="@/static/avatar-add.png" mode="aspectFit" style="width: 60px; height: 60px"
        @click="navigateTo('bluetooth')"
      />
      <view style="flex: 1;" />
      <view
        v-if="userStore.isAuthenticated"
        class="refresh-button"
        :class="{ 'rotating': refreshing }"
        @click="refreshDevices"
      >
        <view class="refresh-icon">
          <view class="arrow arrow-1" />
          <view class="arrow arrow-2" />
        </view>
      </view>
    </view>
    <wd-gap />
    <wd-gap />
    <wd-card
      v-if="
        true
      " custom-style="background-color:#31436F;padding:12px;width:85%;"
    >
      <wd-gap />
      <wd-row custom-style="width:100%;">
        <wd-col :span="6">
          <image src="@/static/doll-name.png" mode="aspectFit" style="width: 50px; height: 50px" />
        </wd-col>
        <wd-col :span="18">
          <view
            style="
              display: flex;
              justify-content: center;
              flex-direction: column;
              gap: 12rpx;
            "
          >
            <view
              style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12rpx;
              "
            >
              <wd-text
                :text="deviceDisplayName"
                size="large"
                custom-style="color:white"
              />
              <wd-button
                v-if="userStore.isAuthenticated" size="small"
                custom-style="padding: 0 18rpx; height: 48rpx; line-height: 48rpx;" type="danger" plain
                :loading="unbinding" :disabled="unbinding || !selectedDevice?.deviceSn"
                @click.stop="handleUnbindSelectedDevice"
              >
                解绑
              </wd-button>
            </view>
            <wd-text :text="selectedDevice?.modelName" custom-style="color:white" />
          </view>
        </wd-col>
      </wd-row>
      <wd-gap />
      <wd-gap />
      <wd-row>
        <wd-col :span="6">
          <image src="@/static/doll-connect.png" mode="aspectFit" style="width: 50px; height: 50px" />
        </wd-col>
        <wd-col :span="6">
          <view
            style="
              display: flex;
              justify-content: flex-start;
              flex-direction: column;
              gap: 12rpx;
            "
          >
            <wd-text text="在线状态" size="small" custom-style="color:white" />
            <wd-switch v-model="checked" size="large" />
          </view>
        </wd-col>
        <wd-col :span="6">
          <image
            src="@/static/doll-volume.png" mode="aspectFit" style="width: 50px; height: 50px"
            @click="setVolume()"
          />
        </wd-col>
        <wd-col :span="6">
          <view
            style="
              display: flex;
              justify-content: flex-start;
              flex-direction: column;
            "
          >
            <wd-text text="当前音量" size="small" custom-style="color:white" />
            <view style="display: flex; align-items: center; gap: 12rpx;">
              <text style="color: white; font-size: 26px">
                {{ selectedDevice?.deviceInfo?.volume?.percent || 0 }}%
              </text>
              <image
                v-if="userStore.isAuthenticated && selectedDevice?.deviceId"
                src="@/static/icon-edit.png"
                mode="aspectFit"
                style="width: 48rpx; height: 48rpx; opacity: 0.9; cursor: pointer;"
                @click.stop="setVolume()"
              />
            </view>
          </view>
        </wd-col>
      </wd-row>
      <wd-gap />
      <wd-gap />
      <wd-row>
        <wd-col :span="6">
          <image src="@/static/doll-voice.png" mode="aspectFit" style="width: 50px; height: 50px" />
        </wd-col>
        <wd-col :span="6">
          <view
            style="
              display: flex;
              justify-content: flex-start;
              flex-direction: column;
            "
          >
            <wd-text text="音色" custom-style="color:white" />
            <wd-text :text="selectedDevice?.ptsRoleName || '默认'" custom-style="color:white;font-size:26px" />
          </view>
        </wd-col>
        <wd-col :span="6">
          <image src="@/static/doll-battery.png" mode="aspectFit" style="width: 50px; height: 50px" />
        </wd-col>
        <wd-col :span="6">
          <view
            style="
              display: flex;
              justify-content: flex-start;
              flex-direction: column;
            "
          >
            <wd-text text="剩余电量" size="small" custom-style="color:white" />
            <text style="color: white; font-size: 26px">
              {{ selectedDevice?.deviceInfo?.battery?.percent || 0 }}%
            </text>
          </view>
        </wd-col>
      </wd-row>
      <wd-gap />
    </wd-card>
    <wd-card v-else custom-style="background-color:#31436F;padding:12px;width:90%;padding:120rpx 0">
      <view
        style="
          display: flex;
          align-items: center;
          width: 100%;
          justify-content: center;
          height: 100%;
        "
      >
        <wd-text text="暂无设备,请点击添加设备" size="large" type="warning" @click="navigateTo('bluetooth')" />
      </view>
    </wd-card>
    <wd-message-box selector="wd-message-box-slot">
      <view
        style="
        margin-bottom: 16rpx;
        display: flex;
        align-items: center;
        justify-content: space-between;
      "
      >
        <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.85)">
          当前音量
        </text>
        <text
          style="font-size: 32rpx; font-weight: 600; color: rgba(0, 0, 0, 0.9)"
        >
          {{ sliderVolume }}%
        </text>
      </view>
      <slider
        :value="sliderVolume"
        :min="0"
        :max="100"
        :step="1"
        active-color="#4a7dff"
        background-color="rgba(0,0,0,0.12)"
        block-color="#4a7dff"
        @changing="handleVolumeSliderChanging"
        @change="handleVolumeSliderChanging"
      />
    </wd-message-box>
  </view>
</template>

<style scoped>
.my-swiper {
  width: 100%;
  height: 180px;
  /* 高度可调 */
}

.grad-card {
  width: 90%;
  padding: 2px;
  border-radius: 12px;
  /* 圆角 */
  overflow: hidden;
  /* 保证子元素不超出圆角 */
  /* 线性渐变：90deg = 从左到右 */
  background: linear-gradient(0deg, #8048ff 0%, #ff9ab1 100%);
  /* 兼容前缀（防止某些古老环境丢失） */
  background: -webkit-linear-gradient(0deg, #8048ff 0%, #ff9ab1 100%);
}

.swiper-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* H5 填充 */
  border-radius: 12px;
}

/* 刷新按钮 */
.refresh-button {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.15);
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: all 0.3s ease;
}

.refresh-button:active {
  transform: scale(0.95);
  background: rgba(255, 255, 255, 0.25);
}

.refresh-icon {
  width: 24rpx;
  height: 24rpx;
  position: relative;
}

.arrow {
  position: absolute;
  width: 12rpx;
  height: 12rpx;
  border: 2rpx solid white;
  border-radius: 50%;
}

.arrow-1 {
  top: 0;
  left: 0;
  border-right-color: transparent;
  border-bottom-color: transparent;
  transform: rotate(-45deg);
}

.arrow-1::after {
  content: '';
  position: absolute;
  top: -2rpx;
  left: 6rpx;
  width: 0;
  height: 0;
  border-left: 4rpx solid transparent;
  border-right: 4rpx solid transparent;
  border-bottom: 6rpx solid white;
  transform: rotate(45deg);
}

.arrow-2 {
  bottom: 0;
  right: 0;
  border-left-color: transparent;
  border-top-color: transparent;
  transform: rotate(-45deg);
}

.arrow-2::after {
  content: '';
  position: absolute;
  bottom: -2rpx;
  right: 6rpx;
  width: 0;
  height: 0;
  border-left: 4rpx solid transparent;
  border-right: 4rpx solid transparent;
  border-top: 6rpx solid white;
  transform: rotate(45deg);
}

/* 刷新图标旋转动画 */
.rotating {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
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

/* 导航栏容器 */
.header-wrapper {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  height: 44px;
  /* 可根据导航栏高度调整 */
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
