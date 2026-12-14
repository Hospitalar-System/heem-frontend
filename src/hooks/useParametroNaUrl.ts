import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Valor de filtro guardado na URL, sem mexer na página atual. Para limpar vários de uma vez use
 * `setFilters` de `usePaginationParams`: chamadas seguidas deste hook sobrescrevem umas às outras.
 */
export function useParametroNaUrl(nome: string): [string, (valor: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const set = useCallback((valor: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (valor) next.set(nome, valor)
      else next.delete(nome)
      return next
    }, { replace: true })
  }, [nome, setSearchParams])
  return [searchParams.get(nome) ?? '', set]
}
