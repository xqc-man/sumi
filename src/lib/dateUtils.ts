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
