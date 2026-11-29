import { useEffect, useState } from 'react'
import { Drawer } from 'vaul'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import type { TrashEntry } from '../lib/types'
import { getRemainingTrashDays } from '../lib/dateUtils'
import {
  emptyAllTrash,
  permanentlyDeleteTrashEntry,
  restoreTrashEntry,
} from '../lib/storage'

interface TrashSheetProps {
  open: boolean
  onClose: () => void
  entries: TrashEntry[]
}

export function TrashSheet({ open, onClose, entries }: TrashSheetProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false)
  const [confirmPurgeKey, setConfirmPurgeKey] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setConfirmEmpty(false)
      setConfirmPurgeKey(null)
    }
  }, [open])

  const handleRestore = async (entry: TrashEntry) => {
    await restoreTrashEntry(entry.kind, entry.id)
    toast('已恢复')
  }

  const handlePermanentDelete = async (entry: TrashEntry) => {
    const key = `${entry.kind}:${entry.id}`
    if (confirmPurgeKey !== key) {
      setConfirmPurgeKey(key)
      return
    }
    setConfirmPurgeKey(null)
    await permanentlyDeleteTrashEntry(entry.kind, entry.id)
    toast('已彻底删除')
  }

  const handleEmptyAll = async () => {
    if (!confirmEmpty) {
      setConfirmEmpty(true)
      return
    }
    setConfirmEmpty(false)
    await emptyAllTrash()
    toast('已清空回收站')
  }

  return (
    <Drawer.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Drawer.Portal>
        <Drawer.Overlay
          className="fixed inset-0 z-40"
          style={{ backgroundColor: 'var(--scrim)' }}
        />
        <Drawer.Content
          className="safe-sheet-bottom scroll-contain fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] p-4 outline-none"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderTop: '1px solid var(--sheet-border-top)',
          }}
        >
          <div
            className="mx-auto mb-3 h-1 w-9 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />

          <div className="flex items-center justify-between gap-2">
            <div>
              <Drawer.Title className="type-t1">回收站</Drawer.Title>
              <Drawer.Description
                className="mt-0.5 type-t4"
                style={{ color: 'var(--text-muted)' }}
              >
                保留 30 天后自动彻底清除
              </Drawer.Description>
            </div>

            <div className="flex items-center gap-1">
              {entries.length > 0 &&
                (confirmEmpty ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleEmptyAll()}
                      className="pressable rounded-[6px] px-2.5 py-1 type-t4"
                      style={{
                        backgroundColor: 'var(--accent-overdue)',
                        color: '#FFFFFF',
                      }}
                    >
                      确认清空
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmEmpty(false)}
                      className="pressable rounded-[6px] px-2 py-1 type-t4"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      取消
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleEmptyAll()}
                    className="pressable rounded-[8px] px-2.5 py-1.5 type-t3"
                    style={{ color: 'var(--accent-overdue)' }}
                  >
                    清空
                  </button>
                ))}
              <button
                type="button"
                aria-label="关闭回收站"
                onClick={onClose}
                className="pressable flex h-8 w-8 items-center justify-center rounded-[8px]"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {entries.length === 0 ? (
            <p
              className="py-14 text-center type-t3"
              style={{ color: 'var(--text-muted)' }}
            >
              回收站为空
            </p>
          ) : (
            <ul className="mt-3 list-none p-0">
              {entries.map((entry) => {
                const key = `${entry.kind}:${entry.id}`
                const isConfirming = confirmPurgeKey === key
                const daysLeft = getRemainingTrashDays(entry.deletedAt)

                return (
                  <li
                    key={key}
                    className="flex items-center justify-between gap-3 py-3"
                    style={{ borderBottom: '1px solid var(--border-hairline)' }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate type-t2">{entry.title}</div>
                      <div
                        className="mt-0.5 flex items-center gap-2 tabular type-t4"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>{entry.subtitle}</span>
                        <span>剩余 {daysLeft} 天</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handlePermanentDelete(entry)}
                            className="pressable rounded-[6px] px-2 py-1 type-t4"
                            style={{
                              backgroundColor: 'var(--accent-overdue)',
                              color: '#FFFFFF',
                            }}
                          >
                            彻底删除
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmPurgeKey(null)}
                            className="pressable rounded-[6px] px-2 py-1 type-t4"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            取消
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleRestore(entry)}
                            className="pressable rounded-[6px] px-2.5 py-1 type-t4"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            恢复
                          </button>
                          <button
                            type="button"
                            onClick={() => void handlePermanentDelete(entry)}
                            className="pressable rounded-[6px] px-2 py-1 type-t4"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            删除
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
