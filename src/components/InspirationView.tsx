import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, FolderPlus, Settings, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Inspiration, PlanCategory } from '../lib/types'
import { formatTimestamp } from '../lib/dateUtils'
import {
  createInspiration,
  moveInspirationToCategory,
  removeInspiration,
  restoreTrashEntry,
  undoMoveInspirationToCategory,
  undoUpgradeInspirationToCategory,
  updateInspiration,
  upgradeInspirationToCategory,
} from '../lib/storage'

interface InspirationViewProps {
  inspirations: Inspiration[]
  categories: PlanCategory[]
  onOpenSettings: () => void
}

export function InspirationView({
  inspirations,
  categories,
  onOpenSettings,
}: InspirationViewProps) {
  const [draft, setDraft] = useState('')
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!openMenuId) return
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (!target?.closest('[data-ins-menu]')) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [openMenuId])

  useEffect(() => {
    if (!confirmDeleteId) return
    const timer = window.setTimeout(() => setConfirmDeleteId(null), 3500)
    return () => window.clearTimeout(timer)
  }, [confirmDeleteId])

  const handleAdd = async () => {
    const trimmed = draft.trim()
    if (!trimmed) return
    setDraft('')
    await createInspiration(trimmed)
    inputRef.current?.focus()
  }

  const handleDelete = async (ins: Inspiration) => {
    if (confirmDeleteId !== ins.id) {
      setConfirmDeleteId(ins.id)
      setOpenMenuId(null)
      return
    }
    setConfirmDeleteId(null)
    const removed = await removeInspiration(ins.id)
    if (!removed) return
    toast('灵感已移入回收站', {
      action: {
        label: '撤销',
        onClick: () => {
          void restoreTrashEntry('inspiration', ins.id)
        },
      },
    })
  }

  const handleMoveToCategory = async (ins: Inspiration, cat: PlanCategory) => {
    setOpenMenuId(null)
    const result = await moveInspirationToCategory(ins.id, cat.id)
    if (!result) return
    toast(`已转入「${cat.name}」`, {
      action: {
        label: '撤销',
        onClick: () => {
          void undoMoveInspirationToCategory(result)
        },
      },
    })
  }

  const handleUpgradeToCategory = async (ins: Inspiration) => {
    setOpenMenuId(null)
    const result = await upgradeInspirationToCategory(ins.id)
    if (!result) return
    toast(`已新建分类「${result.category.name}」`, {
      action: {
        label: '撤销',
        onClick: () => {
          void undoUpgradeInspirationToCategory(result)
        },
      },
    })
  }

  const commitEdit = async (id: string, fallback: string) => {
    const trimmed = editingText.trim()
    setEditingId(null)
    if (!trimmed || trimmed === fallback) return
    await updateInspiration(id, trimmed)
  }

  return (
    <div className="mx-auto w-full max-w-[480px] px-4 pb-28">
      {/* Top Bar */}
      <header
        className="safe-top sticky top-0 z-20 flex items-center justify-between pb-3"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <h1 className="type-t1">灵感</h1>
        <button
          type="button"
          aria-label="设置"
          onClick={onOpenSettings}
          className="pressable hover-subtle flex h-9 w-9 items-center justify-center rounded-[8px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Settings size={18} strokeWidth={1.75} />
        </button>
      </header>

      {/* Instant Capture Input */}
      <div
        className="flex items-center gap-2 rounded-[12px] p-1.5 pl-3.5"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          enterKeyHint="done"
          placeholder="记一条突然想到的灵感…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void handleAdd()
            }
          }}
          className="min-w-0 flex-1 bg-transparent py-2 type-t2 outline-none"
        />
      </div>

      {/* Inspiration Stream */}
      {inspirations.length > 0 && (
        <ul className="mt-4 list-none p-0">
          {inspirations.map((ins) => {
            const isMenuOpen = openMenuId === ins.id
            const isEditing = editingId === ins.id
            const isConfirmingDelete = confirmDeleteId === ins.id

            return (
              <li
                key={ins.id}
                className="py-3.5"
                style={{ borderBottom: '1px solid var(--border-hairline)' }}
              >
                {isEditing ? (
                  <textarea
                    autoFocus
                    rows={2}
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onBlur={() => void commitEdit(ins.id, ins.content)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        void commitEdit(ins.id, ins.content)
                      } else if (e.key === 'Escape') {
                        setEditingId(null)
                      }
                    }}
                    className="w-full resize-none rounded-[10px] p-2.5 type-t2 outline-none"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  />
                ) : (
                  <div
                    onClick={() => {
                      setEditingId(ins.id)
                      setEditingText(ins.content)
                    }}
                    className="cursor-text whitespace-pre-wrap break-words type-t2"
                  >
                    {ins.content}
                  </div>
                )}

                <div className="mt-2 flex items-center justify-between gap-2">
                  <span
                    className="tabular type-t4"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {formatTimestamp(ins.createdAt)}
                  </span>

                  <div className="relative flex items-center gap-1" data-ins-menu>
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(ins)}
                          className="pressable rounded-[6px] px-2 py-1 type-t4"
                          style={{
                            backgroundColor: 'var(--accent-overdue)',
                            color: '#FFFFFF',
                          }}
                        >
                          确认删除
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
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
                          onClick={() =>
                            setOpenMenuId((prev) => (prev === ins.id ? null : ins.id))
                          }
                          className="pressable hover-subtle flex items-center gap-1 rounded-[6px] px-2 py-1 type-t4"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <ArrowUpRight size={13} strokeWidth={1.75} />
                          <span>转入计划</span>
                        </button>

                        <button
                          type="button"
                          aria-label="删除灵感"
                          onClick={() => void handleDelete(ins)}
                          className="pressable hover-subtle flex h-7 w-7 items-center justify-center rounded-[6px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Trash2 size={14} strokeWidth={1.75} />
                        </button>
                      </>
                    )}

                    {isMenuOpen && (
                      <div
                        className="origin-popover absolute right-0 top-8 z-30 min-w-[168px] rounded-[12px] p-1"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border-hairline)',
                          boxShadow: 'var(--shadow-float)',
                        }}
                      >
                        {categories.length > 0 && (
                          <div className="py-0.5">
                            {categories.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => void handleMoveToCategory(ins, cat)}
                                className="pressable hover-subtle flex w-full items-center rounded-[8px] px-2.5 py-2 text-left type-t3"
                              >
                                <span className="truncate">{cat.name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        <div
                          className="pt-1"
                          style={{
                            borderTop:
                              categories.length > 0
                                ? '1px solid var(--border-hairline)'
                                : 'none',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => void handleUpgradeToCategory(ins)}
                            className="pressable hover-subtle flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left type-t3"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <FolderPlus size={15} strokeWidth={1.75} />
                            <span>存为新分类</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
