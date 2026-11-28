import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Toaster } from 'sonner'
import type { ActiveTab } from './lib/types'
import { db, ensureInitialized } from './lib/storage'
import { useTheme } from './lib/theme'
import { PlansView } from './components/PlansView'
import { InspirationView } from './components/InspirationView'
import { ItemDetailSheet } from './components/ItemDetailSheet'
import { SettingsSheet } from './components/SettingsSheet'
import { BottomDock } from './components/BottomDock'

export function App() {
  const { mode, setMode, effectiveTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<ActiveTab>('plans')
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    void ensureInitialized()
  }, [])

  const categories = useLiveQuery(() => db.categories.orderBy('sortOrder').toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])
  const inspirations = useLiveQuery(
    () => db.inspirations.orderBy('createdAt').reverse().toArray(),
    []
  )

  const editingItem =
    editingItemId && items ? items.find((i) => i.id === editingItemId) ?? null : null

  if (!categories || !items || !inspirations) {
    return null
  }

  return (
    <main className="min-h-dvh w-full">
      {activeTab === 'plans' ? (
        <PlansView
          categories={categories}
          items={items}
          onOpenItem={(id) => setEditingItemId(id)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <InspirationView
          inspirations={inspirations}
          categories={categories}
          onOpenSettings={() => setSettingsOpen(true)}
          onSwitchToPlans={() => setActiveTab('plans')}
        />
      )}

      <BottomDock
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        inspirationCount={inspirations.length}
      />

      <ItemDetailSheet
        item={editingItem}
        categories={categories}
        onClose={() => setEditingItemId(null)}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        themeMode={mode}
        onChangeTheme={setMode}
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
