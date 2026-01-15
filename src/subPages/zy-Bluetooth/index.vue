<script setup lang="ts">
import type { BleDevice } from '@/uni_modules/uniapp-ble-sdk'
import { onMounted, ref } from 'vue'
import { BT24BleClient } from '@/uni_modules/uniapp-ble-sdk'

definePage({
  name: 'zy-Bluetooth',
  layout: 'default',
})
const scanning = ref(false)
const connected = ref(false)
const devices = ref<BleDevice[]>([])
const logs = ref<string[]>([])
const toast = useGlobalToast()

// 使用方法
// success({ msg: '操作成功！' })
// error({ msg: '操作失败！' })
// warning({ msg: '警告提示！' })
// info({ msg: '信息提示！' })
// ============================================================================
// 状态
// ============================================================================
function addLog(message: string) {
  const timestamp = new Date().toLocaleTimeString()
  logs.value.unshift(`[${timestamp}] ${message}`)

  // 最多保留 100 条日志
  if (logs.value.length > 100) {
    logs.value.pop()
  }
}
const client = new BT24BleClient({
  namePrefix: 'PanBot',
  requestTimeout: 180000,
  debug: true,
})
// 监听连接状态
client.onConnectionChange((isConnected) => {
  connected.value = isConnected
  addLog(`连接状态: ${isConnected ? '已连接' : '已断开'}`)

  if (!isConnected) {
    uni.showToast({
      title: '连接已断开',
      icon: 'none',
    })
  }
})

// 监听事件
client.onEvent((event, data) => {
  addLog(`收到事件: ${event}`)
  console.log('事件数据:', data)
})

// 监听错误
client.onError((error) => {
  addLog(`错误: ${error.message}`)
  uni.showToast({
    title: error.message,
    icon: 'none',
  })
})
// 下拉刷新状态
const isRefreshing = ref(false)

// 下拉刷新
function onRefresh() {
  isRefreshing.value = true
  handleScan()

  // 1秒后停止刷新状态
  setTimeout(() => {
    isRefreshing.value = false
  }, 1000)
}

// 刷新复位
function onRefreshRestore() {
  console.log('刷新复位')
}
function handleClickLeft() {
  uni.navigateBack()
}
onMounted(() => {

})
const message = useGlobalMessage()
const showWifiModal = ref(false)
// 确认弹窗

// ============================================================================
// 基础操作
// ============================================================================

/**
 * 扫描设备
 */
async function handleScan() {
  try {
    scanning.value = true
    addLog('开始扫描...')

    devices.value = await client.scan({
      namePrefix: 'PanBot',
      timeout: 10000,
    })

    addLog(`扫描完成，发现 ${devices.value.length} 个设备`)

    if (devices.value.length === 0) {
      uni.showToast({
        title: '未发现设备',
        icon: 'none',
      })
    }
  }
  catch (err: any) {
    addLog(`扫描失败: ${err.message}`)
    uni.showToast({
      title: '扫描失败',
      icon: 'none',
    })
  }
  finally {
    scanning.value = false
  }
}

/**
 * 连接设备
 */
async function handleConnect(deviceId: string) {
  try {
    addLog(`连接设备: ${deviceId}`)

    uni.showLoading({
      title: '连接中...',
    })

    await client.connect(deviceId)

    uni.hideLoading()
    uni.showToast({
      title: '连接成功',
      icon: 'success',
    })

    addLog('连接成功')
    connected.value = true
  }
  catch (err: any) {
    uni.hideLoading()
    connected.value = false
    addLog(`连接失败: ${err.message}`)
    uni.showToast({
      title: '连接失败',
      icon: 'none',
    })
  }
}

/**
 * 断开连接
 */
async function handleDisconnect() {
  try {
    addLog('断开连接...')
    await client.disconnect()
    connected.value = false
    devices.value = []

    uni.showToast({
      title: '已断开',
      icon: 'success',
    })
  }
  catch (err: any) {
    addLog(`断开失败: ${err.message}`)
  }
}

// ============================================================================
// 协议测试 - 设备控制
// ============================================================================

/**
 * 测试：获取电量
 */
async function testGetBattery() {
  try {
    addLog('发送: device.battery.get')
    const result = await client.getBattery()
    addLog(`响应: 电量=${result.level}%, 充电=${result.charging}`)
    uni.showToast({
      title: `电量 ${result.level}%`,
      icon: 'success',
    })
    console.log(result.level)
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '获取电量失败',
      icon: 'none',
    })
  }
}

/**
 * 测试：获取设备SN
 */
async function testGetSn() {
  try {
    addLog('发送: device.sn.get')
    const result = await client.getSn()
    addLog(`响应: SN=${result.sn}`)
    uni.showToast({
      title: `SN: ${result.sn}`,
      icon: 'success',
    })
    console.log(result.sn)
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '获取SN失败',
      icon: 'none',
    })
  }
}

/**
 * 测试：设置音量
 */
async function testSetVolume(volume?: string | number | undefined) {
  try {
    addLog('发送: device.volume.set (80)')
    await client.setVolume(volume)
    addLog('响应: 设置成功')
    uni.showToast({
      title: '音量已设置',
      icon: 'success',
    })
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '设置音量失败',
      icon: 'none',
    })
  }
}

/**
 * 测试：获取音量
 */
async function testGetVolume() {
  try {
    addLog('发送: device.volume.get')
    const result = await client.getVolume()
    addLog(`响应: 音量=${result.volume}%`)
    uni.showToast({
      title: `音量 ${result.volume}%`,
      icon: 'success',
    })
    console.log(result.volume)
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '获取音量失败',
      icon: 'none',
    })
  }
}

// ============================================================================
// 协议测试 - TTS 音色
// ============================================================================

/**
 * 测试：设置 TTS 音色
 */
async function testSetTtsVoice() {
  try {
    const config = {
      voiceId: 'zh_female_tianmeixiaoyuan',
      speed: 1.0,
      pauseDuration: 0.5,
      age: 25.0,
      emotion: 0.8,
    }

    addLog('发送: tts.voice.set')
    await client.setTtsVoice(config)
    addLog('响应: TTS 音色设置成功')
    uni.showToast({
      title: 'TTS 音色已设置',
      icon: 'success',
    })
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '设置 TTS 音色失败',
      icon: 'none',
    })
  }
}

/**
 * 测试：获取 TTS 音色
 */
async function testGetTtsVoice() {
  try {
    addLog('发送: tts.voice.get')
    const result = await client.getTtsVoice()
    addLog(`响应: ${JSON.stringify(result)}`)
    uni.showToast({
      title: `音色: ${result.voiceId}`,
      icon: 'success',
    })
    console.log(result.voiceId)
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '获取 TTS 音色失败',
      icon: 'none',
    })
  }
}

// ============================================================================
// 协议测试 - 设备状态
// ============================================================================

/**
 * 测试：获取健康状态
 */
async function testGetHealth() {
  try {
    addLog('发送: device.health.get')
    const result = await client.getHealth()
    addLog(`响应: CPU=${result.cpu.total}%, 内存=${result.memory}MB`)
    uni.showToast({
      title: `CPU ${result.cpu.total}%`,
      icon: 'success',
    })
    console.error(result)
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    uni.showToast({
      title: '获取健康状态失败',
      icon: 'none',
    })
  }
}

// ============================================================================
// 协议测试 - 网络管理
// ============================================================================

/**
 * 测试：获取网络状态
 */
async function testGetNetworkStatus() {
  try {
    addLog('发送: network.status.get')
    const result = await client.getNetworkStatus()
    addLog(`响应: ${result.connected ? '已连接' : '未连接'} ${result.ssid || ''}`)
    if (result.connected) {
      toast.success({ msg: '网络已连接' })
    }
    else {
      await testScanWifi()
    }
  }
  catch (err: any) {
    addLog(`失败: ${err.message}`)
    toast.error({ msg: '获取网络状态失败' })
  }
}
const wifiList = ref<{
  ssid: string
  rssi: number
  encrypted: boolean
}[]>([])

/**
 * 测试：扫描 WiFi
 */
async function testScanWifi() {
  try {
    addLog('发送: wifi.scan')
    uni.showLoading({ title: '扫描中...' })

    const result = await client.scanWifi()

    addLog(`响应: 发现 ${result.networks.length} 个 WiFi`)
    result.networks.forEach((network) => {
      addLog(`  - ${network.ssid} (RSSI: ${network.rssi})`)
    })

    wifiList.value.push(...result.networks)
    if (result.networks.length > 0) {
      showWifiModal.value = true
      uni.hideLoading()
    }
  }
  catch (err: any) {
    uni.hideLoading()
    addLog(`失败: ${err.message}`)
    toast.error({ msg: '扫描 WiFi 失败' })
  }
}

/**
 * 测试：连接 WiFi
 */
async function testConnectWifi(ssid: string, password: string) {
  try {
    if (!ssid)
      return
    addLog(`发送: wifi.connect (${ssid})`)
    uni.showLoading({ title: '连接中...' })

    const result = await client.connectWifi(ssid, password)
    if (result?.status === 'connected') {
      uni.hideLoading()
      toast.success({ msg: '连接成功！' })
    }
    addLog(`响应: ${result.status}`)
  }
  catch (err: any) {
    uni.hideLoading()
    addLog(`失败: ${err.message}`)
    toast.error({ msg: '连接 WiFi 失败！' })
  }
}
function onWifiSelected({ item, index }) {
  message.prompt({
    title: `请输入${item.name}密码`,
    inputValue: '',
    inputPlaceholder: '请输入内容',
    success: (res) => {
      if (res.action === 'confirm') {
        console.log('用户输入:', res.value)
        testConnectWifi(item.name, res.value)
      }
    },
    fail: (res) => {
      console.log('用户取消输入')
    },
  })
}
function bindDevice() {
  const authToken = uni.getStorageSync('authToken')
  console.error(authToken)
  toast.success({ msg: authToken })
}
const show = ref(false)

function showTest() {
  show.value = true
}
function select({ item, index }: { item: { name: string }, index: number }) {
  switch (item.name) {
    case '获取电量':
      testGetBattery()
      break

    case '获取SN':
      testGetSn()
      break

    case '设置音量':
      message.prompt({
        title: `音量0到100`,
        inputValue: '',
        inputType: 'number',
        inputPlaceholder: '请输入内容',
        success: (res) => {
          if (res.action === 'confirm') {
            console.log('用户输入:', res.value)
            testSetVolume(res.value)
          }
        },
        fail: (res) => {
          console.log('用户取消输入')
        },
      })
      break

    case '获取音量':
      testGetVolume()
      break

    case '获取TTS音色':
      testGetTtsVoice()
      break

    case '设置TTS音色':
      testSetTtsVoice()
      break

    case '获取健康状态':
      testGetHealth()
      break

    case '获取网络状态':
      testGetNetworkStatus()
      break

    case '断开连接':
      handleDisconnect()
      break
    case '扫描WIFI':
      testScanWifi()
      break
    default:
      console.warn('未处理的操作:', item.name)
  }
}

const actions = ref([
  {
    name: '获取电量',
  },
  {
    name: '获取SN',
  },
  {
    name: '设置音量',
  },
  {
    name: '获取音量',
  },
  {
    name: '获取TTS音色',
  },
  {
    name: '设置TTS音色',
  },
  {
    name: '获取健康状态',
  },
  {
    name: '获取网络状态',
  },
  {
    name: '扫描WIFI',
  },
  {
    name: '连接WiFI',
  },
  {
    name: '断开连接',
  },
])
</script>

<template>
  <view class="page">
    <wd-navbar
      custom-style="background-color: transparent !important; border-bottom: none !important;"

      :bordered="false"
      placeholder safe-area-inset-top left-arrow fixed
      @click-left="handleClickLeft"
    >
      <template #title>
        <text style="color: #ffffff; font-size: 16px; font-weight: bold">
          设备配对
        </text>
      </template>
      <template #left>
        <image
          style="width: 7px; height: 14px"
          src="@/static/icon-arrow-left.png"
          mode="aspectFill"
        />
      </template>
    </wd-navbar>
    <scroll-view
      class="scroll-view" scroll-y refresher-enabled :refresher-triggered="isRefreshing"
      style="height: calc(100vh - 100rpx)" @refresherrefresh="onRefresh"
      @refresherrestore="onRefreshRestore"
    >
      <view v-if="scanning" class="loading-more">
        <view class="loading-text">
          正在扫描蓝牙设备...
        </view>
      </view>

      <view class="device-list">
        <view v-if="devices.length === 0" class="no-device">
          <text>暂无可用设备，下拉刷新扫描蓝牙</text>
        </view>

        <view v-else class="devices-wrapper">
          <view
            v-for="(device, index) in devices" :key="device.deviceId" class="device-card"
            :class="{ connected }" @click="handleConnect(device.deviceId)"
          >
            <view class="device-info">
              <text class="device-name">
                {{ device.name || '未知设备' }}
              </text>
              <text class="device-id">
                MAC: {{ device.deviceId }}
              </text>
              <text class="device-rssi" :data-rssi="device.RSSI">
                信号强度: {{ device.RSSI || '--' }}dBm
              </text>
            </view>
            <view v-if="connected" class="connection-status">
              <text class="status-text">
                已连接
              </text>
            </view>
            <view v-else class="connection-indicator">
              <text class="tap-to-connect">
                点击连接
              </text>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>
    <!-- 底部按钮 -->
    <view class="footer">
      <wd-button block @click="testGetNetworkStatus()">
        连接网络
      </wd-button>
      <wd-button block type="warning" @click="showTest">
        测试功能
      </wd-button>
      <wd-button block type="success" @click="bindDevice">
        绑定设备
      </wd-button>
    </view>
    <wd-action-sheet
      v-model="showWifiModal" :actions=" wifiList.map(item => ({
        name: item.ssid || '未知 WiFi' }))" @close="showWifiModal = false" @select="onWifiSelected"
    />
    <wd-action-sheet v-model="show" :actions="actions" @close="show = false" @select="select" />
  </view>
</template>

<style>
.content {
  padding: 20rpx;
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f7fa;
  position: relative;
}

.header {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 30rpx;
  padding: 20rpx 0;
  position: relative;
  border-bottom: 2rpx solid rgba(0, 0, 0, 0.05);
}

.header::after {
  content: "";
  position: absolute;
  bottom: -2rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 60rpx;
  height: 4rpx;
  background-color: #409eff;
  border-radius: 4rpx;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: #303133;
  position: relative;
}

.title::before {
  content: "";
  display: inline-block;
  width: 36rpx;
  height: 36rpx;
  margin-right: 12rpx;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23409eff'%3E%3Cpath d='M13 1.07V9h7c0-4.08-3.05-7.44-7-7.93zM4 15c0 4.42 3.58 8 8 8s8-3.58 8-8v-4H4v4zm7-13.93C7.05 1.56 4 4.92 4 9h7V1.07z'%3E%3C/path%3E%3C/svg%3E") no-repeat center/contain;
  vertical-align: middle;
}

.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.scroll-view {
  flex: 1;
  overflow: hidden;
}

.footer {
  padding: 24rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: row;
  justify-content: space-around;
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.loading-more {
  padding: 30rpx 0;
  text-align: center;
}

.loading-text {
  font-size: 28rpx;
  color: #409eff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
}

.loading-text::before {
  content: "";
  width: 30rpx;
  height: 30rpx;
  border: 3rpx solid #409eff;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.device-list {
  padding: 10rpx;
}

.no-device {
  padding: 100rpx 0;
  text-align: center;
  color: #909399;
  font-size: 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.no-device::before {
  content: "";
  width: 120rpx;
  height: 120rpx;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23909399'%3E%3Cpath d='M13 1.07V9h7c0-4.08-3.05-7.44-7-7.93zM4 15c0 4.42 3.58 8 8 8s8-3.58 8-8v-4H4v4zm7-13.93C7.05 1.56 4 4.92 4 9h7V1.07z'%3E%3C/path%3E%3C/svg%3E") no-repeat center/contain;
  opacity: 0.3;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
  100% {
    transform: translateY(0px);
  }
}

.devices-wrapper {
  padding: 10rpx;
}

.device-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
  position: relative;
  transition: all 0.3s ease;
  border: 2rpx solid transparent;
  overflow: hidden;
}

.device-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 6rpx;
  height: 100%;
  background: #409eff;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.device-card:active {
  transform: scale(0.98);
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.03);
}

.device-card.connected {
  background: linear-gradient(135deg, #ecf5ff 0%, #e6f7ff 100%);
  border-color: #a0cfff;
}

.device-card.connected::before {
  opacity: 1;
}

.device-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.device-name {
  font-size: 32rpx;
  color: #303133;
  font-weight: 600;
}

.device-id {
  font-size: 24rpx;
  color: #909399;
  font-family: monospace;
}

.device-rssi {
  font-size: 24rpx;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.device-rssi::before {
  content: "";
  width: 24rpx;
  height: 24rpx;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23909399'%3E%3Cpath d='M2 22h20V2z M17 7L2 22h15z M4.95 19.05L9 15l4.95 4.05z'%3E%3C/path%3E%3C/svg%3E") no-repeat center/contain;
}

.device-rssi[data-rssi^="-9"]::before,
.device-rssi[data-rssi^="-8"]::before {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ff4d4f'%3E%3Cpath d='M2 22h20V2z M17 7L2 22h15z M4.95 19.05L9 15l4.95 4.05z'%3E%3C/path%3E%3C/svg%3E") no-repeat center/contain;
}

.device-rssi[data-rssi^="-7"]::before,
.device-rssi[data-rssi^="-6"]::before {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23faad14'%3E%3Cpath d='M2 22h20V2z M17 7L2 22h15z M4.95 19.05L9 15l4.95 4.05z'%3E%3C/path%3E%3C/svg%3E") no-repeat center/contain;
}

.device-rssi[data-rssi^="-5"]::before,
.device-rssi[data-rssi^="-4"]::before {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2352c41a'%3E%3Cpath d='M2 22h20V2z M17 7L2 22h15z M4.95 19.05L9 15l4.95 4.05z'%3E%3C/path%3E%3C/svg%3E") no-repeat center/contain;
}

.connection-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-left: 20rpx;
  position: relative;
}

.status-text {
  font-size: 24rpx;
  color: #409eff;
  background-color: rgba(64, 158, 255, 0.1);
  padding: 6rpx 16rpx;
  border-radius: 30rpx;
  position: relative;
}

.status-text::before {
  content: "";
  display: inline-block;
  width: 12rpx;
  height: 12rpx;
  background-color: #409eff;
  border-radius: 50%;
  margin-right: 8rpx;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(64, 158, 255, 0.7);
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 10rpx rgba(64, 158, 255, 0);
  }
  100% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(64, 158, 255, 0);
  }
}

.connection-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
}

.tap-to-connect {
  font-size: 24rpx;
  color: #909399;
  background-color: #f4f4f5;
  padding: 6rpx 16rpx;
  border-radius: 30rpx;
  transition: all 0.3s ease;
}

.device-card:hover .tap-to-connect {
  color: #409eff;
  background-color: rgba(64, 158, 255, 0.1);
}
</style>
