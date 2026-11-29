import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  PlanAppDB,
  clearCompletedItems,
  createCategory,
  createInspiration,
  createItem,
  deleteCategoryWithItems,
  ensureInitialized,
  exportBackup,
  importBackup,
  moveInspirationToCategory,
  restoreCategoryWithItems,
  toggleItem,
  updateItemDetails,
  upgradeInspirationToCategory,
} from './storage'
import { formatDueDisplay, getQuickDatePresets } from './dateUtils'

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
    const initial = await testDb.categories.toArray()
    expect(initial).toHaveLength(1)
    expect(initial[0].name).toBe('日常清单')
    expect(initial[0].id).toMatch(/^[0-9a-f-]{36}$/i)

    await deleteCategoryWithItems(initial[0].id, testDb)
    expect(await testDb.categories.count()).toBe(0)

    await ensureInitialized(testDb)
    expect(await testDb.categories.count()).toBe(0)
  })

  it('supports capture-first items, post-refinement fields, completion clearing, and undo restore', async () => {
    const shopping = await createCategory('购物清单', testDb)
    const milk = await createItem(shopping.id, '牛奶', testDb)
    const bread = await createItem(shopping.id, '全麦面包', testDb)

    await updateItemDetails(
      milk.id,
      { note: '选低温鲜奶', dueDate: '2026-11-29', dueTime: '18:00' },
      testDb
    )
    const refinedMilk = await testDb.items.get(milk.id)
    expect(refinedMilk?.note).toBe('选低温鲜奶')
    expect(refinedMilk?.dueDate).toBe('2026-11-29')
    expect(refinedMilk?.dueTime).toBe('18:00')

    // Clearing date also clears orphaned time
    await updateItemDetails(milk.id, { dueDate: undefined }, testDb)
    expect((await testDb.items.get(milk.id))?.dueTime).toBeUndefined()

    await toggleItem(bread.id, testDb)
    expect((await testDb.items.get(bread.id))?.completed).toBe(true)

    const cleared = await clearCompletedItems(shopping.id, testDb)
    expect(cleared).toHaveLength(1)
    expect(await testDb.items.count()).toBe(1)

    // Deleting category with items returns full snapshot for undo
    const snapshot = await deleteCategoryWithItems(shopping.id, testDb)
    expect(snapshot?.items).toHaveLength(1)
    expect(await testDb.items.count()).toBe(0)

    await restoreCategoryWithItems(snapshot!, testDb)
    expect(await testDb.categories.count()).toBe(1)
    expect(await testDb.items.count()).toBe(1)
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

  it('formats due date labels accurately and flags overdue uncompleted items only', () => {
    const now = new Date(2026, 10, 28, 15, 30) // 2026-11-28 15:30
    expect(formatDueDisplay('2026-11-28', '14:00', false, now)).toEqual({
      text: '今天 14:00',
      isOverdue: true,
    })
    expect(formatDueDisplay('2026-11-28', '14:00', true, now)).toEqual({
      text: '今天 14:00',
      isOverdue: false,
    })
    expect(formatDueDisplay('2026-11-29', '09:00', false, now)).toEqual({
      text: '明天 09:00',
      isOverdue: false,
    })
  })

  it('never generates duplicate dates across quick-date presets on any day of week', () => {
    for (let day = 23; day <= 29; day++) {
      const presets = getQuickDatePresets(new Date(2026, 10, day, 10, 0))
      const uniqueValues = new Set(presets.map((p) => p.value))
      expect(uniqueValues.size).toBe(3)
    }
  })
})
