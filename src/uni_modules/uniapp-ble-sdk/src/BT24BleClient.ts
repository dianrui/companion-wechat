/**
 * BT24 BLE 客户端
 *
 * ============================================================================
 * 说明
 * ============================================================================
 *
 * BT24 蓝牙 SDK 主类，提供完整的蓝牙通信能力：
 * 1. 扫描设备
 * 2. 连接/断开设备
 * 3. 发送请求并接收响应（帧协议 + JSON）
 * 4. 接收事件推送
 * 5. 连接状态监听
 *
 * ============================================================================
 * 使用示例
 * ============================================================================
 *
 * import { BT24BleClient } from '@/libs/uniapp-ble-sdk';
 *
 * const client = new BT24BleClient({ debug: true });
 *
 * // 扫描
 * const devices = await client.scan();
 *
 * // 连接
 * await client.connect(devices[0].deviceId);
 *
 * // 发送请求
 * const response = await client.send('test', { msg: 'hello' });
 *
 * // 监听事件
 * client.onEvent((event, data) => {
 *   console.log('收到事件:', event, data);
 * });
 *
 * // 断开
 * await client.disconnect();
 *
 * ============================================================================
 */

import { UniappBleAdapter } from './core/UniappBleAdapter';
import { FrameCodec } from './core/FrameCodec';
import { BleProtocol, MessageType } from './protocol/BleProtocol';
import { BleConfig } from './config/BleConfig';
import type {
  BT24BleClientOptions,
  ScanOptions,
  BleDevice,
  EventCallback,
  ConnectionChangeCallback,
  ErrorCallback,
} from './types';
import { BleError, BleErrorType } from './types';

/**
 * TextEncoder Polyfill for uniapp
 */
function encodeText(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }

  // Polyfill implementation
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let charCode = text.charCodeAt(i);
    if (charCode < 0x80) {
      bytes.push(charCode);
    } else if (charCode < 0x800) {
      bytes.push(0xC0 | (charCode >> 6));
      bytes.push(0x80 | (charCode & 0x3F));
    } else if (charCode < 0xD800 || charCode >= 0xE000) {
      bytes.push(0xE0 | (charCode >> 12));
      bytes.push(0x80 | ((charCode >> 6) & 0x3F));
      bytes.push(0x80 | (charCode & 0x3F));
    } else {
      i++;
      const low = text.charCodeAt(i);
      const codePoint = 0x10000 + (((charCode & 0x3FF) << 10) | (low & 0x3FF));
      bytes.push(0xF0 | (codePoint >> 18));
      bytes.push(0x80 | ((codePoint >> 12) & 0x3F));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3F));
      bytes.push(0x80 | (codePoint & 0x3F));
    }
  }
  return new Uint8Array(bytes);
}

/**
 * TextDecoder Polyfill for uniapp
 */
function decodeText(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }

  // Polyfill implementation
  let result = '';
  let i = 0;
  while (i < bytes.length) {
    const byte1 = bytes[i++];
    if (byte1 < 0x80) {
      result += String.fromCharCode(byte1);
    } else if ((byte1 & 0xE0) === 0xC0) {
      const byte2 = bytes[i++];
      const charCode = ((byte1 & 0x1F) << 6) | (byte2 & 0x3F);
      result += String.fromCharCode(charCode);
    } else if ((byte1 & 0xF0) === 0xE0) {
      const byte2 = bytes[i++];
      const byte3 = bytes[i++];
      const charCode = ((byte1 & 0x0F) << 12) | ((byte2 & 0x3F) << 6) | (byte3 & 0x3F);
      result += String.fromCharCode(charCode);
    } else if ((byte1 & 0xF8) === 0xF0) {
      const byte2 = bytes[i++];
      const byte3 = bytes[i++];
      const byte4 = bytes[i++];
      let codePoint = ((byte1 & 0x07) << 18) | ((byte2 & 0x3F) << 12) |
                     ((byte3 & 0x3F) << 6) | (byte4 & 0x3F);
      codePoint -= 0x10000;
      result += String.fromCharCode(0xD800 + (codePoint >> 10));
      result += String.fromCharCode(0xDC00 + (codePoint & 0x3FF));
    }
  }
  return result;
}

/**
 * 待处理的请求
 */
interface PendingRequest {
  resolve: (data: any) => void;
  reject: (error: Error) => void;
  timer: number;
}

/**
 * BT24 BLE 客户端
 */
export class BT24BleClient {
  /** uniapp BLE 适配器 */
  private adapter: UniappBleAdapter;

  /** 接收缓冲区（流式解帧） */
  private receiveBuffer: Uint8Array = new Uint8Array(0);

  /** 待处理的请求队列 */
  private pendingRequests = new Map<string, PendingRequest>();

  /** 配置选项 */
  private options: Required<BT24BleClientOptions>;

  /** 事件回调 */
  private onEventCallback?: EventCallback;

  /** 连接状态回调 */
  private onConnectionChangeCallback?: ConnectionChangeCallback;

  /** 错误回调 */
  private onErrorCallback?: ErrorCallback;

  /**
   * 构造函数
   *
   * @param options 配置选项
   */
  constructor(options: BT24BleClientOptions = {}) {
    this.options = {
      namePrefix: options.namePrefix || BleConfig.DEVICE_NAME_PREFIX,
      requestTimeout: options.requestTimeout || BleConfig.REQUEST_TIMEOUT,
      debug: options.debug || false,
    };

    this.adapter = new UniappBleAdapter();
    this.setupListeners();
  }

  // ============================================================================
  // 公开 API
  // ============================================================================

  /**
   * 扫描设备
   *
   * @param options 扫描选项
   * @returns 设备列表
   */
  async scan(options: ScanOptions = {}): Promise<BleDevice[]> {
    this.log('开始扫描设备...');

    const devices = await this.adapter.scan({
      namePrefix: options.namePrefix || this.options.namePrefix,
      timeout: options.timeout || BleConfig.SCAN_TIMEOUT,
      services: [BleConfig.SERVICE_UUID],
    });

    this.log(`扫描完成，发现 ${devices.length} 个设备`);
    return devices;
  }

  /**
   * 连接设备
   *
   * @param deviceId 设备 ID
   */
  async connect(deviceId: string): Promise<void> {
    this.log(`连接设备: ${deviceId}`);

    await this.adapter.connect(deviceId, {
      serviceUUID: BleConfig.SERVICE_UUID,
      writeCharUUID: BleConfig.WRITE_CHAR_UUID,
      notifyCharUUID: BleConfig.NOTIFY_CHAR_UUID,
    });

    this.log('连接成功');
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    this.log('断开连接...');

    // 1. 清理所有待处理的请求
    this.pendingRequests.forEach(({ timer, reject }) => {
      clearTimeout(timer);
      reject(new BleError(BleErrorType.DISCONNECTED, '连接已断开'));
    });
    this.pendingRequests.clear();

    // 2. 清空接收缓冲区
    this.receiveBuffer = new Uint8Array(0);

    // 3. 断开连接
    await this.adapter.disconnect();

    this.log('已断开连接');
  }

  /**
   * 获取已连接的设备
   *
   * @returns 已连接的设备列表（只返回匹配 namePrefix 的设备）
   */
  async getConnectedDevices(): Promise<BleDevice[]> {
    this.log('检测已连接设备...');

    const devices = await this.adapter.getConnectedDevices({
      namePrefix: this.options.namePrefix,
      services: [BleConfig.SERVICE_UUID],
    });

    this.log(`发现 ${devices.length} 个已连接设备`);
    return devices;
  }

  /**
   * 恢复已连接设备的控制
   *
   * 用于小程序启动时，设备已经连接的场景。
   * 会重新发现服务、特征值并订阅通知。
   *
   * @param deviceId 设备 ID
   */
  async resumeConnection(deviceId: string): Promise<void> {
    this.log(`恢复连接: ${deviceId}`);

    // 直接调用 connect，因为设备已连接时 createBLEConnection 会直接成功
    await this.adapter.connect(deviceId, {
      serviceUUID: BleConfig.SERVICE_UUID,
      writeCharUUID: BleConfig.WRITE_CHAR_UUID,
      notifyCharUUID: BleConfig.NOTIFY_CHAR_UUID,
    });

    this.log('恢复连接成功');
  }

  /**
   * 发送请求并等待响应
   *
   * @param cmd 命令名称
   * @param params 参数
   * @param timeout 超时时间（毫秒）
   * @returns 响应数据
   */
  async send(cmd: string, params?: any, timeout?: number): Promise<any> {
    this.log(`发送请求: cmd=${cmd}`, params);

    // 1. 编码 JSON 请求
    const request = BleProtocol.encodeRequest(cmd, params);
    const json = BleProtocol.stringify(request);
    const payload = encodeText(json);

    // 2. 帧封装
    const frame = FrameCodec.encode(payload);
    this.log(`帧封装完成: ${frame.length} 字节`);

    // 3. 分包发送
    await this.sendFrame(frame);

    // 4. 等待响应
    const actualTimeout = timeout || this.options.requestTimeout;
    return this.waitForResponse(request.id, actualTimeout);
  }

  // ============================================================================
  // 业务协议封装
  // ============================================================================

  /**
   * 获取设备电量
   *
   * @returns 电量信息 { level: number, charging: boolean }
   */
  async getBattery(): Promise<{ level: number; charging: boolean }> {
    return this.send('device.battery.get');
  }

  /**
   * 获取设备序列号
   *
   * @returns 设备序列号 { sn: string }
   */
  async getSn(): Promise<{ sn: string }> {
    return this.send('device.sn.get');
  }

  /**
   * 设置设备音量
   *
   * @param volume 音量 0-100
   */
  async setVolume(volume: number): Promise<void> {
    await this.send('device.volume.set', { volume });
  }

  /**
   * 获取设备音量
   *
   * @returns 音量 { volume: number }
   */
  async getVolume(): Promise<{ volume: number }> {
    return this.send('device.volume.get');
  }

  /**
   * 设置 TTS 音色
   *
   * @param config TTS 配置
   */
  async setTtsVoice(config: {
    voiceId: string;
    speed: number;
    pauseDuration: number;
    age: number;
    emotion: number;
  }): Promise<void> {
    await this.send('tts.voice.set', config);
  }

  /**
   * 获取 TTS 音色
   *
   * @returns TTS 配置
   */
  async getTtsVoice(): Promise<{
    voiceId: string;
    speed: number;
    pauseDuration: number;
    age: number;
    emotion: number;
  }> {
    return this.send('tts.voice.get');
  }

  /**
   * 获取设备健康状态
   *
   * @returns 健康状态信息
   */
  async getHealth(): Promise<{
    cpu: {
      total: number;
      average: number;
      cores: Array<{ id: number; usage: number }>;
    };
    memory: number;
    network: {
      status: string;
      latency: number;
    };
    bluetooth: {
      engine: string;
      name: string;
      mac: string;
      status: string;
      connectedDevices: number;
    };
    serial: {
      connected: string[];
      available: string[];
    };
    servo: Array<{
      id: number;
      angle: number;
      speed: number;
    }>;
  }> {
    return this.send('device.health.get');
  }

  /**
   * 获取网络连接状态
   *
   * @returns 网络状态
   */
  async getNetworkStatus(): Promise<{
    connected: boolean;
    ssid: string;
    ip: string;
    rssi: number;
  }> {
    return this.send('network.status.get');
  }

  /**
   * 扫描 WiFi 列表
   *
   * @returns WiFi 列表
   */
  async scanWifi(): Promise<{
    networks: Array<{
      ssid: string;
      rssi: number;
      encrypted: boolean;
    }>;
  }> {
    return this.send('wifi.scan', {}, 180000);  // 3分钟超时
  }

  /**
   * 连接 WiFi
   *
   * @param ssid WiFi 名称
   * @param password WiFi 密码
   * @returns 连接状态
   */
  async connectWifi(
    ssid: string,
    password: string
  ): Promise<{ status: string }> {
    return this.send('wifi.connect', { ssid, password }, 180000);  // 3分钟超时
  }

  /**
   * 检查固件更新
   *
   * @param forceRefresh 是否强制刷新（跳过缓存）
   * @returns 更新信息
   */
  async checkOta(forceRefresh?: boolean): Promise<{
    hasUpdate: boolean;
    latestVersion?: number;
    versionName?: string;
    updateSize?: number;
    releaseDate?: number;
    currentVersion: { name: string; code: number };
  }> {
    return this.send('ota.check', { forceRefresh: forceRefresh || false });
  }

  /**
   * 开始固件更新
   *
   * @returns 更新状态
   */
  async startOta(): Promise<{ status: string }> {
    return this.send('ota.start', {});
  }

  /**
   * 设置蓝牙名称
   *
   * 注意：调用后需要主动断开连接，等待设备重启后重新扫描
   *
   * @param name 新的蓝牙名称（仅支持英文字母和数字，最多20字符）
   * @returns { status: "renaming" }
   */
  async setBluetoothName(name: string): Promise<{ status: string }> {
    return this.send('device.bluetooth.rename', { name }, 10000);
  }

  // ============================================================================
  // 事件监听
  // ============================================================================

  /**
   * 监听事件
   *
   * @param callback 回调函数
   */
  onEvent(callback: EventCallback): void {
    this.onEventCallback = callback;
  }

  /**
   * 监听连接状态变化
   *
   * @param callback 回调函数
   */
  onConnectionChange(callback: ConnectionChangeCallback): void {
    this.onConnectionChangeCallback = callback;
  }

  /**
   * 监听错误
   *
   * @param callback 回调函数
   */
  onError(callback: ErrorCallback): void {
    this.onErrorCallback = callback;
  }

  /**
   * 销毁实例
   */
  async destroy(): Promise<void> {
    await this.disconnect();
    await this.adapter.closeAdapter();
  }

  // ============================================================================
  // 私有方法
  // ============================================================================

  /**
   * 设置监听器
   */
  private setupListeners(): void {
    // 监听数据接收
    this.adapter.onNotify((data) => {
      this.handleReceive(new Uint8Array(data));
    });

    // 监听连接状态
    this.adapter.onConnectionChange((connected) => {
      this.log(`连接状态变化: ${connected}`);
      this.onConnectionChangeCallback?.(connected);

      if (!connected) {
        // 连接断开时清理资源
        this.pendingRequests.forEach(({ timer, reject }) => {
          clearTimeout(timer);
          reject(new BleError(BleErrorType.DISCONNECTED, '连接已断开'));
        });
        this.pendingRequests.clear();
        this.receiveBuffer = new Uint8Array(0);
      }
    });
  }

  /**
   * 分包发送帧数据
   *
   * @param frame 完整帧
   */
  private async sendFrame(frame: Uint8Array): Promise<void> {
    const chunks = this.splitFrame(frame, BleConfig.MTU_SIZE);
    this.log(`分包发送: ${chunks.length} 个包`);

    for (let i = 0; i < chunks.length; i++) {
      await this.adapter.write(chunks[i].buffer);

      // 包之间延迟
      if (i < chunks.length - 1) {
        await this.delay(BleConfig.PACKET_INTERVAL);
      }
    }

    this.log('发送完成');
  }

  /**
   * 将帧拆分为多个包
   *
   * @param frame 完整帧
   * @param chunkSize 每包大小
   * @returns 分包数组
   */
  private splitFrame(frame: Uint8Array, chunkSize: number): Uint8Array[] {
    const chunks: Uint8Array[] = [];

    for (let i = 0; i < frame.length; i += chunkSize) {
      chunks.push(frame.slice(i, i + chunkSize));
    }

    return chunks;
  }

  /**
   * 等待响应
   *
   * @param requestId 请求 ID
   * @param timeout 超时时间
   * @returns 响应数据
   */
  private waitForResponse(requestId: string, timeout: number): Promise<any> {
    return new Promise((resolve, reject) => {
      // 设置超时定时器
      const timer = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new BleError(BleErrorType.TIMEOUT, '请求超时'));
      }, timeout);

      // 保存到待处理队列
      this.pendingRequests.set(requestId, { resolve, reject, timer });
    });
  }

  /**
   * 处理接收到的数据
   *
   * @param chunk 接收到的数据块
   */
  private handleReceive(chunk: Uint8Array): void {
    // 1. 追加到缓冲区
    const newBuffer = new Uint8Array(this.receiveBuffer.length + chunk.length);
    newBuffer.set(this.receiveBuffer, 0);
    newBuffer.set(chunk, this.receiveBuffer.length);
    this.receiveBuffer = newBuffer;

    this.log(`接收数据: ${chunk.length} 字节, 缓冲区: ${this.receiveBuffer.length} 字节`);

    // 2. 循环解帧
    while (this.receiveBuffer.length > 0) {
      const result = FrameCodec.decode(this.receiveBuffer);

      // 记录错误
      if (result.error) {
        this.log(`解帧错误: ${result.error}`);
      }

      // 消费已处理的字节
      if (result.consumed > 0) {
        this.receiveBuffer = this.receiveBuffer.slice(result.consumed);
      }

      // 没有完整帧，等待更多数据
      if (!result.payload) {
        break;
      }

      // 解析 JSON
      const json = decodeText(result.payload);
      this.log(`解帧成功: ${json}`);

      try {
        const message = BleProtocol.parse(json);
        if (message) {
          this.handleMessage(message);
        } else {
          this.log('JSON 解析失败');
        }
      } catch (err) {
        this.log('消息处理异常:', err);
        this.onErrorCallback?.(err as Error);
      }
    }
  }

  /**
   * 处理消息
   *
   * @param message 消息对象
   */
  private handleMessage(message: any): void {
    if (message.type === MessageType.RESPONSE) {
      // 响应消息
      const pending = this.pendingRequests.get(message.id);
      if (pending) {
        clearTimeout(pending.timer);
        this.pendingRequests.delete(message.id);

        if (message.code === 0) {
          pending.resolve(message.data);
        } else {
          pending.reject(new BleError(
            BleErrorType.REQUEST_FAILED,
            message.msg || '请求失败',
            message.code
          ));
        }
      }
    } else if (message.type === MessageType.EVENT) {
      // 事件消息
      this.log(`收到事件: ${message.cmd}`);
      this.onEventCallback?.(message.cmd, message.data);
    }
  }

  /**
   * 延迟
   *
   * @param ms 毫秒
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 日志输出
   */
  private log(...args: any[]): void {
    if (this.options.debug) {
      console.log('[BT24BleClient]', ...args);
    }
  }
}
