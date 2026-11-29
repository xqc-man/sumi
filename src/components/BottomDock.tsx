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
      className="safe-bottom-dock fixed inset-x-0 z-30 mx-auto w-fit rounded-full p-1"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-hairline)',
        boxShadow: 'var(--shadow-float)',
      }}
    >
      <div className="relative grid min-w-[176px] grid-cols-2 items-center">
        {/* Sliding active indicator */}
        <span
          aria-hidden="true"
          className="dock-indicator pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-full"
          style={{
            backgroundColor: 'var(--accent-ink)',
            transform:
              activeTab === 'plans'
                ? 'translate3d(0%, 0, 0)'
                : 'translate3d(100%, 0, 0)',
            transition: 'transform 240ms var(--ease-drawer)',
          }}
        />

        <button
          type="button"
          onClick={() => onChangeTab('plans')}
          className="pressable relative z-10 flex items-center justify-center rounded-full px-4 py-2 type-t3 font-medium"
          style={{
            color:
              activeTab === 'plans' ? 'var(--accent-ink-fg)' : 'var(--text-secondary)',
          }}
        >
          <span>计划</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('inspirations')}
          className="pressable relative z-10 flex items-center justify-center gap-1 rounded-full px-4 py-2 type-t3 font-medium"
          style={{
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
      </div>
    </nav>
  )
}
