import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useSyncExternalStore } from 'react'

export const AUTO_REFRESH_MS = 60_000
/** Prefixos das consultas do painel (valem para as variantes com filtros). */
export const PANEL_QUERY_KEYS = ['dashboard-summary', 'dashboard-indicators', 'dashboard-extra'] as const
const isPanelQuery = (key: readonly unknown[]) => PANEL_QUERY_KEYS.includes(key[0] as (typeof PANEL_QUERY_KEYS)[number])

/**
 * Atualização automática do painel a cada 60 s, só enquanto `enabled` (tela cheia) e com a aba visível. Com a aba
 * oculta nada é refeito; ao voltar, atualiza na hora se já passou o intervalo.
 */
export function useAutoRefresh(enabled: boolean, intervalMs = AUTO_REFRESH_MS) {
  const client = useQueryClient()
  const last = useRef(0)
  useEffect(() => {
    if (!enabled) return undefined
    last.current = Date.now()
    const refresh = () => {
      last.current = Date.now()
      void client.invalidateQueries({ predicate: (query) => isPanelQuery(query.queryKey) })
    }
    const timer = window.setInterval(() => { if (!document.hidden) refresh() }, intervalMs)
    const onVisible = () => { if (!document.hidden && Date.now() - last.current >= intervalMs) refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [client, enabled, intervalMs])
}

/** Instante da última atualização do painel: o dado mais recente entre as consultas dele (null enquanto não há). */
export function useLastUpdated(): number | null {
  const client = useQueryClient()
  const cache = client.getQueryCache()
  // só "updated": "added" dispara durante a renderização de outro componente
  const subscribe = (listener: () => void) => cache.subscribe((event) => { if (event.type === 'updated') listener() })
  // o snapshot é um número (estável entre leituras iguais)
  const snapshot = () => {
    const times = cache.findAll({ predicate: (query) => isPanelQuery(query.queryKey) }).map((query) => query.state.dataUpdatedAt).filter(Boolean)
    return times.length ? Math.max(...times) : 0
  }
  const value = useSyncExternalStore(subscribe, snapshot, () => 0)
  return value || null
}
