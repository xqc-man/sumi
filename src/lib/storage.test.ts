import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  PlanAppDB,
  buildTrashEntries,
  clearCompletedItems,
  createCategory,
  createInspiration,
  createItem,
  deleteCategoryWithItems,
  emptyAllTrash,
  ensureInitialized,
  exportBackup,
  importBackup,
  moveInspirationToCategory,
  permanentlyDeleteTrashEntry,
  purgeExpiredTrash,
  removeInspiration,
  removeItem,
  restoreTrashEntry,
  toggleItem,
  updateItemDetails,
  upgradeInspirationToCategory,
} from './storage'
import {
  TRASH_RETENTION_MS,
  formatDueDisplay,
  getQuickDatePresets,
  getRemainingTrashDays,
} from './dateUtils'

describe('storage & real IndexedDB persistence', () => {
  let testDb: PlanAppDB

  beforeEach(() => {
    testDb = new PlanAppDB(`test-${crypto.randomUUID()}`)
  })

  afterEach(async () => {
    await testDb.delete()
  })

  it('seeds starter category once and does not re-seed if user deletes all categories', async () => {
    await ensureInitialized(testDb)
    const initial = (await testDb.categories.toArray()).filter((c) => !c.deletedAt)
    expect(initial).toHaveLength(1)
    expect(initial[0].name).toBe('日常清单')
    expect(initial[0].id).toMatch(/^[0-9a-f-]{36}$/i)

    await deleteCategoryWithItems(initial[0].id, testDb)
    const activeAfterDelete = (await testDb.categories.toArray()).filter(
      (c) => !c.deletedAt
    )
    expect(activeAfterDelete).toHaveLength(0)

    await ensureInitialized(testDb)
    const activeAfterReload = (await testDb.categories.toArray()).filter(
      (c) => !c.deletedAt
    )
    expect(activeAfterReload).toHaveLength(0)
  })

  it('supports capture-first items, post-refinement fields, and moving deleted items/categories/inspirations to 30-day trash', async () => {
    const shopping = await createCategory('购物清单', testDb)
    const milk = await createItem(shopping.id, '牛奶', testDb)
    const bread = await createItem(shopping.id, '全麦面包', testDb)
    const idea = await createInspiration('周末整理书架', testDb)

    await updateItemDetails(
      milk.id,
      { note: '选低温鲜奶', dueDate: '2026-11-29', dueTime: '18:35' },
      testDb
    )
    const refinedMilk = await testDb.items.get(milk.id)
    expect(refinedMilk?.note).toBe('选低温鲜奶')
    expect(refinedMilk?.dueDate).toBe('2026-11-29')
    expect(refinedMilk?.dueTime).toBe('18:35')

    // Clearing date also clears orphaned time
    await updateItemDetails(milk.id, { dueDate: undefined }, testDb)
    expect((await testDb.items.get(milk.id))?.dueTime).toBeUndefined()

    // Completed clearing moves completed items into trash instead of losing them
    await toggleItem(bread.id, testDb)
    const cleared = await clearCompletedItems(shopping.id, testDb)
    expect(cleared).toHaveLength(1)
    expect((await testDb.items.get(bread.id))?.deletedAt).toBeTypeOf('number')

    // Soft-deleting inspiration and category moves them to trash
    await removeInspiration(idea.id, testDb)
    await deleteCategoryWithItems(shopping.id, testDb)

    const entries = buildTrashEntries(
      await testDb.categories.toArray(),
      await testDb.items.toArray(),
      await testDb.inspirations.toArray()
    )
    // Expect 3 entries: category (bundling milk), standalone cleared item (bread), and inspiration
    expect(entries).toHaveLength(3)

    // Restoring category also restores milk bundled with it, while bread stays in trash until restored
    await restoreTrashEntry('category', shopping.id, testDb)
    expect((await testDb.categories.get(shopping.id))?.deletedAt).toBeUndefined()
    expect((await testDb.items.get(milk.id))?.deletedAt).toBeUndefined()
    expect((await testDb.items.get(bread.id))?.deletedAt).toBeTypeOf('number')

    // Restore bread and inspiration
    await restoreTrashEntry('item', bread.id, testDb)
    await restoreTrashEntry('inspiration', idea.id, testDb)
    expect((await testDb.items.get(bread.id))?.deletedAt).toBeUndefined()
    expect((await testDb.inspirations.get(idea.id))?.deletedAt).toBeUndefined()
  })

  it('auto-purges trash items older than 30 days while keeping newer ones, and supports manual purge', async () => {
    const now = new Date(2026, 10, 29, 12, 0).getTime()
    const cat = await createCategory('测试分类', testDb)
    const oldItem = await createItem(cat.id, '31天前删的事项', testDb)
    const recentItem = await createItem(cat.id, '2天前删的事项', testDb)
    const recentIns = await createInspiration('昨天删的灵感', testDb)

    await removeItem(oldItem.id, testDb)
    await removeItem(recentItem.id, testDb)
    await removeInspiration(recentIns.id, testDb)

    // Backdate oldItem's deletedAt to 31 days ago, recentItem to 2 days ago
    await testDb.items.update(oldItem.id, {
      deletedAt: now - TRASH_RETENTION_MS - 24 * 60 * 60 * 1000,
    })
    await testDb.items.update(recentItem.id, {
      deletedAt: now - 2 * 24 * 60 * 60 * 1000,
    })

    expect(
      getRemainingTrashDays(now - 2 * 24 * 60 * 60 * 1000, now)
    ).toBe(28)

    const purgedCount = await purgeExpiredTrash(now, testDb)
    expect(purgedCount).toBe(1)
    expect(await testDb.items.get(oldItem.id)).toBeUndefined()
    expect(await testDb.items.get(recentItem.id)).toBeDefined()

    await permanentlyDeleteTrashEntry('item', recentItem.id, testDb)
    expect(await testDb.items.get(recentItem.id)).toBeUndefined()

    await emptyAllTrash(testDb)
    expect(await testDb.inspirations.get(recentIns.id)).toBeUndefined()
  })

  it('restores an orphaned trashed item safely even if its original category was permanently deleted', async () => {
    const tempCat = await createCategory('临时分类', testDb)
    const item = await createItem(tempCat.id, '买咖啡豆', testDb)

    await removeItem(item.id, testDb)
    await deleteCategoryWithItems(tempCat.id, testDb)
    await permanentlyDeleteTrashEntry('category', tempCat.id, testDb)
    expect(await testDb.categories.count()).toBe(0)

    await restoreTrashEntry('item', item.id, testDb)
    const restored = await testDb.items.get(item.id)
    expect(restored?.deletedAt).toBeUndefined()
    const fallbackCat = await testDb.categories.get(restored!.categoryId)
    expect(fallbackCat?.name).toBe('日常清单')
  })

  it('converts an inspiration into a plan item or promotes it to a new category', async () => {
    const cat = await createCategory('周末安排', testDb)
    const ins1 = await createInspiration('去公园骑车\n记得带水壶', testDb)
    const moved = await moveInspirationToCategory(ins1.id, cat.id, testDb)

    expect(moved?.item.title).toBe('去公园骑车')
    expect(moved?.item.note).toBe('记得带水壶')
    expect(await testDb.inspirations.count()).toBe(0)
    expect(await testDb.items.count()).toBe(1)

    const ins2 = await createInspiration('露营装备清单', testDb)
    const upgraded = await upgradeInspirationToCategory(ins2.id, testDb)
    expect(upgraded?.category.name).toBe('露营装备清单')
    expect(await testDb.categories.count()).toBe(2)
  })

  it('exports and restores full JSON backup and rejects malformed payloads', async () => {
    const cat = await createCategory('读书计划', testDb)
    await createItem(cat.id, '《设计心理学》', testDb)
    await createInspiration('写一篇极简工具设计博客', testDb)

    const backup = await exportBackup(testDb)

    const freshDb = new PlanAppDB(`restore-${crypto.randomUUID()}`)
    try {
      await expect(importBackup({ invalid: true }, freshDb)).rejects.toThrow()
      const result = await importBackup(backup, freshDb)
      expect(result).toEqual({ categories: 1, items: 1, inspirations: 1 })
      expect((await freshDb.items.toArray())[0].title).toBe('《设计心理学》')
    } finally {
      await freshDb.delete()
    }
  })

  it('formats due date labels accurately and never generates duplicate quick-date presets', () => {
    const now = new Date(2026, 10, 28, 15, 30)
    expect(formatDueDisplay('2026-11-28', '14:00', false, now)).toEqual({
      text: '今天 14:00',
      isOverdue: true,
    })
    expect(formatDueDisplay('2026-11-28', '14:00', true, now)).toEqual({
      text: '今天 14:00',
      isOverdue: false,
    })
    for (let day = 23; day <= 29; day++) {
      const presets = getQuickDatePresets(new Date(2026, 10, day, 10, 0))
      const uniqueValues = new Set(presets.map((p) => p.value))
      expect(uniqueValues.size).toBe(3)
    }
  })
})
