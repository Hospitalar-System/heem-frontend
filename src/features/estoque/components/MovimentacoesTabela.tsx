import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { UseQueryResult } from '@tanstack/react-query'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { caminhoDoLocal, FINALIDADE_LABEL, formatMoney, formatQtd, MOTIVO_NAO_DEVOLVIDO_LABEL, TIPO_MOV_LABEL } from '../api/estoque'
import type { ItemEstoque, LocalEstoque, MovimentacaoEstoque, TipoMovimentacao } from '../types'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const dataCurta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const TONS: Record<TipoMovimentacao, StatusTone> = { entrada: 'success', transferencia: 'info', retirada: 'warning', devolucao: 'info', baixa: 'neutral', ajuste: 'warning' }

/** "Para quê" da retirada ou da baixa: OT e chamado viram link para o detalhe. */
export function FinalidadeLink({ m }: { m: Pick<MovimentacaoEstoque, 'finalidade' | 'finalidadeTexto' | 'ordemTrabalhoId' | 'chamadoId'> }) {
  if (m.ordemTrabalhoId) return <Link to={`/work-orders/${m.ordemTrabalhoId}`} className="font-medium text-primary underline">OT</Link>
  if (m.chamadoId) return <Link to={`/tickets/${m.chamadoId}`} className="font-medium text-primary underline">Chamado</Link>
  if (m.finalidade === 'uso_geral') return <>{m.finalidadeTexto ? `Uso geral: ${m.finalidadeTexto}` : 'Uso geral'}</>
  return <>{m.finalidade ? FINALIDADE_LABEL[m.finalidade] : null}</>
}

function detalhes(m: MovimentacaoEstoque): ReactNode {
  const partes: ReactNode[] = [
    m.valorUnitario !== null && m.valorUnitario !== undefined ? `${formatMoney(m.valorUnitario)}/un` : null,
    m.fornecedor, m.notaFiscal ? `NF ${m.notaFiscal}` : null, m.lote ? `Lote ${m.lote}` : null,
    m.validade ? `Validade ${dataCurta.format(new Date(`${m.validade}T00:00:00Z`))}` : null, m.motivo,
    // 30.4/30.5/30.7: para quê, o que não voltou, onde foi instalada e a contagem que gerou o ajuste
    m.finalidade || m.ordemTrabalhoId || m.chamadoId ? <>Para: <FinalidadeLink m={m} /></> : null,
    m.naoDevolvido && Number(m.naoDevolvido) > 0 ? `Não voltou: ${formatQtd(m.naoDevolvido)}${m.motivoNaoDevolvido ? ` (${MOTIVO_NAO_DEVOLVIDO_LABEL[m.motivoNaoDevolvido].toLowerCase()})` : ''}` : null,
    m.tipo === 'baixa' && m.equipamentoId ? 'Instalada no equipamento' : null,
    m.contagemId ? 'Ajuste da contagem' : null,
  ].filter(Boolean)
  if (!partes.length) return '—'
  return partes.map((p, i) => <span key={i}>{i ? ' · ' : ''}{p}</span>)
}

export function MovimentacoesTabela({ query, itens, locais, mostrarItem = false, empty }: {
  query: UseQueryResult<MovimentacaoEstoque[]>
  itens: ItemEstoque[]
  locais: Map<string, LocalEstoque>
  mostrarItem?: boolean
  empty: { icon: ReactNode; title: string; description: string }
}) {
  const usuarios = useTenantUsers()
  const nomeDe = new Map((usuarios.data ?? []).map((u) => [u.id, u.nome]))
  const itemPorId = new Map(itens.map((i) => [i.id, i]))
  const unidadeDe = (m: MovimentacaoEstoque) => itemPorId.get(m.itemId)?.unidade ?? 'un'
  const quantidade = (m: MovimentacaoEstoque) => `${formatQtd(m.unidadeId ? 1 : m.quantidade)} ${unidadeDe(m)}`
  const local = (id: string | null) => caminhoDoLocal(id, locais)
  const quem = (m: MovimentacaoEstoque) => (m.autorId && nomeDe.get(m.autorId)) || 'Técnico'
  // Só a transferência é "origem → destino"; entrada e devolução dizem para onde; retirada e baixa, com quem ficou.
  const trajeto = (m: MovimentacaoEstoque) => {
    if (m.tipo === 'transferencia') return `${local(m.localOrigemId)} → ${local(m.localDestinoId)}`
    if (m.tipo === 'retirada' || m.tipo === 'baixa') return `${local(m.localOrigemId)} → ${m.tipo === 'baixa' && m.equipamentoId ? 'equipamento' : quem(m)}`
    if (m.localDestinoId) return `Para ${local(m.localDestinoId)}`
    if (m.localOrigemId) return `De ${local(m.localOrigemId)}`
    return '—'
  }
  const columns: DataColumn<MovimentacaoEstoque>[] = [
    { key: 'quando', header: 'Quando', essential: true, cell: (m) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{dataHora.format(new Date(m.ocorridoEm))}</span> },
    { key: 'tipo', header: 'Tipo', cell: (m) => <StatusBadge tone={TONS[m.tipo] ?? 'neutral'}>{TIPO_MOV_LABEL[m.tipo] ?? m.tipo}</StatusBadge> },
    ...(mostrarItem ? [{ key: 'item', header: 'Item', cell: (m: MovimentacaoEstoque) => <span className="text-sm font-medium text-text-primary">{itemPorId.get(m.itemId)?.nome ?? 'Item indisponível'}</span> }] : []),
    { key: 'quantidade', header: 'Quantidade', align: 'right', cell: (m) => <span className="whitespace-nowrap tabular-nums text-text-primary">{quantidade(m)}</span> },
    { key: 'trajeto', header: 'De / para', hideBelow: 'md', cell: (m) => <span className="text-text-secondary">{trajeto(m)}</span> },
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
    mobileCard={(m) => <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="whitespace-nowrap text-text-secondary">{dataHora.format(new Date(m.ocorridoEm))}</span>
        <StatusBadge tone={TONS[m.tipo] ?? 'neutral'}>{TIPO_MOV_LABEL[m.tipo] ?? m.tipo}</StatusBadge>
      </div>
      <p className="mt-1 flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{mostrarItem ? itemPorId.get(m.itemId)?.nome ?? 'Item' : trajeto(m)}</span><span className="whitespace-nowrap tabular-nums font-semibold text-text-primary">{quantidade(m)}</span></p>
      {mostrarItem ? <p className="mt-0.5 text-text-secondary">{trajeto(m)}</p> : null}
      <p className="mt-0.5 text-text-muted">{detalhes(m)}</p>
    </>}
  />
}
