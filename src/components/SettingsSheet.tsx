import { useRef } from 'react'
import { Drawer } from 'vaul'
import { ChevronRight, X } from 'lucide-react'
import { toast } from 'sonner'
import type { ThemeMode } from '../lib/types'
import { getTodayStr } from '../lib/dateUtils'
import { exportBackup, importBackup } from '../lib/storage'

interface SettingsSheetProps {
  open: boolean
  onClose: () => void
  themeMode: ThemeMode
  onChangeTheme: (mode: ThemeMode) => void
  trashCount: number
  onOpenTrash: () => void
}

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
]

export function SettingsSheet({
  open,
  onClose,
  themeMode,
  onChangeTheme,
  trashCount,
  onOpenTrash,
}: SettingsSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isStandalone =
    typeof window !== 'undefined' &&
    window.matchMedia('(display-mode: standalone)').matches

  const handleExport = async () => {
    const payload = await exportBackup()
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `plan-backup-${getTodayStr()}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('备份已导出')
  }

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      const counts = await importBackup(parsed)
      toast(
        `已恢复 ${counts.categories} 个分类、${counts.items} 条事项、${counts.inspirations} 条灵感`
      )
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : '无法解析备份文件'
      toast(message)
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <Drawer.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Drawer.Portal>
        <Drawer.Overlay
          className="fixed inset-0 z-40"
          style={{ backgroundColor: 'var(--scrim)' }}
        />
        <Drawer.Content
          className="safe-sheet-bottom scroll-contain fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[480px] rounded-t-[20px] p-4 outline-none"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderTop: '1px solid var(--sheet-border-top)',
          }}
        >
          <div
            className="mx-auto mb-3 h-1 w-9 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />

          <div className="flex items-center justify-between">
            <Drawer.Title className="type-t1">设置</Drawer.Title>
            <button
              type="button"
              aria-label="关闭设置"
              onClick={onClose}
              className="pressable flex h-8 w-8 items-center justify-center rounded-[8px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>
          <Drawer.Description className="sr-only">
            打开回收站、切换外观与导入导出数据备份
          </Drawer.Description>

          {/* 30-Day Recycle Bin Entry */}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => {
                onClose()
                window.setTimeout(() => onOpenTrash(), 160)
              }}
              className="pressable hover-subtle flex w-full items-center justify-between rounded-[12px] px-3.5 py-3 text-left"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div>
                <div className="type-t3 font-medium">回收站</div>
                <div className="type-t4" style={{ color: 'var(--text-muted)' }}>
                  删除的计划与灵感保留 30 天
                </div>
              </div>
              <div
                className="flex items-center gap-1 tabular type-t3"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>{trashCount > 0 ? `${trashCount} 项` : '空'}</span>
                <ChevronRight size={16} strokeWidth={1.75} />
              </div>
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-2 type-t4" style={{ color: 'var(--text-muted)' }}>
              外观
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-[12px] p-1"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              {THEME_OPTIONS.map((opt) => {
                const active = themeMode === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeTheme(opt.value)}
                    className="pressable rounded-[8px] py-2 type-t3 font-medium"
                    style={{
                      backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-2 type-t4" style={{ color: 'var(--text-muted)' }}>
              数据备份
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="pressable hover-subtle rounded-[12px] py-2.5 type-t3 font-medium"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                导出备份
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pressable hover-subtle rounded-[12px] py-2.5 type-t3 font-medium"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                恢复备份
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void handleImportFile(file)
                }}
                className="hidden"
              />
            </div>
          </div>

          {!isStandalone && (
            <p className="mt-5 type-t4" style={{ color: 'var(--text-muted)' }}>
              Safari 点「分享 → 添加到主屏幕」可全屏离线使用。
            </p>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
