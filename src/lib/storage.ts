import Dexie, { type Table } from 'dexie'
import type {
  BackupPayload,
  Inspiration,
  PlanCategory,
  PlanItem,
} from './types'

interface MetaRecord {
  key: string
  value: string
}

export class PlanAppDB extends Dexie {
  categories!: Table<PlanCategory, string>
  items!: Table<PlanItem, string>
  inspirations!: Table<Inspiration, string>
  meta!: Table<MetaRecord, string>

  constructor(name = 'PlanAppLocalDB') {
    super(name)
    this.version(1).stores({
      categories: 'id, sortOrder, updatedAt',
      items: 'id, categoryId, completed, sortOrder, updatedAt',
      inspirations: 'id, createdAt, updatedAt',
      meta: 'key',
    })
  }
}

export const db = new PlanAppDB()

function newId(): string {
  return crypto.randomUUID()
}

export async function ensureInitialized(database: PlanAppDB = db): Promise<void> {
  await database.transaction('rw', database.categories, database.meta, async () => {
    const seeded = await database.meta.get('seeded_v1')
    if (seeded) return
    const count = await database.categories.count()
    if (count === 0) {
      const now = Date.now()
      await database.categories.add({
        id: newId(),
        name: '日常清单',
        collapsed: false,
        sortOrder: 1000,
        createdAt: now,
        updatedAt: now,
      })
    }
    await database.meta.put({ key: 'seeded_v1', value: '1' })
  })
}

/* ==================== Categories ==================== */

export async function createCategory(
  name: string,
  database: PlanAppDB = db
): Promise<PlanCategory> {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Category name cannot be empty')
  const now = Date.now()
  const existing = await database.categories.orderBy('sortOrder').last()
  const category: PlanCategory = {
    id: newId(),
    name: trimmed,
    collapsed: false,
    sortOrder: existing ? existing.sortOrder + 1000 : 1000,
    createdAt: now,
    updatedAt: now,
  }
  await database.categories.add(category)
  return category
}

export async function renameCategory(
  id: string,
  name: string,
  database: PlanAppDB = db
): Promise<void> {
  const trimmed = name.trim()
  if (!trimmed) return
  await database.categories.update(id, {
    name: trimmed,
    updatedAt: Date.now(),
  })
}

export async function toggleCategoryCollapse(
  id: string,
  database: PlanAppDB = db
): Promise<void> {
  const cat = await database.categories.get(id)
  if (!cat) return
  await database.categories.update(id, {
    collapsed: !cat.collapsed,
    updatedAt: Date.now(),
  })
}

export interface DeletedCategorySnapshot {
  category: PlanCategory
  items: PlanItem[]
}

export async function deleteCategoryWithItems(
  id: string,
  database: PlanAppDB = db
): Promise<DeletedCategorySnapshot | null> {
  return database.transaction('rw', database.categories, database.items, async () => {
    const category = await database.categories.get(id)
    if (!category) return null
    const items = await database.items.where('categoryId').equals(id).toArray()
    await database.items.where('categoryId').equals(id).delete()
    await database.categories.delete(id)
    return { category, items }
  })
}

export async function restoreCategoryWithItems(
  snapshot: DeletedCategorySnapshot,
  database: PlanAppDB = db
): Promise<void> {
  await database.transaction('rw', database.categories, database.items, async () => {
    await database.categories.put(snapshot.category)
    if (snapshot.items.length > 0) {
      await database.items.bulkPut(snapshot.items)
    }
  })
}

/* ==================== Plan Items ==================== */

export async function createItem(
  categoryId: string,
  title: string,
  database: PlanAppDB = db
): Promise<PlanItem> {
  const trimmed = title.trim()
  if (!trimmed) throw new Error('Item title cannot be empty')
  const now = Date.now()
  const siblings = await database.items.where('categoryId').equals(categoryId).toArray()
  const maxOrder = siblings.reduce((acc, item) => Math.max(acc, item.sortOrder), 0)
  const item: PlanItem = {
    id: newId(),
    categoryId,
    title: trimmed,
    completed: false,
    note: '',
    sortOrder: maxOrder + 1000,
    createdAt: now,
    updatedAt: now,
  }
  await database.items.add(item)
  return item
}

export async function toggleItem(id: string, database: PlanAppDB = db): Promise<void> {
  const current = await database.items.get(id)
  if (!current) return
  const nextCompleted = !current.completed
  const now = Date.now()
  await database.items.update(id, {
    completed: nextCompleted,
    completedAt: nextCompleted ? now : undefined,
    updatedAt: now,
  })
}

export type ItemDetailPatch = Partial<
  Pick<PlanItem, 'title' | 'categoryId' | 'note' | 'dueDate' | 'dueTime'>
>

export async function updateItemDetails(
  id: string,
  patch: ItemDetailPatch,
  database: PlanAppDB = db
): Promise<void> {
  const updates: Partial<PlanItem> = {
    ...patch,
    updatedAt: Date.now(),
  }
  if (typeof updates.title === 'string') {
    const trimmed = updates.title.trim()
    if (!trimmed) {
      delete updates.title
    } else {
      updates.title = trimmed
    }
  }
  if (!updates.dueDate) {
    updates.dueTime = undefined
  }
  await database.items.update(id, updates)
}

export async function removeItem(
  id: string,
  database: PlanAppDB = db
): Promise<PlanItem | undefined> {
  const existing = await database.items.get(id)
  if (!existing) return undefined
  await database.items.delete(id)
  return existing
}

export async function restoreItems(
  items: PlanItem[],
  database: PlanAppDB = db
): Promise<void> {
  if (items.length === 0) return
  await database.items.bulkPut(items)
}

export async function clearCompletedItems(
  categoryId: string,
  database: PlanAppDB = db
): Promise<PlanItem[]> {
  return database.transaction('rw', database.items, async () => {
    const allInCat = await database.items.where('categoryId').equals(categoryId).toArray()
    const completed = allInCat.filter((i) => i.completed)
    if (completed.length > 0) {
      await database.items.bulkDelete(completed.map((i) => i.id))
    }
    return completed
  })
}

/* ==================== Inspirations ==================== */

export async function createInspiration(
  content: string,
  database: PlanAppDB = db
): Promise<Inspiration> {
  const trimmed = content.trim()
  if (!trimmed) throw new Error('Inspiration content cannot be empty')
  const now = Date.now()
  const ins: Inspiration = {
    id: newId(),
    content: trimmed,
    createdAt: now,
    updatedAt: now,
  }
  await database.inspirations.add(ins)
  return ins
}

export async function updateInspiration(
  id: string,
  content: string,
  database: PlanAppDB = db
): Promise<void> {
  const trimmed = content.trim()
  if (!trimmed) return
  await database.inspirations.update(id, {
    content: trimmed,
    updatedAt: Date.now(),
  })
}

export async function removeInspiration(
  id: string,
  database: PlanAppDB = db
): Promise<Inspiration | undefined> {
  const existing = await database.inspirations.get(id)
  if (!existing) return undefined
  await database.inspirations.delete(id)
  return existing
}

export async function restoreInspiration(
  ins: Inspiration,
  database: PlanAppDB = db
): Promise<void> {
  await database.inspirations.put(ins)
}

export async function moveInspirationToCategory(
  inspirationId: string,
  categoryId: string,
  database: PlanAppDB = db
): Promise<{ item: PlanItem; inspiration: Inspiration } | null> {
  return database.transaction('rw', database.inspirations, database.items, async () => {
    const ins = await database.inspirations.get(inspirationId)
    if (!ins) return null
    const lines = ins.content.split('\n').map((l) => l.trim()).filter(Boolean)
    const title = lines[0] || ins.content.trim()
    const restNote = lines.length > 1 ? lines.slice(1).join('\n') : ''

    const now = Date.now()
    const siblings = await database.items.where('categoryId').equals(categoryId).toArray()
    const maxOrder = siblings.reduce((acc, i) => Math.max(acc, i.sortOrder), 0)

    const item: PlanItem = {
      id: newId(),
      categoryId,
      title,
      completed: false,
      note: restNote,
      sortOrder: maxOrder + 1000,
      createdAt: now,
      updatedAt: now,
    }
    await database.items.add(item)
    await database.inspirations.delete(inspirationId)
    return { item, inspiration: ins }
  })
}

export async function undoMoveInspirationToCategory(
  payload: { item: PlanItem; inspiration: Inspiration },
  database: PlanAppDB = db
): Promise<void> {
  await database.transaction('rw', database.inspirations, database.items, async () => {
    await database.items.delete(payload.item.id)
    await database.inspirations.put(payload.inspiration)
  })
}

export async function upgradeInspirationToCategory(
  inspirationId: string,
  database: PlanAppDB = db
): Promise<{ category: PlanCategory; inspiration: Inspiration } | null> {
  return database.transaction('rw', database.inspirations, database.categories, async () => {
    const ins = await database.inspirations.get(inspirationId)
    if (!ins) return null
    const firstLine = ins.content.split('\n')[0].trim().slice(0, 40) || ins.content.trim().slice(0, 40)
    const now = Date.now()
    const lastCat = await database.categories.orderBy('sortOrder').last()
    const category: PlanCategory = {
      id: newId(),
      name: firstLine,
      collapsed: false,
      sortOrder: lastCat ? lastCat.sortOrder + 1000 : 1000,
      createdAt: now,
      updatedAt: now,
    }
    await database.categories.add(category)
    await database.inspirations.delete(inspirationId)
    return { category, inspiration: ins }
  })
}

export async function undoUpgradeInspirationToCategory(
  payload: { category: PlanCategory; inspiration: Inspiration },
  database: PlanAppDB = db
): Promise<void> {
  await database.transaction('rw', database.inspirations, database.categories, async () => {
    await database.categories.delete(payload.category.id)
    await database.inspirations.put(payload.inspiration)
  })
}

/* ==================== Backup Export / Import ==================== */

export async function exportBackup(database: PlanAppDB = db): Promise<BackupPayload> {
  const [categories, items, inspirations] = await Promise.all([
    database.categories.orderBy('sortOrder').toArray(),
    database.items.orderBy('sortOrder').toArray(),
    database.inspirations.orderBy('createdAt').reverse().toArray(),
  ])
  return {
    version: 1,
    exportedAt: Date.now(),
    categories,
    items,
    inspirations,
  }
}

export async function importBackup(
  raw: unknown,
  database: PlanAppDB = db
): Promise<{ categories: number; items: number; inspirations: number }> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('备份文件格式无效')
  }
  const data = raw as Partial<BackupPayload>
  if (
    !Array.isArray(data.categories) ||
    !Array.isArray(data.items) ||
    !Array.isArray(data.inspirations)
  ) {
    throw new Error('备份文件缺少必要的清单或灵感数据表')
  }

  for (const c of data.categories) {
    if (!c || typeof c.id !== 'string' || typeof c.name !== 'string') {
      throw new Error('分类数据格式损坏')
    }
  }
  for (const it of data.items) {
    if (
      !it ||
      typeof it.id !== 'string' ||
      typeof it.categoryId !== 'string' ||
      typeof it.title !== 'string'
    ) {
      throw new Error('事项数据格式损坏')
    }
  }
  for (const ins of data.inspirations) {
    if (!ins || typeof ins.id !== 'string' || typeof ins.content !== 'string') {
      throw new Error('灵感数据格式损坏')
    }
  }

  await database.transaction(
    'rw',
    database.categories,
    database.items,
    database.inspirations,
    database.meta,
    async () => {
      await database.categories.clear()
      await database.items.clear()
      await database.inspirations.clear()
      if (data.categories!.length > 0) {
        await database.categories.bulkPut(data.categories!)
      }
      if (data.items!.length > 0) {
        await database.items.bulkPut(data.items!)
      }
      if (data.inspirations!.length > 0) {
        await database.inspirations.bulkPut(data.inspirations!)
      }
      await database.meta.put({ key: 'seeded_v1', value: '1' })
    }
  )

  return {
    categories: data.categories.length,
    items: data.items.length,
    inspirations: data.inspirations.length,
  }
}
