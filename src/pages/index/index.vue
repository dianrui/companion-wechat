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
      ptsRoleNameAlias: '演示设备，仅供体验',
      ptsRoleName: '星雅',
      modelName: '演示设备',
      updatedAt: 0,
      deviceInfo: {
        volume: { percent: 35 },
        battery: { percent: 80 },
      },
      isDemo: true,
    },
  ]
})
const selectedDevice = computed(() => {
  return uiDevices.value[selectedDeviceIndex.value] || null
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
function setVolume() {
  volumeMessage
    .confirm({
      title: '音量调节',
    })
    .then(() => {
    })
    .catch((error) => {
      console.log(error)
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
    <view style="width: 90%; display: flex; justify-content: flex-start; gap: 12px">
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
                :text="selectedDevice?.ptsRoleNameAlias
                  || selectedDevice?.ptsRoleName
                  || '默认'
                " size="large" custom-style="color:white"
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
            <text style="color: white; font-size: 26px">
              {{ selectedDevice?.deviceInfo?.volume?.percent || 0 }}%
            </text>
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
