<template>
  <scroll-view class="page" scroll-y>
    <view class="container">
      <view class="section">
        <text class="title">BT24 蓝牙 SDK 示例</text>
      </view>

      <!-- 扫描 -->
      <view class="section">
        <button @click="handleScan" :disabled="scanning || connected">
          {{ scanning ? '扫描中...' : '扫描设备' }}
        </button>
        <button @click="handleCheckConnected" :disabled="scanning || connected">
          检测已连接设备
        </button>
      </view>

      <!-- 设备列表 -->
      <view v-if="devices.length > 0" class="section">
        <text class="subtitle">发现 {{ devices.length }} 个设备：</text>
        <view
          v-for="device in devices"
          :key="device.deviceId"
          class="device-item"
          @click="handleConnect(device.deviceId)"
        >
          <text class="device-name">{{ device.name }}</text>
          <text class="device-rssi">RSSI: {{ device.RSSI }}</text>
        </view>
      </view>

      <!-- 已连接设备列表 -->
      <view v-if="connectedDevices.length > 0" class="section">
        <text class="subtitle">已连接 {{ connectedDevices.length }} 个设备：</text>
        <view
          v-for="device in connectedDevices"
          :key="device.deviceId"
          class="device-item connected"
          @click="handleResume(device.deviceId)"
        >
          <text class="device-name">{{ device.name }}</text>
          <text class="device-status">点击恢复控制</text>
        </view>
      </view>

      <!-- 连接状态 -->
      <view class="section">
        <text class="status">
          连接状态: {{ connected ? '已连接' : '未连接' }}
        </text>
      </view>

      <!-- 协议测试 -->
      <view class="section">
        <text class="subtitle">协议测试</text>

        <!-- 设备控制 -->
        <view class="command-group">
          <text class="group-title">设备控制</text>
          <button size="mini" @click="testGetBattery" :disabled="!connected">获取电量</button>
          <button size="mini" @click="testGetSn" :disabled="!connected">获取设备SN</button>
          <button size="mini" @click="testSetVolume" :disabled="!connected">设置音量(80%)</button>
          <button size="mini" @click="testGetVolume" :disabled="!connected">获取音量</button>
        </view>

        <!-- TTS 音色 -->
        <view class="command-group">
          <text class="group-title">TTS 音色</text>
          <button size="mini" @click="testSetTtsVoice" :disabled="!connected">设置 TTS 音色</button>
          <button size="mini" @click="testGetTtsVoice" :disabled="!connected">获取 TTS 音色</button>
        </view>

        <!-- 设备状态 -->
        <view class="command-group">
          <text class="group-title">设备状态</text>
          <button size="mini" @click="testGetHealth" :disabled="!connected">获取健康状态</button>
        </view>

        <!-- 网络管理 -->
        <view class="command-group">
          <text class="group-title">网络管理</text>
          <button size="mini" @click="testGetNetworkStatus" :disabled="!connected">获取网络状态</button>
          <button size="mini" @click="testScanWifi" :disabled="!connected">扫描 WiFi</button>
          <button size="mini" @click="testConnectWifi" :disabled="!connected">连接 WiFi</button>
        </view>

        <!-- 断开连接 -->
        <view class="command-group">
          <button @click="handleDisconnect" :disabled="!connected">断开连接</button>
        </view>
      </view>

      <!-- 日志 -->
      <view class="section">
        <text class="subtitle">日志：</text>
        <scroll-view class="log-view" scroll-y>
          <text
            v-for="(log, index) in logs"
            :key="index"
            class="log-item"
          >
            {{ log }}
          </text>
        </scroll-view>
      </view>
    </view>
  </scroll-view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { BT24BleClient, BleError, BleErrorType } from '@/libs/uniapp-ble-sdk';
import type { BleDevice } from '@/libs/uniapp-ble-sdk';

// ============================================================================
// 状态
// ============================================================================

const client = new BT24BleClient({
  namePrefix: 'PanBot',
  requestTimeout: 180000,
  debug: true,
});

const scanning = ref(false);
const connected = ref(false);
const devices = ref<BleDevice[]>([]);
const connectedDevices = ref<BleDevice[]>([]);
const logs = ref<string[]>([]);

// ============================================================================
// 日志
// ============================================================================

function addLog(message: string) {
  const timestamp = new Date().toLocaleTimeString();
  logs.value.unshift(`[${timestamp}] ${message}`);

  // 最多保留 100 条日志
  if (logs.value.length > 100) {
    logs.value.pop();
  }
}

// ============================================================================
// 监听器
// ============================================================================

// 监听连接状态
client.onConnectionChange((isConnected) => {
  connected.value = isConnected;
  addLog(`连接状态: ${isConnected ? '已连接' : '已断开'}`);

  if (!isConnected) {
    uni.showToast({
      title: '连接已断开',
      icon: 'none',
    });
  }
});

// 监听事件
client.onEvent((event, data) => {
  addLog(`收到事件: ${event}`);
  console.log('事件数据:', data);
});

// 监听错误
client.onError((error) => {
  addLog(`错误: ${error.message}`);
  uni.showToast({
    title: error.message,
    icon: 'none',
  });
});

// ============================================================================
// 基础操作
// ============================================================================

/**
 * 扫描设备
 */
async function handleScan() {
  try {
    scanning.value = true;
    addLog('开始扫描...');

    devices.value = await client.scan({
      namePrefix: 'PanBot',
      timeout: 10000,
    });

    addLog(`扫描完成，发现 ${devices.value.length} 个设备`);

    if (devices.value.length === 0) {
      uni.showToast({
        title: '未发现设备',
        icon: 'none',
      });
    }
  } catch (err: any) {
    addLog(`扫描失败: ${err.message}`);
    uni.showToast({
      title: '扫描失败',
      icon: 'none',
    });
  } finally {
    scanning.value = false;
  }
}

/**
 * 连接设备
 */
async function handleConnect(deviceId: string) {
  try {
    addLog(`连接设备: ${deviceId}`);

    uni.showLoading({
      title: '连接中...',
    });

    await client.connect(deviceId);

    uni.hideLoading();
    uni.showToast({
      title: '连接成功',
      icon: 'success',
    });

    addLog('连接成功');
    connected.value = true;
  } catch (err: any) {
    uni.hideLoading();
    addLog(`连接失败: ${err.message}`);
    uni.showToast({
      title: '连接失败',
      icon: 'none',
    });
  }
}

/**
 * 断开连接
 */
async function handleDisconnect() {
  try {
    addLog('断开连接...');
    await client.disconnect();
    connected.value = false;
    devices.value = [];
    connectedDevices.value = [];

    uni.showToast({
      title: '已断开',
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`断开失败: ${err.message}`);
  }
}

/**
 * 检测已连接设备
 */
async function handleCheckConnected() {
  try {
    addLog('检测已连接设备...');

    connectedDevices.value = await client.getConnectedDevices();

    addLog(`发现 ${connectedDevices.value.length} 个已连接设备`);

    if (connectedDevices.value.length === 0) {
      uni.showToast({
        title: '未发现已连接设备',
        icon: 'none',
      });
    } else {
      uni.showToast({
        title: `发现 ${connectedDevices.value.length} 个已连接设备`,
        icon: 'success',
      });
    }
  } catch (err: any) {
    addLog(`检测失败: ${err.message}`);
    uni.showToast({
      title: '检测失败',
      icon: 'none',
    });
  }
}

/**
 * 恢复已连接设备的控制
 */
async function handleResume(deviceId: string) {
  try {
    addLog(`恢复连接: ${deviceId}`);

    uni.showLoading({
      title: '恢复中...',
    });

    await client.resumeConnection(deviceId);

    uni.hideLoading();
    uni.showToast({
      title: '恢复成功',
      icon: 'success',
    });

    addLog('恢复成功');
    connected.value = true;
    connectedDevices.value = [];
  } catch (err: any) {
    uni.hideLoading();
    addLog(`恢复失败: ${err.message}`);
    uni.showToast({
      title: '恢复失败',
      icon: 'none',
    });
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
    addLog('发送: device.battery.get');
    const result = await client.getBattery();
    addLog(`响应: 电量=${result.level}%, 充电=${result.charging}`);
    uni.showToast({
      title: `电量 ${result.level}%`,
      icon: 'success',
    });
  } catch (err: any) {
    // 判断错误类型
    if (err instanceof BleError) {
      if (err.isTimeout()) {
        addLog(`超时: ${err.message}`);
        uni.showToast({
          title: '请求超时',
          icon: 'none',
        });
      } else if (err.isDisconnected()) {
        addLog(`断开: ${err.message}`);
        uni.showToast({
          title: '连接已断开',
          icon: 'none',
        });
      } else if (err.isRequestFailed()) {
        addLog(`失败: ${err.message} (code: ${err.code})`);
        uni.showToast({
          title: `失败 (${err.code})`,
          icon: 'none',
        });
      } else {
        addLog(`错误: ${err.message}`);
        uni.showToast({
          title: '获取电量失败',
          icon: 'none',
        });
      }
    } else {
      addLog(`失败: ${err.message}`);
      uni.showToast({
        title: '获取电量失败',
        icon: 'none',
      });
    }
  }
}

/**
 * 测试：获取设备SN
 */
async function testGetSn() {
  try {
    addLog('发送: device.sn.get');
    const result = await client.getSn();
    addLog(`响应: SN=${result.sn}`);
    uni.showToast({
      title: `SN: ${result.sn}`,
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '获取SN失败',
      icon: 'none',
    });
  }
}

/**
 * 测试：设置音量
 */
async function testSetVolume() {
  try {
    addLog('发送: device.volume.set (80)');
    await client.setVolume(80);
    addLog('响应: 设置成功');
    uni.showToast({
      title: '音量已设置',
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '设置音量失败',
      icon: 'none',
    });
  }
}

/**
 * 测试：获取音量
 */
async function testGetVolume() {
  try {
    addLog('发送: device.volume.get');
    const result = await client.getVolume();
    addLog(`响应: 音量=${result.volume}%`);
    uni.showToast({
      title: `音量 ${result.volume}%`,
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '获取音量失败',
      icon: 'none',
    });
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
    };

    addLog('发送: tts.voice.set');
    await client.setTtsVoice(config);
    addLog('响应: TTS 音色设置成功');
    uni.showToast({
      title: 'TTS 音色已设置',
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '设置 TTS 音色失败',
      icon: 'none',
    });
  }
}

/**
 * 测试：获取 TTS 音色
 */
async function testGetTtsVoice() {
  try {
    addLog('发送: tts.voice.get');
    const result = await client.getTtsVoice();
    addLog(`响应: ${JSON.stringify(result)}`);
    uni.showToast({
      title: `音色: ${result.voiceId}`,
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '获取 TTS 音色失败',
      icon: 'none',
    });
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
    addLog('发送: device.health.get');
    const result = await client.getHealth();
    addLog(`响应: CPU=${result.cpu.total}%, 内存=${result.memory}MB`);
    uni.showToast({
      title: `CPU ${result.cpu.total}%`,
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '获取健康状态失败',
      icon: 'none',
    });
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
    addLog('发送: network.status.get');
    const result = await client.getNetworkStatus();
    addLog(`响应: ${result.connected ? '已连接' : '未连接'} ${result.ssid || ''}`);
    uni.showToast({
      title: result.connected ? `已连接 ${result.ssid}` : '未连接',
      icon: 'success',
    });
  } catch (err: any) {
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '获取网络状态失败',
      icon: 'none',
    });
  }
}

/**
 * 测试：扫描 WiFi
 */
async function testScanWifi() {
  try {
    addLog('发送: wifi.scan');
    uni.showLoading({ title: '扫描中...' });

    const result = await client.scanWifi();

    uni.hideLoading();
    addLog(`响应: 发现 ${result.networks.length} 个 WiFi`);
    result.networks.forEach((network) => {
      addLog(`  - ${network.ssid} (RSSI: ${network.rssi})`);
    });

    uni.showToast({
      title: `发现 ${result.networks.length} 个 WiFi`,
      icon: 'success',
    });
  } catch (err: any) {
    uni.hideLoading();
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '扫描 WiFi 失败',
      icon: 'none',
    });
  }
}

/**
 * 测试：连接 WiFi
 */
async function testConnectWifi() {
  try {
    // 弹出输入框
    const ssid = await new Promise<string>((resolve) => {
      uni.showModal({
        title: '输入 WiFi 名称',
        editable: true,
        placeholderText: 'SSID',
        success: (res) => {
          if (res.confirm && res.content) {
            resolve(res.content);
          }
        },
      });
    });

    if (!ssid) return;

    const password = await new Promise<string>((resolve) => {
      uni.showModal({
        title: '输入 WiFi 密码',
        editable: true,
        placeholderText: '密码',
        success: (res) => {
          if (res.confirm) {
            resolve(res.content || '');
          }
        },
      });
    });

    addLog(`发送: wifi.connect (${ssid})`);
    uni.showLoading({ title: '连接中...' });

    const result = await client.connectWifi(ssid, password);

    uni.hideLoading();
    addLog(`响应: ${result.status}`);
    uni.showToast({
      title: '连接请求已发送',
      icon: 'success',
    });
  } catch (err: any) {
    uni.hideLoading();
    addLog(`失败: ${err.message}`);
    uni.showToast({
      title: '连接 WiFi 失败',
      icon: 'none',
    });
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.page {
  width: 100%;
  height: 100vh;
}

.container {
  width: 100%;
  max-width: 100vw;
  padding: 20px;
  overflow-x: hidden;
}

.section {
  width: 100%;
  margin-bottom: 20px;
}

.title {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.subtitle {
  font-size: 16px;
  font-weight: bold;
  color: #666;
  display: block;
  margin-bottom: 10px;
}

.status {
  font-size: 14px;
  color: #999;
}

button {
  width: 100%;
  margin-bottom: 10px;
  box-sizing: border-box;
}

.device-item {
  width: 100%;
  padding: 15px;
  background-color: #f5f5f5;
  border-radius: 8px;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
}

.device-name {
  font-size: 16px;
  color: #333;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.device-rssi {
  font-size: 14px;
  color: #999;
  flex-shrink: 0;
  margin-left: 10px;
}

.device-status {
  font-size: 14px;
  color: #07c160;
  flex-shrink: 0;
  margin-left: 10px;
}

.device-item.connected {
  background-color: #e8f5e9;
  border: 1px solid #4caf50;
}

.command-group {
  width: 100%;
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 8px;
  box-sizing: border-box;
}

.group-title {
  display: block;
  font-size: 14px;
  font-weight: bold;
  color: #666;
  margin-bottom: 10px;
}

.log-view {
  width: 100%;
  height: 200px;
  background-color: #f5f5f5;
  border-radius: 8px;
  padding: 10px;
  box-sizing: border-box;
}

.log-item {
  font-size: 12px;
  color: #666;
  display: block;
  margin-bottom: 5px;
  line-height: 1.5;
  word-break: break-all;
  max-width: 100%;
}
</style>
