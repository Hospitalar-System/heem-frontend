import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import type { StatusTone } from '@/components/ui/StatusBadge'
import { caminhoDoLocal, formatMoney, formatQtd, TIPO_MOV_LABEL } from '../api/estoque'
import type { ItemEstoque, LocalEstoque, MovimentacaoEstoque, TipoMovimentacao } from '../types'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const dataCurta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const TONS: Record<TipoMovimentacao, StatusTone> = { entrada: 'success', transferencia: 'info', retirada: 'warning', devolucao: 'info', baixa: 'neutral', ajuste: 'warning' }

function detalhes(m: MovimentacaoEstoque) {
  const partes = [
    m.valorUnitario !== null && m.valorUnitario !== undefined ? `${formatMoney(m.valorUnitario)}/un` : null,
    m.fornecedor, m.notaFiscal ? `NF ${m.notaFiscal}` : null, m.lote ? `Lote ${m.lote}` : null,
    m.validade ? `Validade ${dataCurta.format(new Date(`${m.validade}T00:00:00Z`))}` : null, m.motivo,
  ].filter(Boolean)
  return partes.length ? partes.join(' · ') : '—'
}

export function MovimentacoesTabela({ query, itens, locais, mostrarItem = false, empty }: {
  query: UseQueryResult<MovimentacaoEstoque[]>
  itens: ItemEstoque[]
  locais: Map<string, LocalEstoque>
  mostrarItem?: boolean
  empty: { icon: ReactNode; title: string; description: string }
}) {
  const itemPorId = new Map(itens.map((i) => [i.id, i]))
  const columns: DataColumn<MovimentacaoEstoque>[] = [
    { key: 'quando', header: 'Quando', essential: true, cell: (m) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{dataHora.format(new Date(m.ocorridoEm))}</span> },
    { key: 'tipo', header: 'Tipo', cell: (m) => <StatusBadge tone={TONS[m.tipo] ?? 'neutral'}>{TIPO_MOV_LABEL[m.tipo] ?? m.tipo}</StatusBadge> },
    ...(mostrarItem ? [{ key: 'item', header: 'Item', cell: (m: MovimentacaoEstoque) => <span className="text-sm font-medium text-text-primary">{itemPorId.get(m.itemId)?.nome ?? 'Item indisponível'}</span> }] : []),
    { key: 'quantidade', header: 'Quantidade', align: 'right', cell: (m) => <span className="tabular-nums text-text-primary">{m.unidadeId ? '1 unidade' : `${formatQtd(m.quantidade)} ${itemPorId.get(m.itemId)?.unidade ?? ''}`.trim()}</span> },
    { key: 'trajeto', header: 'De / para', hideBelow: 'md', cell: (m) => <span className="text-text-secondary">{m.localOrigemId ? caminhoDoLocal(m.localOrigemId, locais) : '—'} <span aria-hidden="true">→</span><span className="sr-only">para</span> {m.localDestinoId ? caminhoDoLocal(m.localDestinoId, locais) : '—'}</span> },
    { key: 'detalhes', header: 'Detalhes', hideBelow: 'lg', cell: (m) => <span className="text-xs text-text-muted">{detalhes(m)}</span> },
  ]
  return <DataTable
    label="Movimentações do estoque"
    columns={columns}
    rows={query.data ?? []}
    getRowId={(m) => m.id}
    isLoading={query.isLoading}
    loadingLabel="Carregando movimentações"
    minWidth="720px"
    error={query.isError ? { message: 'Não foi possível carregar as movimentações.', onRetry: () => void query.refetch() } : null}
    empty={empty}
  />
}
