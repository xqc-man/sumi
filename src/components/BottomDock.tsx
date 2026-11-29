import type { ActiveTab } from '../lib/types'

interface BottomDockProps {
  activeTab: ActiveTab
  onChangeTab: (tab: ActiveTab) => void
  inspirationCount: number
}

export function BottomDock({
  activeTab,
  onChangeTab,
  inspirationCount,
}: BottomDockProps) {
  return (
    <nav
      aria-label="主导航"
      className="safe-bottom-dock fixed inset-x-0 z-30 mx-auto flex w-fit items-center gap-1 rounded-full p-1"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-hairline)',
        boxShadow: 'var(--shadow-float)',
      }}
    >
      <button
        type="button"
        onClick={() => onChangeTab('plans')}
        className="pressable flex items-center rounded-full px-5 py-2 type-t3 font-medium"
        style={{
          backgroundColor: activeTab === 'plans' ? 'var(--accent-ink)' : 'transparent',
          color:
            activeTab === 'plans' ? 'var(--accent-ink-fg)' : 'var(--text-secondary)',
        }}
      >
        <span>计划</span>
      </button>

      <button
        type="button"
        onClick={() => onChangeTab('inspirations')}
        className="pressable flex items-center gap-1.5 rounded-full px-5 py-2 type-t3 font-medium"
        style={{
          backgroundColor:
            activeTab === 'inspirations' ? 'var(--accent-ink)' : 'transparent',
          color:
            activeTab === 'inspirations'
              ? 'var(--accent-ink-fg)'
              : 'var(--text-secondary)',
        }}
      >
        <span>灵感</span>
        {inspirationCount > 0 && (
          <span className="tabular type-t4 opacity-70">{inspirationCount}</span>
        )}
      </button>
    </nav>
  )
}
