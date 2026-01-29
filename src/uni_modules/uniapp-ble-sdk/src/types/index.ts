/**
 * TypeScript 类型定义
 *
 * ============================================================================
 * 说明
 * ============================================================================
 *
 * 定义 SDK 使用的所有 TypeScript 类型。
 *
 * ============================================================================
 */

/**
 * SDK 选项
 */
export interface BT24BleClientOptions {
  /** 设备名前缀（默认 "PanBot"） */
  namePrefix?: string;
  /** 请求超时（毫秒，默认 5000） */
  requestTimeout?: number;
  /** 是否启用调试日志（默认 false） */
  debug?: boolean;
}

/**
 * 扫描选项
 */
export interface ScanOptions {
  /** 设备名前缀 */
  namePrefix?: string;
  /** 扫描超时（毫秒） */
  timeout?: number;
}

/**
 * BLE 设备信息
 */
export interface BleDevice {
  /** 设备 ID */
  deviceId: string;
  /** 设备名称 */
  name: string;
  /** 信号强度 */
  RSSI: number;
}

/**
 * 事件回调
 */
export type EventCallback = (event: string, data: any) => void;

/**
 * 连接状态回调
 */
export type ConnectionChangeCallback = (connected: boolean) => void;

/**
 * 错误回调
 */
export type ErrorCallback = (error: Error) => void;

/**
 * BLE 错误类型
 */
export enum BleErrorType {
  /** 请求超时 */
  TIMEOUT = 'TIMEOUT',
  /** 连接断开 */
  DISCONNECTED = 'DISCONNECTED',
  /** 请求失败 */
  REQUEST_FAILED = 'REQUEST_FAILED',
  /** 其他错误 */
  UNKNOWN = 'UNKNOWN',
}

/**
 * BLE 错误
 */
export class BleError extends Error {
  /** 错误类型 */
  public readonly type: BleErrorType;
  /** 错误代码（仅用于 REQUEST_FAILED） */
  public readonly code?: number;

  constructor(type: BleErrorType, message: string, code?: number) {
    super(message);
    this.type = type;
    this.code = code;
    this.name = 'BleError';
  }

  /**
   * 判断是否为超时错误
   */
  isTimeout(): boolean {
    return this.type === BleErrorType.TIMEOUT;
  }

  /**
   * 判断是否为连接断开错误
   */
  isDisconnected(): boolean {
    return this.type === BleErrorType.DISCONNECTED;
  }

  /**
   * 判断是否为请求失败错误
   */
  isRequestFailed(): boolean {
    return this.type === BleErrorType.REQUEST_FAILED;
  }
}

/**
 * OTA 检查响应
 */
export interface OtaCheckResponse {
  /** 是否有更新 */
  hasUpdate: boolean;
  /** 最新版本号 */
  latestVersion?: number;
  /** 版本名称 */
  versionName?: string;
  /** 更新大小（字节） */
  updateSize?: number;
  /** 发布日期（时间戳） */
  releaseDate?: number;
  /** 当前版本信息 */
  currentVersion: {
    /** 版本名称 */
    name: string;
    /** 版本号 */
    code: number;
  };
}

/**
 * OTA 进度事件
 */
export interface OtaProgressEvent {
  /** 阶段: checking | downloading | installing | complete | error */
  phase: 'checking' | 'downloading' | 'installing' | 'complete' | 'error';
  /** 进度: 0-100 */
  progress: number;
  /** 状态消息 */
  message: string;
  /** 错误信息（仅 error 阶段） */
  error?: string;
}
