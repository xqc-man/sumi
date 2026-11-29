import { useEffect, useState } from 'react'
import { Drawer } from 'vaul'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import type { PlanCategory, PlanItem } from '../lib/types'
import { getQuickDatePresets, getTodayStr } from '../lib/dateUtils'
import { removeItem, restoreTrashEntry, updateItemDetails } from '../lib/storage'
import { InlineDatePicker, InlineTimePicker } from './InlinePickers'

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
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [showTimePicker, setShowTimePicker] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  useEffect(() => {
    if (item) {
      setTitle(item.title)
      setNote(item.note)
      setShowDatePicker(false)
      setShowTimePicker(false)
      setConfirmingDelete(false)
    }
  }, [item?.id])

  const today = getTodayStr()
  const datePresets = getQuickDatePresets()
  const presetDateValues = new Set(datePresets.map((p) => p.value))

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
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    const targetId = item.id
    onClose()
    const removed = await removeItem(targetId)
    if (!removed) return
    toast('已移入回收站', {
      action: {
        label: '撤销',
        onClick: () => {
          void restoreTrashEntry('item', targetId)
        },
      },
    })
  }

  const isCustomDate =
    Boolean(item?.dueDate) && !presetDateValues.has(item?.dueDate ?? '')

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
          className="safe-sheet-bottom scroll-contain fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] p-4 outline-none"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderTop: '1px solid var(--sheet-border-top)',
          }}
        >
          <Drawer.Title className="sr-only">细化事项</Drawer.Title>
          <Drawer.Description className="sr-only">
            补充分类、备注与日期时间
          </Drawer.Description>

          <div
            className="mx-auto mb-3 h-1 w-9 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />

          {item && (
            <div>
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

              <textarea
                rows={2}
                value={note}
                placeholder="备注…"
                onChange={(e) => handleNoteChange(e.target.value)}
                className="mt-2 w-full resize-none rounded-[12px] p-3 type-t2 outline-none"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />

              <div className="mt-3.5">
                <div className="mb-1.5 type-t4" style={{ color: 'var(--text-muted)' }}>
                  分类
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

              <div className="mt-3.5">
                <div className="mb-1.5 type-t4" style={{ color: 'var(--text-muted)' }}>
                  日期
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {datePresets.map((preset) => {
                    const active = item.dueDate === preset.value
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setShowDatePicker(false)
                          handleSetDate(active ? undefined : preset.value)
                        }}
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

                  <button
                    type="button"
                    onClick={() => {
                      setShowDatePicker((prev) => !prev)
                      setShowTimePicker(false)
                    }}
                    className="pressable rounded-[8px] px-3 py-1.5 tabular type-t3"
                    style={{
                      backgroundColor:
                        isCustomDate || showDatePicker
                          ? 'var(--accent-ink)'
                          : 'var(--bg-subtle)',
                      color:
                        isCustomDate || showDatePicker
                          ? 'var(--accent-ink-fg)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    {isCustomDate ? item.dueDate : '选日期'}
                  </button>

                  {item.dueDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDatePicker(false)
                        setShowTimePicker(false)
                        handleSetDate(undefined)
                      }}
                      className="pressable rounded-[8px] px-2.5 py-1.5 type-t4"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      清除
                    </button>
                  )}
                </div>

                {showDatePicker && (
                  <InlineDatePicker
                    value={item.dueDate}
                    onSelect={(dateStr) => {
                      handleSetDate(dateStr)
                      setShowDatePicker(false)
                    }}
                  />
                )}
              </div>

              <div className="mt-3.5">
                <div className="mb-1.5 type-t4" style={{ color: 'var(--text-muted)' }}>
                  时间
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRESET_TIMES.map((t) => {
                    const active = item.dueTime === t
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setShowTimePicker(false)
                          handleSetTime(active ? undefined : t)
                        }}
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

                  <button
                    type="button"
                    onClick={() => {
                      setShowTimePicker((prev) => !prev)
                      setShowDatePicker(false)
                    }}
                    className="pressable rounded-[8px] px-3 py-1.5 tabular type-t3"
                    style={{
                      backgroundColor:
                        isCustomTime || showTimePicker
                          ? 'var(--accent-ink)'
                          : 'var(--bg-subtle)',
                      color:
                        isCustomTime || showTimePicker
                          ? 'var(--accent-ink-fg)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    {isCustomTime ? item.dueTime : '选时间'}
                  </button>

                  {item.dueTime && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowTimePicker(false)
                        handleSetTime(undefined)
                      }}
                      className="pressable rounded-[8px] px-2.5 py-1.5 type-t4"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      清除
                    </button>
                  )}
                </div>

                {showTimePicker && (
                  <InlineTimePicker
                    value={item.dueTime}
                    onSelect={(timeStr) => {
                      handleSetTime(timeStr)
                    }}
                  />
                )}
              </div>

              <div
                className="mt-4 flex justify-end gap-1.5 pt-3"
                style={{ borderTop: '1px solid var(--border-hairline)' }}
              >
                {confirmingDelete ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDelete()}
                      className="pressable rounded-[8px] px-3 py-1.5 type-t3 font-medium"
                      style={{
                        backgroundColor: 'var(--accent-overdue)',
                        color: '#FFFFFF',
                      }}
                    >
                      确认删除
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="pressable rounded-[8px] px-3 py-1.5 type-t3"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      取消
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    className="pressable rounded-[8px] px-3 py-1.5 type-t3"
                    style={{ color: 'var(--accent-overdue)' }}
                  >
                    删除
                  </button>
                )}
              </div>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
