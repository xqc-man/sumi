function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toLocalDateStr(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function getTodayStr(now: Date = new Date()): string {
  return toLocalDateStr(now)
}

export function getTomorrowStr(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return toLocalDateStr(d)
}

export function getThisWeekendStr(now: Date = new Date()): string {
  const day = now.getDay() // 0 Sun .. 6 Sat
  if (day === 6 || day === 0) {
    return toLocalDateStr(now)
  }
  const daysUntilSaturday = 6 - day
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilSaturday)
  return toLocalDateStr(d)
}

export function getNextMondayStr(now: Date = new Date()): string {
  const day = now.getDay()
  const daysUntilMonday = day === 0 ? 1 : 8 - day
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilMonday)
  return toLocalDateStr(d)
}

export function getQuickDatePresets(
  now: Date = new Date()
): { label: string; value: string }[] {
  const today = getTodayStr(now)
  const tomorrow = getTomorrowStr(now)
  const day = now.getDay() // 0 Sun .. 6 Sat

  let third: { label: string; value: string }
  if (day === 5 || day === 6) {
    // Fri or Sat: tomorrow is already weekend, offer next Monday
    third = { label: '下周一', value: getNextMondayStr(now) }
  } else if (day === 0) {
    // Sun: tomorrow is Monday, offer upcoming Saturday (+6 days)
    const sat = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6)
    third = { label: '周六', value: toLocalDateStr(sat) }
  } else {
    // Mon..Thu: upcoming Saturday (+2..+5 days)
    third = { label: '本周末', value: getThisWeekendStr(now) }
  }

  return [
    { label: '今天', value: today },
    { label: '明天', value: tomorrow },
    third,
  ]
}

export interface DueDisplay {
  text: string
  isOverdue: boolean
}

export function formatDueDisplay(
  dueDate?: string,
  dueTime?: string,
  completed = false,
  now: Date = new Date()
): DueDisplay | null {
  if (!dueDate) return null

  const today = getTodayStr(now)
  const tomorrow = getTomorrowStr(now)
  const yesterdayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const yesterday = toLocalDateStr(yesterdayDate)

  let datePart = dueDate
  if (dueDate === today) {
    datePart = '今天'
  } else if (dueDate === tomorrow) {
    datePart = '明天'
  } else if (dueDate === yesterday) {
    datePart = '昨天'
  } else {
    const [y, m, d] = dueDate.split('-').map(Number)
    if (y && m && d) {
      datePart = y === now.getFullYear() ? `${m}/${d}` : `${y}/${m}/${d}`
    }
  }

  const text = dueTime ? `${datePart} ${dueTime}` : datePart

  let isOverdue = false
  if (!completed) {
    if (dueTime) {
      const currentHm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`
      isOverdue = dueDate < today || (dueDate === today && dueTime < currentHm)
    } else {
      isOverdue = dueDate < today
    }
  }

  return { text, isOverdue }
}

export const TRASH_RETENTION_DAYS = 30
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000

export function getRemainingTrashDays(deletedAt: number, nowMs: number = Date.now()): number {
  const remainingMs = deletedAt + TRASH_RETENTION_MS - nowMs
  if (remainingMs <= 0) return 0
  return Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)))
}

export function formatTimestamp(ts: number, now: Date = new Date()): string {
  const d = new Date(ts)
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  if (toLocalDateStr(d) === toLocalDateStr(now)) {
    return hm
  }
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}/${d.getDate()} ${hm}`
  }
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}
