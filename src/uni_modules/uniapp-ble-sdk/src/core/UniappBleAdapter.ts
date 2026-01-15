/**
 * uniapp BLE API 适配器
 *
 * ============================================================================
 * 说明
 * ============================================================================
 *
 * 封装 uniapp 的 BLE API（uni.xxx），提供统一、易用的接口。
 * 支持微信小程序、支付宝小程序、App 等多端。
 *
 * 核心功能：
 * 1. 扫描设备
 * 2. 连接设备（含服务发现、特征值配置）
 * 3. 断开连接
 * 4. 发送数据
 * 5. 接收数据监听
 * 6. 连接状态监听
 *
 * ============================================================================
 */

/**
 * BLE 设备信息
 */
export interface BleDevice {
  deviceId: string;
  name: string;
  RSSI: number;
}

/**
 * 扫描选项
 */
export interface ScanOptions {
  /** 设备名前缀过滤 */
  namePrefix?: string;
  /** 扫描超时（毫秒） */
  timeout?: number;
  /** 服务 UUID 过滤 */
  services?: string[];
}

/**
 * 连接配置
 */
export interface ConnectConfig {
  /** 服务 UUID */
  serviceUUID: string;
  /** 写入特征值 UUID */
  writeCharUUID: string;
  /** 通知特征值 UUID */
  notifyCharUUID: string;
}

/**
 * uniapp BLE 适配器
 */
export class UniappBleAdapter {
  private deviceId: string | null = null;
  private serviceId: string | null = null;
  private writeCharId: string | null = null;
  private notifyCharId: string | null = null;

  /**
   * 扫描设备
   *
   * @param options 扫描选项
   * @returns 设备列表
   */
  async scan(options: ScanOptions = {}): Promise<BleDevice[]> {
    // 1. 初始化蓝牙适配器
    await this.openAdapter();

    return new Promise((resolve, reject) => {
      const devices = new Map<string, BleDevice>();
      const timeout = options.timeout || 10000;

      // 2. 开始扫描
      uni.startBluetoothDevicesDiscovery({
        services: options.services,
        allowDuplicatesKey: true,
        success: () => {
          // 3. 监听发现设备
          uni.onBluetoothDeviceFound((res: any) => {
            res.devices.forEach((device: any) => {
              // 过滤无名称设备
              if (!device.name && !device.localName) {
                return;
              }

              const name = device.name || device.localName;

              // 设备名前缀过滤
              if (options.namePrefix && !name.startsWith(options.namePrefix)) {
                return;
              }

              // 存储设备（去重）
              devices.set(device.deviceId, {
                deviceId: device.deviceId,
                name: name,
                RSSI: device.RSSI || 0,
              });
            });
          });

          // 4. 定时停止扫描
          setTimeout(() => {
            uni.stopBluetoothDevicesDiscovery({
              success: () => {
                resolve(Array.from(devices.values()));
              },
              fail: () => {
                resolve(Array.from(devices.values()));
              },
            });
          }, timeout);
        },
        fail: reject,
      });
    });
  }

  /**
   * 获取已连接的设备
   *
   * @param options 查询选项
   * @returns 已连接的设备列表
   */
  async getConnectedDevices(options: ScanOptions = {}): Promise<BleDevice[]> {
    // 1. 初始化蓝牙适配器
    await this.openAdapter();

    // 2. 查询已连接设备
    return new Promise((resolve, reject) => {
      uni.getConnectedBluetoothDevices({
        services: options.services,
        success: (res: any) => {
          const devices: BleDevice[] = [];

          res.devices.forEach((device: any) => {
            // 过滤无名称设备
            if (!device.name) {
              return;
            }

            // 设备名前缀过滤
            if (options.namePrefix && !device.name.startsWith(options.namePrefix)) {
              return;
            }

            devices.push({
              deviceId: device.deviceId,
              name: device.name,
              RSSI: 0, // 已连接设备没有 RSSI
            });
          });

          resolve(devices);
        },
        fail: reject,
      });
    });
  }

  /**
   * 连接设备
   *
   * @param deviceId 设备 ID
   * @param config 连接配置
   */
  async connect(deviceId: string, config: ConnectConfig): Promise<void> {
    // 1. 创建连接
    await new Promise<void>((resolve, reject) => {
      uni.createBLEConnection({
        deviceId,
        success: () => resolve(),
        fail: reject,
      });
    });

    this.deviceId = deviceId;

    // 2. 获取服务列表
    const services = await this.getServices(deviceId);

    // 3. 查找目标服务
    const targetService = services.find(
      (s) => s.uuid.toUpperCase() === config.serviceUUID.toUpperCase()
    );

    if (!targetService) {
      throw new Error(`未找到服务: ${config.serviceUUID}`);
    }

    this.serviceId = targetService.uuid;

    // 4. 获取特征值列表
    const chars = await this.getCharacteristics(deviceId, this.serviceId);

    // 5. 查找写入特征值
    const writeChar = chars.find(
      (c) => c.uuid.toUpperCase() === config.writeCharUUID.toUpperCase()
    );

    if (!writeChar) {
      throw new Error(`未找到写入特征值: ${config.writeCharUUID}`);
    }

    this.writeCharId = writeChar.uuid;

    // 6. 查找通知特征值
    const notifyChar = chars.find(
      (c) => c.uuid.toUpperCase() === config.notifyCharUUID.toUpperCase()
    );

    if (!notifyChar) {
      throw new Error(`未找到通知特征值: ${config.notifyCharUUID}`);
    }

    this.notifyCharId = notifyChar.uuid;

    // 7. 启用通知
    await this.enableNotify(deviceId, this.serviceId, this.notifyCharId);
  }

  /**
   * 发送数据
   *
   * @param data 要发送的数据
   */
  async write(data: ArrayBuffer): Promise<void> {
    if (!this.deviceId || !this.serviceId || !this.writeCharId) {
      throw new Error('设备未连接');
    }

    return new Promise((resolve, reject) => {
      uni.writeBLECharacteristicValue({
        deviceId: this.deviceId!,
        serviceId: this.serviceId!,
        characteristicId: this.writeCharId!,
        value: data,
        success: () => resolve(),
        fail: reject,
      });
    });
  }

  /**
   * 监听数据接收
   *
   * @param callback 回调函数
   */
  onNotify(callback: (data: ArrayBuffer) => void): void {
    uni.onBLECharacteristicValueChange((res: any) => {
      // 只处理当前设备的通知特征值
      if (
        res.deviceId === this.deviceId &&
        res.characteristicId === this.notifyCharId
      ) {
        callback(res.value);
      }
    });
  }

  /**
   * 监听连接状态变化
   *
   * @param callback 回调函数
   */
  onConnectionChange(callback: (connected: boolean) => void): void {
    uni.onBLEConnectionStateChange((res: any) => {
      // 只处理当前设备的连接状态
      if (res.deviceId === this.deviceId) {
        callback(res.connected);
      }
    });
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    if (!this.deviceId) {
      return;
    }

    return new Promise((resolve) => {
      uni.closeBLEConnection({
        deviceId: this.deviceId!,
        complete: () => {
          this.deviceId = null;
          this.serviceId = null;
          this.writeCharId = null;
          this.notifyCharId = null;
          resolve();
        },
      });
    });
  }

  /**
   * 关闭蓝牙适配器
   */
  async closeAdapter(): Promise<void> {
    return new Promise((resolve) => {
      uni.closeBluetoothAdapter({
        complete: () => resolve(),
      });
    });
  }

  // ============================================================================
  // 私有方法
  // ============================================================================

  /**
   * 初始化蓝牙适配器
   */
  private async openAdapter(): Promise<void> {
    return new Promise((resolve, reject) => {
      uni.openBluetoothAdapter({
        success: () => resolve(),
        fail: reject,
      });
    });
  }

  /**
   * 获取设备服务列表
   */
  private async getServices(deviceId: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      uni.getBLEDeviceServices({
        deviceId,
        success: (res: any) => resolve(res.services || []),
        fail: reject,
      });
    });
  }

  /**
   * 获取服务的特征值列表
   */
  private async getCharacteristics(
    deviceId: string,
    serviceId: string
  ): Promise<any[]> {
    return new Promise((resolve, reject) => {
      uni.getBLEDeviceCharacteristics({
        deviceId,
        serviceId,
        success: (res: any) => resolve(res.characteristics || []),
        fail: reject,
      });
    });
  }

  /**
   * 启用通知
   */
  private async enableNotify(
    deviceId: string,
    serviceId: string,
    characteristicId: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      uni.notifyBLECharacteristicValueChange({
        deviceId,
        serviceId,
        characteristicId,
        state: true,
        success: () => resolve(),
        fail: reject,
      });
    });
  }
}
