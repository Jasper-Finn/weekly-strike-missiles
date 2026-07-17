// 默认分类图标映射（前端使用，方便自定义分类时选择图标）
export const ICON_OPTIONS = [
  '🍜', '🚗', '🛒', '🏠', '🎮', '💊', '📚', '📱', '🎁', '💰', '📦',
  '☕', '🍺', '🎬', '✈️', '🏥', '💻', '👕', '🐱', '💇', '📦',
  '🎂', '🎵', '🏋️', '📖', '🔧', '💡', '🌍', '🎓', '💝', '🏦',
]

// 工具：把 Date 转成本地日期字符串 YYYY-MM-DD（避免 toISOString 的 UTC 偏移问题）
function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function getDateRangeForWeek(): { startDate: string; endDate: string } {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1 // 周一开始
  const monday = new Date(now)
  monday.setDate(now.getDate() - diff)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return {
    startDate: toLocalDateStr(monday),
    endDate: toLocalDateStr(sunday),
  }
}

export function getDateRangeForMonth(): { startDate: string; endDate: string } {
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return {
    startDate: toLocalDateStr(firstDay),
    endDate: toLocalDateStr(lastDay),
  }
}

export function formatAmount(amount: number): string {
  return `¥${amount.toFixed(2)}`
}

export function formatDate(dateStr: string): string {
  // 用本地时间解析避免 UTC 偏移问题
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  return `${date.getMonth() + 1}月${date.getDate()}日 周${weekDays[date.getDay()]}`
}
