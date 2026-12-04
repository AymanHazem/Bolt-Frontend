import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'dark' | 'light'

const STORAGE_KEY = 'bolt-theme'

function readStoredTheme(): ThemeMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function applyDocumentTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode
  const schemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (schemeMeta) {
    schemeMeta.content = mode
  }
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColorMeta) {
    themeColorMeta.content = mode === 'light' ? '#F6F3EE' : '#09090E'
  }
}

/**
 * Synthwave dark-default theme hook with persistent Dawn Light toggle.
 */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme)

  useEffect(() => {
    applyDocumentTheme(theme)
  }, [theme])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        const next = readStoredTheme()
        applyDocumentTheme(next)
        setTheme(next)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Storage unavailable; document theme still updates for this session
      }
      applyDocumentTheme(next)
      return next
    })
  }, [])

  return { theme, toggleTheme }
}
