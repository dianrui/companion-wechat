/**
 * CRC32 校验算法
 *
 * ============================================================================
 * 说明
 * ============================================================================
 *
 * 实现标准 CRC32 算法，与 Java java.util.zip.CRC32 完全兼容。
 * 用于 BT24 蓝牙帧协议的数据完整性校验。
 *
 * 算法参数：
 * - 多项式: 0xEDB88320 (IEEE 802.3)
 * - 初始值: 0xFFFFFFFF
 * - 最终异或: 0xFFFFFFFF
 * - 输入反转: 是
 * - 输出反转: 是
 *
 * ============================================================================
 * 使用示例
 * ============================================================================
 *
 * import { CRC32 } from './CRC32';
 *
 * const data = new Uint8Array([0x01, 0x02, 0x03]);
 * const crc = CRC32.calculate(data);
 * console.log('CRC32:', crc.toString(16));
 *
 * ============================================================================
 */

export class CRC32 {
  /**
   * CRC32 查找表（预计算，加速运算）
   */
  private static readonly TABLE: Uint32Array = CRC32.makeTable();

  /**
   * 生成 CRC32 查找表
   */
  private static makeTable(): Uint32Array {
    const table = new Uint32Array(256);

    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        // 如果最低位为 1，右移后与多项式异或
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c;
    }

    return table;
  }

  /**
   * 计算数据的 CRC32 值
   *
   * @param data 要计算的数据
   * @returns CRC32 值（无符号 32 位整数）
   */
  static calculate(data: Uint8Array): number {
    let crc = 0xFFFFFFFF; // 初始值

    for (let i = 0; i < data.length; i++) {
      const byte = data[i];
      const index = (crc ^ byte) & 0xFF;
      crc = (crc >>> 8) ^ this.TABLE[index];
    }

    // 最终异或并转为无符号 32 位整数
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  /**
   * 增量计算 CRC32（用于流式计算）
   *
   * @param data 要计算的数据
   * @param previousCrc 上一次的 CRC 值（默认为初始值）
   * @returns 新的 CRC32 值
   */
  static update(data: Uint8Array, previousCrc: number = 0xFFFFFFFF): number {
    let crc = previousCrc;

    for (let i = 0; i < data.length; i++) {
      const byte = data[i];
      const index = (crc ^ byte) & 0xFF;
      crc = (crc >>> 8) ^ this.TABLE[index];
    }

    return crc >>> 0;
  }

  /**
   * 完成增量计算（应用最终异或）
   *
   * @param crc 增量计算的 CRC 值
   * @returns 最终 CRC32 值
   */
  static finalize(crc: number): number {
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
}
