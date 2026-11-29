import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Toaster } from 'sonner'
import type { ActiveTab } from './lib/types'
import { buildTrashEntries, db, ensureInitialized, purgeExpiredTrash } from './lib/storage'
import { useTheme } from './lib/theme'
import { PlansView } from './components/PlansView'
import { InspirationView } from './components/InspirationView'
import { ItemDetailSheet } from './components/ItemDetailSheet'
import { SettingsSheet } from './components/SettingsSheet'
import { TrashSheet } from './components/TrashSheet'
import { BottomDock } from './components/BottomDock'

export function App() {
  const { mode, setMode, effectiveTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<ActiveTab>('plans')
  const [viewAnimClass, setViewAnimClass] = useState('')
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)

  useEffect(() => {
    void ensureInitialized()
  }, [])

  const handleSwitchTab = (next: ActiveTab) => {
    if (next === activeTab) return
    setViewAnimClass(next === 'inspirations' ? 'view-enter-right' : 'view-enter-left')
    setActiveTab(next)
  }

  const allCategories = useLiveQuery(
    () => db.categories.orderBy('sortOrder').toArray(),
    []
  )
  const allItems = useLiveQuery(() => db.items.toArray(), [])
  const allInspirations = useLiveQuery(
    () => db.inspirations.orderBy('createdAt').reverse().toArray(),
    []
  )

  if (!allCategories || !allItems || !allInspirations) {
    return null
  }

  const activeCategories = allCategories.filter((c) => !c.deletedAt)
  const activeItems = allItems.filter((i) => !i.deletedAt)
  const activeInspirations = allInspirations.filter((x) => !x.deletedAt)
  const trashEntries = buildTrashEntries(allCategories, allItems, allInspirations)

  const editingItem =
    editingItemId
      ? activeItems.find((i) => i.id === editingItemId) ?? null
      : null

  const anySheetOpen = Boolean(editingItem || settingsOpen || trashOpen)

  return (
    <main className="min-h-dvh w-full">
      <div
        className={`app-shell-base ${anySheetOpen ? 'app-shell-dimmed' : ''}`}
      >
        <div key={activeTab} className={viewAnimClass}>
          {activeTab === 'plans' ? (
            <PlansView
              categories={activeCategories}
              items={activeItems}
              onOpenItem={(id) => setEditingItemId(id)}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          ) : (
            <InspirationView
              inspirations={activeInspirations}
              categories={activeCategories}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}
        </div>

        <BottomDock
          activeTab={activeTab}
          onChangeTab={handleSwitchTab}
          inspirationCount={activeInspirations.length}
        />
      </div>

      <ItemDetailSheet
        item={editingItem}
        categories={activeCategories}
        onClose={() => setEditingItemId(null)}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        themeMode={mode}
        onChangeTheme={setMode}
        trashCount={trashEntries.length}
        onOpenTrash={() => {
          void purgeExpiredTrash()
          setTrashOpen(true)
        }}
      />

      <TrashSheet
        open={trashOpen}
        onClose={() => setTrashOpen(false)}
        entries={trashEntries}
      />

      <Toaster
        theme={effectiveTheme}
        position="bottom-center"
        offset={{ bottom: '80px' }}
        mobileOffset={{
          bottom: 'calc(78px + env(safe-area-inset-bottom, 0px))',
          left: '16px',
          right: '16px',
        }}
        toastOptions={{
          style: {
            borderRadius: '12px',
            fontSize: '14px',
          },
        }}
      />
    </main>
  )
}
