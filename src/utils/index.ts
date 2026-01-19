/**
 * 获取当前页面路径
 * @returns 当前页面路径
 */
export function getCurrentPath() {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  return currentPage.route || ''
}

export function formatDate(ts?: number | null): string {
  if (!ts)
    return '-'
  const date = new Date(ts * 1000) // 秒 → 毫秒
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDateTime(input: string): string {
  // 1️⃣ ISO 格式：2026-01-03T14:38:24
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(input)) {
    return input.replace('T', ' ')
  }

  // 2️⃣ 纯数字：时间戳（秒 / 毫秒）
  if (/^\d+$/.test(input)) {
    let t = Number(input)
    if (input.length === 10) {
      t *= 1000
    }

    const d = new Date(t)
    if (Number.isNaN(d.getTime()))
      return '-'

    const pad = (n: number) => n.toString().padStart(2, '0')

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} \
${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  }

  // 3️⃣ 兜底
  return input
}

/**
 * Parse API time fields to epoch milliseconds.
 *
 * Notes:
 * - Backend may return `lastOnlineAt` as an ISO string in UTC (e.g. "2026-01-19T12:34:56Z"
 *   or "2026-01-19T12:34:56+00:00").
 * - Some endpoints may return plain numeric timestamps (seconds or milliseconds).
 * - If an ISO string has no timezone suffix, treat it as UTC (append "Z") to avoid local-time drift.
 */
export function parseApiTimeToMs(input?: string | number | null): number | null {
  if (input == null) return null

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null
    // Heuristic: seconds are ~1e9, millis are ~1e12+ (2020+).
    return input < 1e12 ? input * 1000 : input
  }

  const raw = String(input).trim()
  if (!raw) return null

  // Numeric string timestamp (seconds or ms)
  if (/^\d+$/.test(raw)) {
    const n = Number(raw)
    if (!Number.isFinite(n)) return null
    return raw.length <= 10 ? n * 1000 : n
  }

  // Normalize common "YYYY-MM-DD HH:mm:ss" into ISO.
  let iso = raw
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}/.test(iso)) {
    iso = iso.replace(/\s+/, 'T')
  }

  // If no timezone is present, treat it as UTC.
  const hasTz = /([zZ]|[+-]\d{2}:\d{2}|[+-]\d{2}\d{2}|[+-]\d{2})$/.test(iso)
  const isBareIso =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(iso)
  if (isBareIso && !hasTz) iso = `${iso}Z`

  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/**
 * `lastOnlineAt` compatibility:
 *
 * Backend returns seconds that represent a UTC+0 wall-clock time but without timezone context,
 * causing an 8-hour drift when compared with `Date.now()` on UTC+8 devices.
 *
 * Fix: shift by the current local timezone offset.
 *
 * Example (UTC+8):
 * - backend: 1768779363
 * - local offset: +28800
 * - corrected: 1768808163
 */
export function parseLastOnlineAtToMs(input?: string | number | null): number | null {
  if (input == null) return null

  const raw = typeof input === 'string' ? input.trim() : input
  const isNumericSeconds =
    (typeof raw === 'string' && /^\d+$/.test(raw) && raw.length <= 10)
    || (typeof raw === 'number' && Number.isFinite(raw) && raw < 1e12)

  if (!isNumericSeconds) return parseApiTimeToMs(input)

  const seconds = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(seconds)) return null
  const tzOffsetSeconds = -new Date().getTimezoneOffset() * 60
  return (seconds + tzOffsetSeconds) * 1000
}
