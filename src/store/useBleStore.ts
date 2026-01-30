import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { BleError, BleErrorType, BT24BleClient, type OtaCheckResponse, type OtaProgressEvent } from '@/uni_modules/uniapp-ble-sdk'
// 1,扫描蓝牙设备;
// 2,判断是否有已绑定的设备,和小程序已绑定,
// 3,用户点击,连接设备
// 4,设备是否有网络
// 5,如果设备已绑定,且网络未连接,显示连接网络按钮
// 6,如果设备未绑定,显示绑定设备,和连接网络按钮
export interface BleDeviceInfo {
  deviceId: string // MAC
  name: string
  lastConnectedAt: number
  connected: boolean
  provisioned?: boolean // 是否已配网
}
export type ProvisionStatus
  = | 'idle'
    | 'scanning'
    | 'sending'
    | 'waiting'
    | 'success'
    | 'failed'

export const useBleStore = defineStore('ble', () => {
  // 清理旧的持久化缓存（一次性清理）
  if (uni.getStorageSync('ble')) {
    uni.removeStorageSync('ble')
  }

  const REQUEST_TIMEOUT_MS = 3 * 60 * 1000
  const HANDSHAKE_TIMEOUT_MS = 30 * 1000

  // ===============================
  // 基础状态
  // ===============================
  const client = new BT24BleClient({
    namePrefix: 'PanBot',
    requestTimeout: REQUEST_TIMEOUT_MS,
    debug: true,
  })
  client.onEvent((event, data) => {
    console.log('事件数据:', data)

    // 监听 OTA 进度事件
    if (event === 'ota.progress') {
      otaProgress.value = data as OtaProgressEvent

      // 更新完成或错误时，标记不再更新中
      if (data.phase === 'complete' || data.phase === 'error') {
        otaUpdating.value = false
      }

      // 安装阶段进度 >= 90% 时，认为升级完成（设备即将重启，不会再有后续事件）
      if (data.phase === 'installing' && data.progress >= 90) {
        otaUpdating.value = false

        // 主动断开 BLE 连接，让 BT24 退出透传模式，否则新应用启动后 AT 探测会失败
        disconnect().catch(() => {})
      }
    }
  })

  // 监听错误
  client.onError((error) => {
    console.error('蓝牙错误:', error)
    uni.showToast({
      title: error.message,
      icon: 'none',
    })
  })
  const devices = ref<any[]>([])
  const scanning = ref(false)
  const connected = ref(false)
  const linkConnected = ref(false)

  const connectedDevice = ref<BleDeviceInfo | null>(null)

  // ===============================
  // 配网
  // ===============================
  const wifiList = ref<any[]>([])
  const provisionStatus = ref<ProvisionStatus>('idle')
  const provisionError = ref<string | null>(null)
  const networkStatus = ref<{
    connected: boolean
    ssid?: string
    ip?: string
  } | null>(null)

  // ===============================
  // OTA 更新
  // ===============================
  const otaInfo = ref<OtaCheckResponse | null>(null)
  const otaProgress = ref<OtaProgressEvent | null>(null)
  const otaUpdating = ref(false)

  async function checkOta(forceRefresh = false) {
    try {
      // 清空上次的进度缓存
      otaProgress.value = null

      const res = await client.checkOta(forceRefresh)
      otaInfo.value = res
      return res
    }
    catch (e: any) {
      console.error('检查更新失败:', e)
      throw e
    }
  }

  async function startOta() {
    try {
      otaUpdating.value = true
      otaProgress.value = null
      const res = await client.startOta()

      if (res.status === 'no_update') {
        otaUpdating.value = false
        throw new Error('没有可用更新')
      }
      else if (res.status === 'already_updating') {
        throw new Error('已有更新在执行中')
      }

      return res
    }
    catch (e: any) {
      otaUpdating.value = false
      console.error('启动更新失败:', e)
      throw e
    }
  }

  async function refreshNetworkStatus() {
    const res = await client.getNetworkStatus()
    networkStatus.value = res
    return res
  }
  // ===============================
  // 扫描
  // ===============================
  function clearScanResults() {
    devices.value = []
  }

  async function scan() {
    scanning.value = true
    clearScanResults()
    try {
      devices.value = await client.scan({ timeout: 8000 })
      return devices.value
    }
    finally {
      scanning.value = false
    }
  }

  // ===============================
  // 连接
  // ===============================
  async function connect(device: { deviceId: string, name?: string }) {
    await client.connect(device.deviceId)

    // 握手：必须拿到 network.status.get 的“回复”（成功/失败都算），否则视为未连接并自动断开
    // - code!=0 的响应会在 SDK 中抛 REQUEST_FAILED，但这同样代表设备已回复
    // - 只有超时/断连/链路错误才算握手失败
    try {
      const res = await client.send('network.status.get', undefined, HANDSHAKE_TIMEOUT_MS)
      networkStatus.value = res
    }
    catch (e: any) {
      if (e instanceof BleError && e.type === BleErrorType.REQUEST_FAILED) {
        networkStatus.value = null
      }
      else {
        try {
          await client.disconnect()
        }
        catch {}

        connected.value = false
        connectedDevice.value = null
        networkStatus.value = null

        throw e
      }
    }

    connected.value = true
    connectedDevice.value = {
      deviceId: device.deviceId,
      name: device.name || '未知设备',
      lastConnectedAt: Date.now(),
      connected: true,
    }
  }

  async function disconnect() {
    await client.disconnect()
    connected.value = false
    linkConnected.value = false
    connectedDevice.value = null
    networkStatus.value = null
  }

  // ===============================
  // Wi-Fi 扫描
  // ===============================
  async function scanWifi() {
    try {
      provisionStatus.value = 'scanning'
      const res = await client.scanWifi()
      wifiList.value = res.networks || []
    }
    catch (e) {
      provisionError.value = '扫描 Wi-Fi 失败'
    }
    finally {
      provisionStatus.value = 'idle'
    }
  }

  // ===============================
  // Wi-Fi 配网
  // ===============================
  async function provisionWifi(ssid: string, password: string) {
    provisionStatus.value = 'sending'
    provisionError.value = null

    try {
      await client.connectWifi(ssid, password)

      provisionStatus.value = 'waiting'
      await waitNetworkReady()
    }
    catch (e: any) {
      provisionStatus.value = 'failed'
      provisionError.value = e?.message || '配网失败'
      throw e
    }
  }

  async function waitNetworkReady(timeout = REQUEST_TIMEOUT_MS) {
    const start = Date.now()

    while (Date.now() - start <= timeout) {
      try {
        const res = await client.getNetworkStatus()
        if (res.connected) {
          provisionStatus.value = 'success'
          markProvisioned()

          // 可选：记录网络信息
          const network = await checkNetwork()
          console.log('设备网络信息:', network)

          return
        }
      }
      catch (e: any) {
        if (e instanceof BleError && e.type === BleErrorType.DISCONNECTED) {
          provisionStatus.value = 'failed'
          provisionError.value = '连接已断开'
          throw e
        }
      }

      await new Promise(resolve => setTimeout(resolve, 2000))
    }

    provisionStatus.value = 'failed'
    provisionError.value = '配网超时'
    throw new Error('timeout')
  }

  function markProvisioned() {
    if (!connectedDevice.value)
      return

    connectedDevice.value.provisioned = true
  }

  // ===============================
  // 后端绑定
  // ===============================
  async function checkNetwork() {
    return client.getNetworkStatus()
  }

  // ===============================
  // 自动监听连接状态
  // ===============================
  client.onConnectionChange((isConnected) => {
    linkConnected.value = isConnected
    // 注意：connected 表示“握手后可用”的业务连接态，不应被底层链接事件直接置为 true
    if (!isConnected) {
      connected.value = false
      connectedDevice.value = null
      networkStatus.value = null
    }
  })
  const hasNetwork = computed(() => networkStatus.value?.connected === true)
  const currentNetworkStatus = computed(() => networkStatus.value)
  const needConnectNetwork = computed(() =>
    connected.value && !hasNetwork.value,
  )

  const needBindDevice = computed(() =>
    connected.value && !connectedDevice.value?.provisioned,
  )
  return {
    client, // 暴露 client 供外部调用（如 getSn）
    devices,
    scanning,
    connected,
    connectedDevice,

    wifiList,
    provisionStatus,
    provisionError,

    otaInfo,
    otaProgress,
    otaUpdating,

    scan,
    clearScanResults,
    connect,
    disconnect,

    scanWifi,
    provisionWifi,
    hasNetwork,
    refreshNetworkStatus,
    currentNetworkStatus,

    checkOta,
    startOta,
  }
})
