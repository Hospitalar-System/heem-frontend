import { Link, useLocation } from 'react-router-dom'
import type { LocalEstoque } from '../types'
import { caminhoDoLocal } from '../api/estoque'

/** Story 36.2: a tela aberta por um atalho da visão geral diz qual local está filtrando e como voltar a ver tudo. */
export function AvisoDeLocal({ localId, mapa }: { localId: string; mapa: Map<string, LocalEstoque> }) {
  const { pathname } = useLocation()
  if (!localId) return null
  return <p role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-surface px-4 py-2 text-xs text-text-secondary">
    <span className="min-w-0 break-words">Mostrando só o local <span className="font-medium text-text-primary">{mapa.has(localId) ? caminhoDoLocal(localId, mapa) : 'escolhido'}</span>.</span>
    <Link to={pathname} className="font-semibold text-primary underline">Ver todos os locais</Link>
  </p>
}
