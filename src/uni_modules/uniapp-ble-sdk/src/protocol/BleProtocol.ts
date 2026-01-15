/**
 * BLE JSON 通信协议
 *
 * ============================================================================
 * 说明
 * ============================================================================
 *
 * 实现与 Android 端 BleProtocol.kt 完全一致的 JSON 消息格式。
 *
 * 消息类型：
 * - request: 请求（小程序 -> Bot）
 * - response: 响应（Bot -> 小程序）
 * - event: 事件（Bot -> 小程序，主动推送）
 *
 * ============================================================================
 * 消息格式
 * ============================================================================
 *
 * 请求：
 * {
 *   "id": "uuid-xxx",
 *   "type": "request",
 *   "cmd": "命令名",
 *   "data": { ... }
 * }
 *
 * 响应：
 * {
 *   "id": "uuid-xxx",
 *   "type": "response",
 *   "cmd": "命令名",
 *   "code": 0,
 *   "msg": "ok",
 *   "data": { ... }
 * }
 *
 * 事件：
 * {
 *   "type": "event",
 *   "event": "事件名",
 *   "data": { ... }
 * }
 *
 * ============================================================================
 */

/**
 * 消息类型
 */
export enum MessageType {
  REQUEST = 'request',
  RESPONSE = 'response',
  EVENT = 'event',
}

/**
 * 请求消息
 */
export interface BleRequest {
  id: string;
  type: MessageType.REQUEST;
  cmd: string;
  data?: any;
}

/**
 * 响应消息
 */
export interface BleResponse {
  id: string;
  type: MessageType.RESPONSE;
  cmd: string;
  code: number;
  msg: string;
  data?: any;
}

/**
 * 事件消息
 */
export interface BleEvent {
  type: MessageType.EVENT;
  event: string;
  data?: any;
}

/**
 * 通用消息
 */
export type BleMessage = BleRequest | BleResponse | BleEvent;

/**
 * BLE 协议工具
 */
export class BleProtocol {
  /**
   * 生成唯一 ID（UUID v4）
   */
  static generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * 编码请求消息
   *
   * @param cmd 命令名称
   * @param params 请求数据
   * @returns 请求对象
   */
  static encodeRequest(cmd: string, params?: any): BleRequest {
    return {
      id: this.generateId(),
      type: MessageType.REQUEST,
      cmd,
      data: params,
    };
  }

  /**
   * 解析 JSON 字符串为消息对象
   *
   * @param json JSON 字符串
   * @returns 消息对象，解析失败返回 null
   */
  static parse(json: string): BleMessage | null {
    try {
      const obj = JSON.parse(json);

      // 基本验证
      if (!obj || typeof obj !== 'object' || !obj.type) {
        return null;
      }

      // 类型检查
      if (
        obj.type !== MessageType.REQUEST &&
        obj.type !== MessageType.RESPONSE &&
        obj.type !== MessageType.EVENT
      ) {
        return null;
      }

      return obj as BleMessage;
    } catch (err) {
      return null;
    }
  }

  /**
   * 将消息对象转为 JSON 字符串
   *
   * @param message 消息对象
   * @returns JSON 字符串
   */
  static stringify(message: BleMessage): string {
    return JSON.stringify(message);
  }
}
