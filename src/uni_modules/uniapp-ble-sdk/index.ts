/**
 * BT24 蓝牙 SDK for uniapp
 *
 * ============================================================================
 * 统一导出
 * ============================================================================
 *
 * 导出所有公开 API、类型和工具。
 *
 * ============================================================================
 */

// 主类
export { BT24BleClient } from './src/BT24BleClient';

// 配置
export { BleConfig } from './src/config/BleConfig';

// 协议工具（高级用法）
export { BleProtocol, MessageType } from './src/protocol/BleProtocol';
export type { BleRequest, BleResponse, BleEvent, BleMessage } from './src/protocol/BleProtocol';

// 类型
export type {
  BT24BleClientOptions,
  ScanOptions,
  BleDevice,
  EventCallback,
  ConnectionChangeCallback,
  ErrorCallback,
} from './src/types';

// 错误类型
export { BleError, BleErrorType } from './src/types';
