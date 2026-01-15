# BT24 BLE SDK for uniapp

基于 uniapp 的 BT24 蓝牙 SDK，完整实现帧协议（Magic+Ver+Len+CRC32+Payload），与 Android 端 100% 兼容。

## ✨ 特性

- 🎯 **完整帧协议**：实现与 Android 端 `BluetoothProtocolAdapter` 一致的帧封装/解析
- 🔒 **CRC32 校验**：确保数据完整性，自动校验与重传
- 📦 **流式解析**：支持粘包/半包场景，自动查找魔数、同步帧边界
- 🚀 **自动分包**：120字节/包，5ms 间隔，与 Android 端配置一致
- 🌐 **跨平台**：支持微信小程序、支付宝小程序、App 等多端
- 💪 **TypeScript**：完整类型定义，开发体验友好

## 📦 安装

将 `uniapp-ble-sdk` 目录复制到你的 uniapp 项目中：

```
your-project/
├── libs/
│   └── uniapp-ble-sdk/     ← 复制到这里
│       ├── index.ts
│       ├── src/
│       └── package.json
```

## 🚀 快速开始

### 1. 导入 SDK

```typescript
import { BT24BleClient } from '@/libs/uniapp-ble-sdk';
```

### 2. 创建实例

```typescript
const client = new BT24BleClient({
  namePrefix: 'PanBot',  // 设备名前缀
  requestTimeout: 180000,  // 请求超时（毫秒）
  debug: true,           // 启用调试日志
});
```

### 3. 检测已连接设备（可选）

如果小程序打开时设备可能已经连接，可以先检测：

```typescript
// 检测是否有已连接设备
const connectedDevices = await client.getConnectedDevices();

if (connectedDevices.length > 0) {
  console.log('检测到已连接设备:', connectedDevices);
  // 恢复控制
  await client.resumeConnection(connectedDevices[0].deviceId);
  console.log('已恢复控制');
} else {
  console.log('没有已连接设备，需要扫描');
}
```

### 4. 扫描设备

```typescript
const devices = await client.scan({
  namePrefix: 'PanBot',
  timeout: 10000,  // 10秒超时
});

console.log('发现设备:', devices);
// [{ deviceId: 'xxx', name: 'PanBot', RSSI: -60 }, ...]
```

### 5. 连接设备

```typescript
await client.connect(devices[0].deviceId);
console.log('连接成功');
```

### 6. 使用业务方法

```typescript
// 获取电量
const battery = await client.getBattery();
console.log('电量:', battery.level, '充电:', battery.charging);

// 获取设备序列号
const sn = await client.getSn();
console.log('设备SN:', sn.sn);

// 设置音量
await client.setVolume(80);

// 获取音量
const volume = await client.getVolume();
console.log('音量:', volume.volume);

// 扫描 WiFi
const wifi = await client.scanWifi();
console.log('WiFi列表:', wifi.networks);

// 连接 WiFi
await client.connectWifi('MyHomeWiFi', '12345678');

// 获取设备健康状态
const health = await client.getHealth();
console.log('CPU:', health.cpu.total, '内存:', health.memory);

// 设置 TTS 音色
await client.setTtsVoice({
  voiceId: 'zh_female_tianmeixiaoyuan',
  speed: 1.0,
  pauseDuration: 0.5,
  age: 25.0,
  emotion: 0.8
});
```

### 7. 监听事件

```typescript
// 监听 Bot 主动推送的事件
client.onEvent((event, data) => {
  console.log('收到事件:', event, data);
});

// 监听连接状态变化
client.onConnectionChange((connected) => {
  console.log('连接状态:', connected);
});

// 监听错误
client.onError((error) => {
  console.error('错误:', error);
});
```

### 8. 断开连接

```typescript
await client.disconnect();
console.log('已断开连接');
```

### 9. 错误处理

SDK 提供了 `BleError` 类型用于区分不同的错误：

```typescript
import { BT24BleClient, BleError, BleErrorType } from '@/libs/uniapp-ble-sdk';

try {
  const battery = await client.getBattery();
  console.log('电量:', battery.level);
} catch (err) {
  if (err instanceof BleError) {
    // 判断错误类型
    if (err.isTimeout()) {
      console.error('请求超时:', err.message);
    } else if (err.isDisconnected()) {
      console.error('连接已断开:', err.message);
    } else if (err.isRequestFailed()) {
      console.error('请求失败:', err.message, '错误码:', err.code);
    }
  } else {
    console.error('未知错误:', err);
  }
}
```

**错误类型：**

| 类型 | 说明 | 方法 |
|------|------|------|
| `BleErrorType.TIMEOUT` | 请求超时 | `err.isTimeout()` |
| `BleErrorType.DISCONNECTED` | 连接断开 | `err.isDisconnected()` |
| `BleErrorType.REQUEST_FAILED` | 请求失败（设备返回错误） | `err.isRequestFailed()` |
| `BleErrorType.UNKNOWN` | 其他错误 | - |

**错误属性：**

- `err.type`: 错误类型（`BleErrorType`）
- `err.message`: 错误消息
- `err.code`: 错误代码（仅 `REQUEST_FAILED` 类型有值）

## 📖 API 文档

### `BT24BleClient`

#### 构造函数

```typescript
new BT24BleClient(options?: BT24BleClientOptions)
```

**选项：**

| 选项 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `namePrefix` | `string` | `'PanBot'` | 扫描时过滤的设备名前缀 |
| `requestTimeout` | `number` | `180000` | 请求超时时间（毫秒） |
| `debug` | `boolean` | `false` | 是否输出调试日志 |

#### 方法

##### `scan(options?): Promise<BleDevice[]>`

扫描 BLE 设备。

**参数：**

```typescript
{
  namePrefix?: string;   // 设备名前缀（默认使用构造函数的配置）
  timeout?: number;      // 扫描超时（毫秒，默认 10000）
}
```

**返回：**

```typescript
[
  { deviceId: string, name: string, RSSI: number },
  ...
]
```

##### `connect(deviceId: string): Promise<void>`

连接指定设备。

##### `disconnect(): Promise<void>`

断开当前连接。

##### `getConnectedDevices(): Promise<BleDevice[]>`

获取已连接的设备列表。

**使用场景：** 小程序启动时，检测是否已有设备连接。

**返回：** 已连接的 PanBot 设备列表

**示例：**
```typescript
// 小程序启动时检测
const connectedDevices = await client.getConnectedDevices();
if (connectedDevices.length > 0) {
  console.log('检测到已连接设备:', connectedDevices);
  // 让用户选择是否继续使用
}
```

##### `resumeConnection(deviceId: string): Promise<void>`

恢复已连接设备的控制。

**使用场景：** 设备已连接（由系统维持连接），需要恢复控制权（重新订阅通知等）。

**参数：**
- `deviceId`: 设备 ID（从 `getConnectedDevices()` 获取）

**示例：**
```typescript
// 恢复控制
const devices = await client.getConnectedDevices();
if (devices.length > 0) {
  await client.resumeConnection(devices[0].deviceId);
  console.log('已恢复控制');
}
```

##### `send(cmd: string, params?: any, timeout?: number): Promise<any>`

发送请求并等待响应。

**参数：**
- `cmd`: 命令名称
- `params`: 参数对象（可选）
- `timeout`: 超时时间（毫秒，可选，默认使用构造函数配置）

**返回：** 响应数据

##### 业务方法

SDK 封装了以下业务协议方法（详见 [PROTOCOL.md](./PROTOCOL.md)）：

**设备控制：**
- `getBattery(): Promise<{level: number, charging: boolean}>` - 获取电量
- `getSn(): Promise<{sn: string}>` - 获取设备序列号
- `setVolume(volume: number): Promise<void>` - 设置音量（0-100）
- `getVolume(): Promise<{volume: number}>` - 获取音量

**TTS 音色：**
- `setTtsVoice(config): Promise<void>` - 设置 TTS 音色
- `getTtsVoice(): Promise<config>` - 获取 TTS 音色

**设备状态：**
- `getHealth(): Promise<health>` - 获取设备健康状态（CPU、内存、网络等）
- `getNetworkStatus(): Promise<network>` - 获取网络连接状态

**WiFi 管理：**
- `scanWifi(): Promise<{networks}>` - 扫描 WiFi 列表
- `connectWifi(ssid, password): Promise<{status}>` - 连接 WiFi

##### `onEvent(callback: EventCallback): void`

监听事件推送。

```typescript
type EventCallback = (event: string, data: any) => void;
```

##### `onConnectionChange(callback: ConnectionChangeCallback): void`

监听连接状态变化。

```typescript
type ConnectionChangeCallback = (connected: boolean) => void;
```

##### `onError(callback: ErrorCallback): void`

监听错误。

```typescript
type ErrorCallback = (error: Error) => void;
```

##### `destroy(): Promise<void>`

销毁实例，释放资源。

## 🔧 配置说明

### UUID 配置

SDK 使用与 Android 端完全一致的 UUID：

| UUID | 说明 |
|------|------|
| `0000FFE0-0000-1000-8000-00805F9B34FB` | 服务 UUID |
| `0000FFE2-0000-1000-8000-00805F9B34FB` | 写入特征值（小程序 -> Bot） |
| `0000FFE1-0000-1000-8000-00805F9B34FB` | 通知特征值（Bot -> 小程序） |

### 帧协议格式

```
+--------+--------+---------+-----------+--------------+
| Magic  | Ver(1) | Len(4)  | CRC32(4)  | Payload...   |
| 0x4D47 | 0x01   | uint32  | of Payload| (JSON bytes) |
+--------+--------+---------+-----------+--------------+
```

- **Magic**: `0x4D47` ('M' 'G') - 魔数，用于帧同步
- **Ver**: `0x01` - 协议版本号
- **Len**: Payload 长度（Big Endian）
- **CRC32**: Payload 的 CRC32 校验值（Big Endian）
- **Payload**: JSON 编码的业务数据

### JSON 消息格式

#### 请求（小程序 -> Bot）

```json
{
  "id": "uuid-xxx",
  "type": "request",
  "cmd": "命令名",
  "data": { ... }
}
```

#### 响应（Bot -> 小程序）

```json
{
  "id": "uuid-xxx",
  "type": "response",
  "cmd": "命令名",
  "code": 0,
  "msg": "ok",
  "data": { ... }
}
```

#### 事件（Bot -> 小程序）

```json
{
  "type": "event",
  "event": "事件名",
  "data": { ... }
}
```

## 📂 目录结构

```
uniapp-ble-sdk/
├── index.ts                    # 统一导出
├── package.json
├── README.md
├── src/
│   ├── BT24BleClient.ts       # 主类
│   ├── core/
│   │   ├── CRC32.ts           # CRC32 校验算法
│   │   ├── FrameCodec.ts      # 帧编解码器
│   │   └── UniappBleAdapter.ts# uniapp BLE 适配器
│   ├── protocol/
│   │   └── BleProtocol.ts     # JSON 协议
│   ├── config/
│   │   └── BleConfig.ts       # 配置常量
│   └── types/
│       └── index.ts           # TypeScript 类型定义
└── examples/
    └── demo.vue               # 使用示例
```

## 🎯 完整示例

查看 `examples/demo.vue` 获取完整的使用示例。

## 🔍 调试

启用调试日志：

```typescript
const client = new BT24BleClient({ debug: true });
```

日志输出示例：

```
[BT24BleClient] 开始扫描设备...
[BT24BleClient] 扫描完成，发现 2 个设备
[BT24BleClient] 连接设备: xxxx
[BT24BleClient] 连接成功
[BT24BleClient] 发送请求: cmd=test { message: 'Hello' }
[BT24BleClient] 帧封装完成: 135 字节
[BT24BleClient] 分包发送: 2 个包
[BT24BleClient] 发送完成
[BT24BleClient] 接收数据: 120 字节, 缓冲区: 120 字节
[BT24BleClient] 解帧成功: {"type":"response","id":"xxx","code":0,"data":{...}}
```

## ⚠️ 注意事项

1. **权限配置**：确保在 `manifest.json` 中配置蓝牙权限
2. **兼容性**：需要 uniapp 2.0+ 版本
3. **连接状态**：发送请求前确保已连接设备
4. **错误处理**：建议使用 try-catch 包裹所有异步调用
5. **环境兼容**：SDK 已内置 TextEncoder/TextDecoder polyfill，支持所有 uniapp 环境

## 📄 License

MIT
