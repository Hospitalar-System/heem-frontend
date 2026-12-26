import { useEffect, useState } from 'react'
import { useTheme } from './use-theme'

/** Tema que está sendo mostrado agora: o modo "auto" (valor antigo salvo) vale o tema do sistema operacional. */
export function useResolvedTheme(): 'dark' | 'light' {
  const { mode } = useTheme()
  const [systemDark, setSystemDark] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    if (mode !== 'auto' || typeof window.matchMedia !== 'function') return undefined
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setSystemDark(query.matches)
    sync()
    query.addEventListener?.('change', sync)
    return () => query.removeEventListener?.('change', sync)
  }, [mode])
  return mode === 'auto' ? (systemDark ? 'dark' : 'light') : mode
}

/** Verdadeiro quando o tema mostrado agora é o escuro. */
export function useTemaEscuro() {
  return useResolvedTheme() === 'dark'
}
