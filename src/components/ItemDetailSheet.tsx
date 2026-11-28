import { useEffect, useState } from 'react'
import { Drawer } from 'vaul'
import { Calendar, Clock, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import type { PlanCategory, PlanItem } from '../lib/types'
import { getThisWeekendStr, getTodayStr, getTomorrowStr } from '../lib/dateUtils'
import { removeItem, restoreItems, updateItemDetails } from '../lib/storage'

interface ItemDetailSheetProps {
  item: PlanItem | null
  categories: PlanCategory[]
  onClose: () => void
}

const PRESET_TIMES = ['09:00', '12:00', '18:00', '21:00']

export function ItemDetailSheet({
  item,
  categories,
  onClose,
}: ItemDetailSheetProps) {
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (item) {
      setTitle(item.title)
      setNote(item.note)
    }
  }, [item?.id])

  const today = getTodayStr()
  const tomorrow = getTomorrowStr()
  const weekend = getThisWeekendStr()

  const handleTitleBlur = () => {
    if (!item) return
    const trimmed = title.trim()
    if (!trimmed) {
      setTitle(item.title)
      return
    }
    if (trimmed !== item.title) {
      void updateItemDetails(item.id, { title: trimmed })
    }
  }

  const handleNoteChange = (nextNote: string) => {
    setNote(nextNote)
    if (item) {
      void updateItemDetails(item.id, { note: nextNote })
    }
  }

  const handleSetDate = (dueDate?: string) => {
    if (!item) return
    void updateItemDetails(item.id, {
      dueDate,
      dueTime: dueDate ? item.dueTime : undefined,
    })
  }

  const handleSetTime = (dueTime?: string) => {
    if (!item) return
    const targetDate = item.dueDate ?? today
    void updateItemDetails(item.id, {
      dueDate: targetDate,
      dueTime,
    })
  }

  const handleDelete = async () => {
    if (!item) return
    const target = item
    onClose()
    const removed = await removeItem(target.id)
    if (!removed) return
    toast('已删除事项', {
      action: {
        label: '撤销',
        onClick: () => {
          void restoreItems([removed])
        },
      },
    })
  }

  const isCustomDate =
    Boolean(item?.dueDate) &&
    item?.dueDate !== today &&
    item?.dueDate !== tomorrow &&
    item?.dueDate !== weekend

  const isCustomTime =
    Boolean(item?.dueTime) && !PRESET_TIMES.includes(item?.dueTime ?? '')

  return (
    <Drawer.Root open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <Drawer.Portal>
        <Drawer.Overlay
          className="fixed inset-0 z-40"
          style={{ backgroundColor: 'var(--scrim)' }}
        />
        <Drawer.Content
          className="safe-sheet-bottom scroll-contain fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] p-4 outline-none"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderTop: '1px solid var(--border-hairline)',
          }}
        >
          <Drawer.Title className="sr-only">细化事项</Drawer.Title>
          <Drawer.Description className="sr-only">
            补充分类、备注与日期时间
          </Drawer.Description>

          {/* Drag Handle */}
          <div
            className="mx-auto mb-3 h-1 w-9 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />

          {item && (
            <div>
              {/* Title + Close */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={title}
                  enterKeyHint="done"
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={handleTitleBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur()
                    }
                  }}
                  className="min-w-0 flex-1 bg-transparent py-1 type-t2 font-semibold outline-none"
                />
                <button
                  type="button"
                  aria-label="关闭面板"
                  onClick={onClose}
                  className="pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              {/* Plain-text Note */}
              <textarea
                rows={3}
                value={note}
                placeholder="补充备注…"
                onChange={(e) => handleNoteChange(e.target.value)}
                className="mt-2.5 w-full resize-none rounded-[12px] p-3 type-t2 outline-none"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />

              {/* Category Chips */}
              <div className="mt-4">
                <div className="mb-2 type-t4" style={{ color: 'var(--text-muted)' }}>
                  所属分类
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const selected = cat.id === item.categoryId
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          void updateItemDetails(item.id, { categoryId: cat.id })
                        }
                        className="pressable rounded-[8px] px-3 py-1.5 type-t3"
                        style={{
                          backgroundColor: selected
                            ? 'var(--accent-ink)'
                            : 'var(--bg-subtle)',
                          color: selected
                            ? 'var(--accent-ink-fg)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {cat.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Quick Date Chips */}
              <div className="mt-4">
                <div className="mb-2 type-t4" style={{ color: 'var(--text-muted)' }}>
                  日期
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: '今天', value: today },
                    { label: '明天', value: tomorrow },
                    { label: '本周末', value: weekend },
                  ].map((preset) => {
                    const active = item.dueDate === preset.value
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleSetDate(active ? undefined : preset.value)}
                        className="pressable rounded-[8px] px-3 py-1.5 type-t3"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-ink)'
                            : 'var(--bg-subtle)',
                          color: active
                            ? 'var(--accent-ink-fg)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {preset.label}
                      </button>
                    )
                  })}

                  <label
                    className="pressable relative inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-3 py-1.5 tabular type-t3"
                    style={{
                      backgroundColor: isCustomDate
                        ? 'var(--accent-ink)'
                        : 'var(--bg-subtle)',
                      color: isCustomDate
                        ? 'var(--accent-ink-fg)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    <Calendar size={14} strokeWidth={1.75} />
                    <span>{isCustomDate ? item.dueDate : '选日期'}</span>
                    <input
                      type="date"
                      value={item.dueDate ?? ''}
                      onChange={(e) => handleSetDate(e.target.value || undefined)}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>

                  {item.dueDate && (
                    <button
                      type="button"
                      onClick={() => handleSetDate(undefined)}
                      className="pressable rounded-[8px] px-2.5 py-1.5 type-t4"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      清除
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Time Chips */}
              <div className="mt-4">
                <div className="mb-2 type-t4" style={{ color: 'var(--text-muted)' }}>
                  时间{!item.dueDate ? '（点选将默认设为今天）' : ''}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRESET_TIMES.map((t) => {
                    const active = item.dueTime === t
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleSetTime(active ? undefined : t)}
                        className="pressable rounded-[8px] px-3 py-1.5 tabular type-t3"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-ink)'
                            : 'var(--bg-subtle)',
                          color: active
                            ? 'var(--accent-ink-fg)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {t}
                      </button>
                    )
                  })}

                  <label
                    className="pressable relative inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-3 py-1.5 tabular type-t3"
                    style={{
                      backgroundColor: isCustomTime
                        ? 'var(--accent-ink)'
                        : 'var(--bg-subtle)',
                      color: isCustomTime
                        ? 'var(--accent-ink-fg)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    <Clock size={14} strokeWidth={1.75} />
                    <span>{isCustomTime ? item.dueTime : '选时间'}</span>
                    <input
                      type="time"
                      value={item.dueTime ?? ''}
                      onChange={(e) => handleSetTime(e.target.value || undefined)}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>

                  {item.dueTime && (
                    <button
                      type="button"
                      onClick={() => handleSetTime(undefined)}
                      className="pressable rounded-[8px] px-2.5 py-1.5 type-t4"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      不设时间
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Delete Row */}
              <div
                className="mt-5 flex justify-end pt-3"
                style={{ borderTop: '1px solid var(--border-hairline)' }}
              >
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  className="pressable flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 type-t3"
                  style={{ color: 'var(--accent-overdue)' }}
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                  <span>删除此事项</span>
                </button>
              </div>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
