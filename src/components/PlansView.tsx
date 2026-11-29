import { useEffect, useRef, useState } from 'react'
import { Plus, Settings, X } from 'lucide-react'
import { toast } from 'sonner'
import type { PlanCategory, PlanItem } from '../lib/types'
import {
  clearCompletedItems,
  createCategory,
  createItem,
  deleteCategoryWithItems,
  removeItem,
  restoreTrashEntry,
  toggleCategoryCollapse,
  toggleItem,
} from '../lib/storage'
import { CategorySection } from './CategorySection'

interface PlansViewProps {
  categories: PlanCategory[]
  items: PlanItem[]
  onOpenItem: (itemId: string) => void
  onOpenSettings: () => void
}

export function PlansView({
  categories,
  items,
  onOpenItem,
  onOpenSettings,
}: PlansViewProps) {
  const [addingCategory, setAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [activeAddCatId, setActiveAddCatId] = useState<string | null>(null)
  const [draftItemText, setDraftItemText] = useState('')
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null)

  const newCatInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (addingCategory) {
      newCatInputRef.current?.focus()
    }
  }, [addingCategory])

  useEffect(() => {
    if (!confirmDeleteCatId) return
    const timer = window.setTimeout(() => setConfirmDeleteCatId(null), 3500)
    return () => window.clearTimeout(timer)
  }, [confirmDeleteCatId])

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim()
    if (!trimmed) {
      setAddingCategory(false)
      setNewCategoryName('')
      return
    }
    const created = await createCategory(trimmed)
    setNewCategoryName('')
    setAddingCategory(false)
    setDraftItemText('')
    setActiveAddCatId(created.id)
  }

  const handleCreateItem = async (categoryId: string) => {
    const trimmed = draftItemText.trim()
    if (!trimmed) {
      setActiveAddCatId(null)
      setDraftItemText('')
      return
    }
    setDraftItemText('')
    await createItem(categoryId, trimmed)
  }

  const handleDeleteItem = async (item: PlanItem) => {
    const removed = await removeItem(item.id)
    if (!removed) return
    toast('已移入回收站', {
      action: {
        label: '撤销',
        onClick: () => {
          void restoreTrashEntry('item', item.id)
        },
      },
    })
  }

  const handleClearCompleted = async (categoryId: string) => {
    const cleared = await clearCompletedItems(categoryId)
    if (cleared.length === 0) return
    toast(`已移入回收站 (${cleared.length})`, {
      action: {
        label: '撤销',
        onClick: () => {
          void Promise.all(cleared.map((i) => restoreTrashEntry('item', i.id)))
        },
      },
    })
  }

  const handleDeleteCategory = async (cat: PlanCategory) => {
    // Always require confirmation first, even when category has 0 items
    if (confirmDeleteCatId !== cat.id) {
      setConfirmDeleteCatId(cat.id)
      return
    }
    setConfirmDeleteCatId(null)
    const deleted = await deleteCategoryWithItems(cat.id)
    if (!deleted) return
    toast(`「${cat.name}」已移入回收站`, {
      action: {
        label: '撤销',
        onClick: () => {
          void restoreTrashEntry('category', cat.id)
        },
      },
    })
  }

  const itemsByCategory = new Map<string, PlanItem[]>()
  for (const item of items) {
    const bucket = itemsByCategory.get(item.categoryId)
    if (bucket) {
      bucket.push(item)
    } else {
      itemsByCategory.set(item.categoryId, [item])
    }
  }

  return (
    <div className="mx-auto w-full max-w-[480px] px-4 pb-28">
      <header
        className="safe-top sticky top-0 z-20 flex items-center justify-between pb-3"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <h1 className="type-t1">计划</h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setAddingCategory((prev) => !prev)
              setNewCategoryName('')
            }}
            className="pressable hover-subtle flex h-9 items-center gap-1 rounded-[8px] px-2.5 type-t3"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Plus size={16} strokeWidth={1.75} />
            <span>新建分类</span>
          </button>
          <button
            type="button"
            aria-label="设置"
            onClick={onOpenSettings}
            className="pressable hover-subtle flex h-9 w-9 items-center justify-center rounded-[8px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Settings size={18} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {addingCategory && (
        <div
          className="mb-5 flex items-center gap-2 rounded-[12px] p-1.5 pl-3"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <input
            ref={newCatInputRef}
            type="text"
            value={newCategoryName}
            enterKeyHint="done"
            placeholder="分类名称，如：购物清单"
            onChange={(e) => setNewCategoryName(e.target.value)}
            onBlur={() => {
              if (!newCategoryName.trim()) {
                setAddingCategory(false)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleCreateCategory()
              } else if (e.key === 'Escape') {
                setAddingCategory(false)
                setNewCategoryName('')
              }
            }}
            className="min-w-0 flex-1 bg-transparent py-1.5 type-t2 outline-none"
          />
          <button
            type="button"
            aria-label="取消新建分类"
            onClick={() => {
              setAddingCategory(false)
              setNewCategoryName('')
            }}
            className="pressable flex h-8 w-8 items-center justify-center rounded-[6px]"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>
      )}

      {categories.length === 0 ? (
        <p className="py-20 text-center type-t3" style={{ color: 'var(--text-muted)' }}>
          还没有分类
        </p>
      ) : (
        <div className="space-y-6 pt-1">
          {categories.map((cat) => (
            <CategorySection
              key={cat.id}
              category={cat}
              items={itemsByCategory.get(cat.id) ?? []}
              isAddingHere={activeAddCatId === cat.id}
              draftItemText={activeAddCatId === cat.id ? draftItemText : ''}
              isConfirmingDelete={confirmDeleteCatId === cat.id}
              onToggleCollapse={(id) => void toggleCategoryCollapse(id)}
              onStartAddHere={(id) => {
                if (cat.collapsed) {
                  void toggleCategoryCollapse(id)
                }
                setDraftItemText('')
                setActiveAddCatId((prev) => (prev === id ? null : id))
              }}
              onCancelAddHere={() => {
                setActiveAddCatId(null)
                setDraftItemText('')
              }}
              onChangeDraftText={(id, text) => {
                if (activeAddCatId !== id) {
                  setActiveAddCatId(id)
                }
                setDraftItemText(text)
              }}
              onSubmitNewItem={(id) => void handleCreateItem(id)}
              onToggleItem={(itemId) => void toggleItem(itemId)}
              onOpenItem={onOpenItem}
              onDeleteItem={(item) => void handleDeleteItem(item)}
              onClearCompleted={(id) => void handleClearCompleted(id)}
              onRequestDeleteCategory={(c) => void handleDeleteCategory(c)}
              onCancelDeleteCategory={() => setConfirmDeleteCatId(null)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
