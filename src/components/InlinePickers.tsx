import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { toLocalDateStr } from '../lib/dateUtils'

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/* ==================== Inline Custom Time Picker ==================== */

interface InlineTimePickerProps {
  value?: string // HH:mm
  onSelect: (time: string) => void
}

const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i))
const MINUTE_STEPS = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']

export function InlineTimePicker({ value, onSelect }: InlineTimePickerProps) {
  const initialParts = value && /^\d{2}:\d{2}$/.test(value) ? value.split(':') : ['09', '00']
  const [hourStr, setHourStr] = useState(initialParts[0])
  const [minStr, setMinStr] = useState(initialParts[1])
  const minInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (value && /^\d{2}:\d{2}$/.test(value)) {
      const [h, m] = value.split(':')
      setHourStr(h)
      setMinStr(m)
    }
  }, [value])

  const commitTime = (rawH: string, rawM: string) => {
    const hNum = Math.min(23, Math.max(0, Number.parseInt(rawH || '0', 10) || 0))
    const mNum = Math.min(59, Math.max(0, Number.parseInt(rawM || '0', 10) || 0))
    const nextH = pad2(hNum)
    const nextM = pad2(mNum)
    setHourStr(nextH)
    setMinStr(nextM)
    onSelect(`${nextH}:${nextM}`)
  }

  return (
    <div
      className="mt-2 rounded-[12px] p-3"
      style={{ backgroundColor: 'var(--bg-subtle)' }}
    >
      {/* Direct HH : MM input + apply */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            inputMode="numeric"
            aria-label="小时"
            maxLength={2}
            value={hourStr}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 2)
              setHourStr(digits)
              if (digits.length === 2) {
                const clamped = pad2(Math.min(23, Number.parseInt(digits, 10)))
                setHourStr(clamped)
                onSelect(`${clamped}:${pad2(Math.min(59, Number.parseInt(minStr || '0', 10) || 0))}`)
                minInputRef.current?.focus()
                minInputRef.current?.select()
              }
            }}
            onBlur={() => commitTime(hourStr, minStr)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commitTime(hourStr, minStr)
              }
            }}
            className="w-12 rounded-[8px] py-1.5 text-center tabular type-t2 font-semibold outline-none"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          />
          <span className="tabular type-t2 font-semibold">:</span>
          <input
            ref={minInputRef}
            type="text"
            inputMode="numeric"
            aria-label="分钟"
            maxLength={2}
            value={minStr}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 2)
              setMinStr(digits)
              if (digits.length === 2) {
                const clampedM = pad2(Math.min(59, Number.parseInt(digits, 10)))
                const clampedH = pad2(Math.min(23, Number.parseInt(hourStr || '0', 10) || 0))
                setMinStr(clampedM)
                onSelect(`${clampedH}:${clampedM}`)
              }
            }}
            onBlur={() => commitTime(hourStr, minStr)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commitTime(hourStr, minStr)
              }
            }}
            className="w-12 rounded-[8px] py-1.5 text-center tabular type-t2 font-semibold outline-none"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          />
        </div>

        <button
          type="button"
          onClick={() => commitTime(hourStr, minStr)}
          className="pressable rounded-[8px] px-3 py-1.5 type-t3 font-medium"
          style={{
            backgroundColor: 'var(--accent-ink)',
            color: 'var(--accent-ink-fg)',
          }}
        >
          确定
        </button>
      </div>

      {/* Tappable Hour Grid */}
      <div className="mt-2.5">
        <div className="mb-1 type-t4" style={{ color: 'var(--text-muted)' }}>
          时
        </div>
        <div className="grid grid-cols-8 gap-1">
          {HOURS.map((h) => {
            const active = hourStr === h
            return (
              <button
                key={h}
                type="button"
                onClick={() => commitTime(h, minStr)}
                className="pressable rounded-[6px] py-1 tabular type-t4"
                style={{
                  backgroundColor: active ? 'var(--accent-ink)' : 'transparent',
                  color: active ? 'var(--accent-ink-fg)' : 'var(--text-secondary)',
                }}
              >
                {h}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tappable Minute Grid */}
      <div className="mt-2">
        <div className="mb-1 type-t4" style={{ color: 'var(--text-muted)' }}>
          分
        </div>
        <div className="grid grid-cols-6 gap-1">
          {MINUTE_STEPS.map((m) => {
            const active = minStr === m
            return (
              <button
                key={m}
                type="button"
                onClick={() => commitTime(hourStr, m)}
                className="pressable rounded-[6px] py-1 tabular type-t4"
                style={{
                  backgroundColor: active ? 'var(--accent-ink)' : 'transparent',
                  color: active ? 'var(--accent-ink-fg)' : 'var(--text-secondary)',
                }}
              >
                {m}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ==================== Inline Mini Calendar Picker ==================== */

interface InlineDatePickerProps {
  value?: string // YYYY-MM-DD
  onSelect: (dateStr: string) => void
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

export function InlineDatePicker({ value, onSelect }: InlineDatePickerProps) {
  const baseDate = (() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split('-').map(Number)
      return new Date(y, m - 1, 1)
    }
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })()

  const [viewYear, setViewYear] = useState(baseDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(baseDate.getMonth()) // 0..11

  const firstDay = new Date(viewYear, viewMonth, 1)
  const startOffset = (firstDay.getDay() + 6) % 7 // Mon=0 .. Sun=6
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const todayStr = toLocalDateStr(new Date())

  const cells: (number | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  return (
    <div
      className="mt-2 rounded-[12px] p-3"
      style={{ backgroundColor: 'var(--bg-subtle)' }}
    >
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          aria-label="上个月"
          onClick={() => shiftMonth(-1)}
          className="pressable flex h-7 w-7 items-center justify-center rounded-[6px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ChevronLeft size={16} strokeWidth={1.75} />
        </button>
        <span className="tabular type-t3 font-medium">
          {viewYear}年{viewMonth + 1}月
        </span>
        <button
          type="button"
          aria-label="下个月"
          onClick={() => shiftMonth(1)}
          className="pressable flex h-7 w-7 items-center justify-center rounded-[6px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ChevronRight size={16} strokeWidth={1.75} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 type-t4"
            style={{ color: 'var(--text-muted)' }}
          >
            {w}
          </div>
        ))}
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} />
          }
          const dateStr = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`
          const selected = value === dateStr
          const isToday = todayStr === dateStr
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelect(dateStr)}
              className="pressable rounded-[6px] py-1.5 tabular type-t4"
              style={{
                backgroundColor: selected ? 'var(--accent-ink)' : 'transparent',
                color: selected
                  ? 'var(--accent-ink-fg)'
                  : isToday
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
                fontWeight: selected || isToday ? 600 : 500,
              }}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
