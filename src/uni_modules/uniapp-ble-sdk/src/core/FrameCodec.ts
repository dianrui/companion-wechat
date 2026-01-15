/**
 * BT24 蓝牙帧编解码器
 *
 * ============================================================================
 * 帧协议说明
 * ============================================================================
 *
 * 本模块实现与 Android 端 BluetoothProtocolAdapter 完全一致的帧协议。
 *
 * 帧格式（Big Endian）：
 * +--------+--------+---------+-----------+--------------+
 * | Magic  | Ver(1) | Len(4)  | CRC32(4)  | Payload...   |
 * | 0x4D47 | 0x01   | uint32  | of Payload| (JSON bytes) |
 * +--------+--------+---------+-----------+--------------+
 *
 * - Magic: 0x4D47 ('M' 'G') - 魔数，用于帧同步
 * - Ver: 0x01 - 协议版本号
 * - Len: Payload 长度（不含帧头和 CRC），网络字节序（Big Endian）
 * - CRC32: Payload 的 CRC32 校验值
 * - Payload: 业务数据（JSON 编码的字节）
 *
 * ============================================================================
 * 解码策略
 * ============================================================================
 *
 * 支持流式解析，处理粘包/半包场景：
 * 1. 查找魔数 (0x4D47)
 * 2. 验证版本号 (0x01)
 * 3. 读取并验证长度
 * 4. 等待完整数据
 * 5. 校验 CRC32
 * 6. 提取 Payload
 *
 * ============================================================================
 */

import { CRC32 } from './CRC32';

/**
 * 解码结果
 */
export interface DecodeResult {
  /** 解析出的 Payload（null 表示数据不完整或解析失败） */
  payload: Uint8Array | null;
  /** 已消费的字节数（应从缓冲区移除） */
  consumed: number;
  /** 错误信息（可选） */
  error?: string;
}

/**
 * 帧编解码器
 */
export class FrameCodec {
  /** 魔数：'M' 'G' */
  static readonly MAGIC = 0x4D47;

  /** 协议版本 */
  static readonly VERSION = 0x01;

  /** 帧头大小：Magic(2) + Ver(1) + Len(4) + CRC(4) = 11 字节 */
  static readonly HEADER_SIZE = 11;

  /** Payload 最大长度（64KB） */
  static readonly MAX_PAYLOAD_SIZE = 64 * 1024;

  /**
   * 编码：Payload -> 完整帧
   *
   * @param payload 要发送的业务数据
   * @returns 完整帧数据
   */
  static encode(payload: Uint8Array): Uint8Array {
    // 1. 计算 CRC32
    const crc32 = CRC32.calculate(payload);

    // 2. 创建帧缓冲区
    const frameSize = this.HEADER_SIZE + payload.length;
    const frame = new Uint8Array(frameSize);
    const view = new DataView(frame.buffer);

    // 3. 写入魔数（Big Endian）
    view.setUint16(0, this.MAGIC, false);

    // 4. 写入版本
    view.setUint8(2, this.VERSION);

    // 5. 写入长度（Big Endian）
    view.setUint32(3, payload.length, false);

    // 6. 写入 CRC32（Big Endian）
    view.setUint32(7, crc32, false);

    // 7. 写入 Payload
    frame.set(payload, this.HEADER_SIZE);

    return frame;
  }

  /**
   * 解码：字节流 -> Payload（流式解析）
   *
   * @param buffer 接收缓冲区
   * @returns 解码结果
   */
  static decode(buffer: Uint8Array): DecodeResult {
    // 1. 查找魔数
    const magicIndex = this.findMagic(buffer);

    if (magicIndex === -1) {
      // 未找到魔数：保留最后 64 字节（防止魔数被截断），其余丢弃
      const keepSize = Math.min(buffer.length, 64);
      const consumed = buffer.length - keepSize;
      return { payload: null, consumed };
    }

    // 魔数之前的数据是噪声，丢弃
    if (magicIndex > 0) {
      return { payload: null, consumed: magicIndex };
    }

    // 2. 检查帧头是否完整（需要 11 字节）
    if (buffer.length < this.HEADER_SIZE) {
      return { payload: null, consumed: 0 }; // 等待更多数据
    }

    const view = new DataView(buffer.buffer, buffer.byteOffset);

    // 3. 验证版本号
    const version = view.getUint8(2);
    if (version !== this.VERSION) {
      // 版本不匹配，丢弃魔数第一字节，重新查找
      return {
        payload: null,
        consumed: 1,
        error: `版本号不匹配: expected=${this.VERSION}, actual=${version}`,
      };
    }

    // 4. 读取并验证长度
    const payloadLen = view.getUint32(3, false); // Big Endian
    if (payloadLen < 0 || payloadLen > this.MAX_PAYLOAD_SIZE) {
      // 长度超限，丢弃魔数第一字节，重新查找
      return {
        payload: null,
        consumed: 1,
        error: `Payload 长度超限: ${payloadLen} (max=${this.MAX_PAYLOAD_SIZE})`,
      };
    }

    // 5. 检查数据是否完整
    const totalLen = this.HEADER_SIZE + payloadLen;
    if (buffer.length < totalLen) {
      return { payload: null, consumed: 0 }; // 等待更多数据
    }

    // 6. 读取 CRC32
    const crcExpected = view.getUint32(7, false); // Big Endian

    // 7. 提取 Payload
    const payload = buffer.slice(this.HEADER_SIZE, totalLen);

    // 8. 校验 CRC32
    const crcActual = CRC32.calculate(payload);
    if (crcActual !== crcExpected) {
      // CRC 校验失败，丢弃魔数第一字节，重新查找
      return {
        payload: null,
        consumed: 1,
        error: `CRC32 校验失败: expected=0x${crcExpected.toString(16)}, actual=0x${crcActual.toString(16)}`,
      };
    }

    // 9. 解析成功
    return {
      payload,
      consumed: totalLen,
    };
  }

  /**
   * 查找魔数在缓冲区中的位置
   *
   * @param buffer 缓冲区
   * @returns 魔数的索引位置，未找到返回 -1
   */
  private static findMagic(buffer: Uint8Array): number {
    for (let i = 0; i < buffer.length - 1; i++) {
      if (buffer[i] === 0x4D && buffer[i + 1] === 0x47) {
        return i;
      }
    }
    return -1;
  }
}
