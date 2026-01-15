// ble-init.ts
import { ref } from 'vue'

// BLE 状态
export const bleReady = ref(false)
export const bluetoothAdapterOpened = ref(false)

// 判断是否鸿蒙/安卓
function isHarmonyOS() {
  const sys = uni.getSystemInfoSync()
  return /harmony/i.test(sys.platform)
}

// -------------------------
// 1️⃣ 确保定位权限（鸿蒙 / 安卓 BLE 扫描必须）
export async function ensureLocationPermission() {
  if (!isHarmonyOS()) return

  const setting: any = await new Promise((resolve) => uni.getSetting({ success: resolve }))

  if (!setting.authSetting['scope.userLocation']) {
    await new Promise<void>((resolve, reject) => {
      uni.authorize({
        scope: 'scope.userLocation',
        success: resolve,
        fail(err) {
          uni.showModal({
            title: '需要定位权限',
            content: '请允许定位权限以使用蓝牙功能',
            showCancel: false,
          })
          reject(err)
        },
      })
    })
  }
}

// -------------------------
// 2️⃣ 打开蓝牙适配器
export async function openBluetoothAdapterSafe() {
  await new Promise<void>((resolve, reject) => {
    uni.openBluetoothAdapter({
      success: () => {
        bluetoothAdapterOpened.value = true
        resolve()
      },
      fail(err) {
        uni.showToast({
          title: '请开启蓝牙和定位权限',
          icon: 'none',
        })
        reject(err)
      },
    })
  })
}

// -------------------------
// 3️⃣ 初始化 BLE
export async function initBle() {
  try {
    // 1. 权限
    await ensureLocationPermission()
    // 2. 打开蓝牙适配器
    await openBluetoothAdapterSafe()
    // 3. 成功
    bleReady.value = true
  } catch (err) {
    console.error('BLE 初始化失败', err)
    bleReady.value = false
  }
}

// -------------------------
// 4️⃣ 扫描设备
export async function startScanDevices() {
  if (!bleReady.value) {
    console.warn('BLE 未初始化')
    return
  }
  return new Promise<any>((resolve, reject) => {
    uni.startBluetoothDevicesDiscovery({
      allowDuplicatesKey: false,
      success: resolve,
      fail(err) {
        console.error('扫描失败', err)
        reject(err)
      },
    })
  })
}

// -------------------------
// 5️⃣ 停止扫描
export async function stopScanDevices() {
  if (!bleReady.value) return
  return uni.stopBluetoothDevicesDiscovery()
}

// -------------------------
// 6️⃣ 获取已发现设备
export async function getDevices() {
  if (!bleReady.value) return []
  return uni.getBluetoothDevices()
}
