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
