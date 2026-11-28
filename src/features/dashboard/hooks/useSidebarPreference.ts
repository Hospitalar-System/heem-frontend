import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'heem.sidebar.collapsed'

function readPreference() {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function writePreference(collapsed: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(collapsed))
  } catch {
    // The in-memory state remains usable when browser storage is unavailable.
  }
}

/** Keeps the desktop sidebar preference across route changes and reloads. */
export function useSidebarPreference() {
  const [collapsed, setCollapsed] = useState(readPreference)

  useEffect(() => {
    function syncPreference(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) setCollapsed(readPreference())
    }

    window.addEventListener('storage', syncPreference)
    return () => window.removeEventListener('storage', syncPreference)
  }, [])

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      writePreference(next)
      return next
    })
  }, [])

  return { collapsed, toggleCollapsed }
}
