import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Plus, Trash2, X } from 'lucide-react'
import type { PlanCategory, PlanItem } from '../lib/types'
import { formatDueDisplay } from '../lib/dateUtils'

interface CategorySectionProps {
  category: PlanCategory
  items: PlanItem[]
  isAddingHere: boolean
  draftItemText: string
  isConfirmingDelete: boolean
  onToggleCollapse: (categoryId: string) => void
  onStartAddHere: (categoryId: string) => void
  onCancelAddHere: () => void
  onChangeDraftText: (categoryId: string, text: string) => void
  onSubmitNewItem: (categoryId: string) => void
  onToggleItem: (itemId: string) => void
  onOpenItem: (itemId: string) => void
  onDeleteItem: (item: PlanItem) => void
  onClearCompleted: (categoryId: string) => void
  onRequestDeleteCategory: (cat: PlanCategory, itemCount: number) => void
  onCancelDeleteCategory: () => void
}

export function CategorySection({
  category,
  items,
  isAddingHere,
  draftItemText,
  isConfirmingDelete,
  onToggleCollapse,
  onStartAddHere,
  onCancelAddHere,
  onChangeDraftText,
  onSubmitNewItem,
  onToggleItem,
  onOpenItem,
  onDeleteItem,
  onClearCompleted,
  onRequestDeleteCategory,
  onCancelDeleteCategory,
}: CategorySectionProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [focusedEmpty, setFocusedEmpty] = useState(false)

  useEffect(() => {
    if (isAddingHere) {
      inputRef.current?.focus()
    }
  }, [isAddingHere])

  const activeItems = items
    .filter((i) => !i.completed)
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const completedItems = items
    .filter((i) => i.completed)
    .sort((a, b) => (a.completedAt ?? a.sortOrder) - (b.completedAt ?? b.sortOrder))
  const orderedItems = [...activeItems, ...completedItems]

  return (
    <section aria-label={category.name}>
      {/* Category Header */}
      <div className="flex min-h-[38px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggleCollapse(category.id)}
          className="pressable flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left"
        >
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            className="chevron-icon shrink-0"
            style={{
              color: 'var(--text-muted)',
              transform: category.collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
              transition: 'transform 180ms var(--ease-out)',
            }}
          />
          <span className="truncate type-t2 font-semibold">{category.name}</span>
          {category.collapsed && activeItems.length > 0 && (
            <span
              className="tabular shrink-0 rounded-full px-1.5 py-0.5 type-t4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {activeItems.length}
            </span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          {isConfirmingDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onRequestDeleteCategory(category, items.length)}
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
                onClick={onCancelDeleteCategory}
                className="pressable rounded-[6px] px-2 py-1 type-t4"
                style={{ color: 'var(--text-secondary)' }}
              >
                取消
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                aria-label={`在${category.name}新建事项`}
                onClick={() => onStartAddHere(category.id)}
                className="pressable hover-subtle flex h-8 w-8 items-center justify-center rounded-[8px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Plus size={17} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label={`删除分类${category.name}`}
                onClick={() => onRequestDeleteCategory(category, items.length)}
                className="pressable hover-subtle flex h-8 w-8 items-center justify-center rounded-[8px]"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 size={15} strokeWidth={1.75} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Body */}
      {!category.collapsed && (
        <div className="mt-1">
          {(isAddingHere || orderedItems.length === 0) && (
            <div
              className="mb-1 flex items-center gap-2 rounded-[10px] px-3 py-1"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <input
                ref={isAddingHere ? inputRef : undefined}
                type="text"
                value={isAddingHere || focusedEmpty ? draftItemText : ''}
                enterKeyHint="done"
                placeholder={`在「${category.name}」记一条，回车即存…`}
                onFocus={() => {
                  setFocusedEmpty(true)
                  if (!isAddingHere) {
                    onChangeDraftText(category.id, '')
                  }
                }}
                onBlur={() => setFocusedEmpty(false)}
                onChange={(e) => onChangeDraftText(category.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    onSubmitNewItem(category.id)
                  } else if (e.key === 'Escape') {
                    onCancelAddHere()
                  }
                }}
                className="min-w-0 flex-1 bg-transparent py-2 type-t2 outline-none"
              />
              {isAddingHere && draftItemText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => onSubmitNewItem(category.id)}
                  className="pressable shrink-0 rounded-[6px] px-2.5 py-1 type-t4"
                  style={{
                    backgroundColor: 'var(--accent-ink)',
                    color: 'var(--accent-ink-fg)',
                  }}
                >
                  存入
                </button>
              )}
            </div>
          )}

          {orderedItems.length > 0 && (
            <ul className="m-0 list-none p-0">
              {orderedItems.map((item) => {
                const dueInfo = formatDueDisplay(
                  item.dueDate,
                  item.dueTime,
                  item.completed
                )
                const hasMeta = Boolean(dueInfo || item.note.trim())

                return (
                  <li
                    key={item.id}
                    className="flex min-h-[46px] items-start"
                    style={{ borderBottom: '1px solid var(--border-hairline)' }}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.completed}
                      aria-label={`标记「${item.title}」为${item.completed ? '未完成' : '已完成'}`}
                      onClick={() => onToggleItem(item.id)}
                      className="pressable flex h-11 w-10 shrink-0 items-center justify-start pl-1"
                    >
                      <span
                        className="flex h-[18px] w-[18px] items-center justify-center rounded-[6px]"
                        style={{
                          backgroundColor: item.completed
                            ? 'var(--accent-ink)'
                            : 'transparent',
                          border: item.completed
                            ? '1.5px solid var(--accent-ink)'
                            : '1.5px solid var(--border-strong)',
                          transition:
                            'transform 160ms var(--ease-out), background-color 160ms var(--ease-out), border-color 160ms var(--ease-out)',
                        }}
                      >
                        {item.completed && (
                          <Check
                            size={12}
                            strokeWidth={2.5}
                            style={{ color: 'var(--accent-ink-fg)' }}
                          />
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenItem(item.id)}
                      className="surface-interactive min-w-0 flex-1 rounded-[6px] py-2.5 pr-2 text-left"
                    >
                      <div
                        className="break-words type-t2"
                        style={{
                          color: item.completed
                            ? 'var(--text-muted)'
                            : 'var(--text-primary)',
                          textDecoration: item.completed ? 'line-through' : 'none',
                          transition: 'color 160ms var(--ease-out)',
                        }}
                      >
                        {item.title}
                      </div>
                      {hasMeta && (
                        <div className="mt-0.5 flex items-center gap-2 overflow-hidden">
                          {dueInfo && (
                            <span
                              className="tabular shrink-0 type-t4"
                              style={{
                                color: dueInfo.isOverdue
                                  ? 'var(--accent-overdue)'
                                  : 'var(--text-secondary)',
                              }}
                            >
                              {dueInfo.text}
                            </span>
                          )}
                          {item.note.trim() && (
                            <span
                              className="truncate type-t4"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {item.note.trim()}
                            </span>
                          )}
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      aria-label={`删除事项「${item.title}」`}
                      onClick={() => onDeleteItem(item)}
                      className="pressable hover-subtle flex h-11 w-9 shrink-0 items-center justify-center rounded-[8px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X size={15} strokeWidth={1.75} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {completedItems.length > 0 && (
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                onClick={() => onClearCompleted(category.id)}
                className="pressable hover-subtle rounded-[6px] px-2 py-1 tabular type-t4"
                style={{ color: 'var(--text-muted)' }}
              >
                清理已完成 ({completedItems.length})
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
