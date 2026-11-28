import { useEffect, useState } from 'react'
import type { ThemeMode } from './types'

const STORAGE_KEY = 'plan-app-theme'

function resolveEffectiveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyThemeToDOM(effective: 'light' | 'dark') {
  document.documentElement.dataset.theme = effective
  const color = effective === 'dark' ? '#0A0A0A' : '#FAFAFA'
  const metas = document.querySelectorAll('meta[name="theme-color"]')
  metas.forEach((m) => m.setAttribute('content', color))
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    return 'system'
  })

  const [effectiveTheme, setEffectiveTheme] = useState<'light' | 'dark'>(() =>
    resolveEffectiveTheme(mode)
  )

  useEffect(() => {
    const update = () => {
      const resolved = resolveEffectiveTheme(mode)
      setEffectiveTheme(resolved)
      applyThemeToDOM(resolved)
    }
    update()

    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [mode])

  const setMode = (next: ThemeMode) => {
    localStorage.setItem(STORAGE_KEY, next)
    setModeState(next)
  }

  return { mode, setMode, effectiveTheme }
}
