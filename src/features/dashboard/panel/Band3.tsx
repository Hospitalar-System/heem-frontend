import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge'
import { TicketSlaBadge } from '@/features/maintenance/components/TicketSlaBadge'
import { formatBRL } from '@/lib/money'
import { plural } from '@/lib/plural'
import type { ReportIndicators } from '../api/reports'
import { formatCount, formatMetric, formatPercent } from '../components/report-format'
import type { DashboardSummary, TicketSeverity } from '../types'
import { PanelCard, PanelEmpty, PanelError, PanelLoading } from './PanelCard'

type IndicatorsQuery = Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError' | 'refetch'>
const WINDOW_CHIP = 'Últimos 30 dias'

const severityLabels: Record<TicketSeverity, string> = { critical: 'Crítica', high: 'Alta', medium: 'Média', low: 'Baixa' }
const severityColors: Record<TicketSeverity, string> = { critical: 'var(--danger)', high: 'var(--warning)', medium: 'var(--severity-medium)', low: 'var(--text-secondary)' }
const severityOrder: TicketSeverity[] = ['critical', 'high', 'medium', 'low']

function Row({ label, value, to, tone = 'neutral', compact = false }: { label: string; value: string; to?: string; tone?: 'neutral' | 'danger' | 'warning'; compact?: boolean }) {
  const color = tone === 'danger' ? 'text-danger' : tone === 'warning' ? 'text-warning' : 'text-text-primary'
  const body = <><span className="min-w-0 flex-1 break-words text-sm text-text-secondary">{label}</span><span className={`text-base font-bold tabular-nums ${color}`}>{value}</span></>
  return to
    ? <Link to={to} className={`flex items-baseline gap-2 rounded px-1 outline-none ${compact ? 'py-0' : 'py-0.5'} hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary`}>{body}</Link>
    : <div className="flex items-baseline gap-2 px-1 py-0.5">{body}</div>
}

/** Atenção: chamados abertos por severidade e o que exige ação (SLA vencido, preventivas atrasadas, documentos vencendo). */
export function AttentionCard({ data }: { data: DashboardSummary }) {
  const severities = severityOrder.map((severity) => ({ severity, count: data.emergenciesBySeverity.find((i) => i.severity === severity)?.count ?? 0 }))
  const totalOpen = severities.reduce((sum, i) => sum + i.count, 0)
  const maxCount = Math.max(...severities.map((i) => i.count), 1)
  return <PanelCard id="attention" title="Atenção" subtitle={`${plural(totalOpen, 'chamado', 'chamados')} em aberto agora`}>
    <ul aria-label="Chamados por severidade" className="space-y-0.5">
      {severities.map(({ severity, count }) => <li key={severity} className="flex items-center gap-2">
        <span aria-hidden="true" data-testid={`severity-marker-${severity}`} className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: severityColors[severity] }} />
        <span className="w-14 shrink-0 text-sm text-text-secondary">{severityLabels[severity]}</span>
        <div role="progressbar" aria-label={`Chamados ${severityLabels[severity]}`} aria-valuemin={0} aria-valuemax={maxCount} aria-valuenow={count} aria-valuetext={`${plural(count, 'chamado', 'chamados')} ${severityLabels[severity].toLocaleLowerCase('pt-BR')}`} className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-bg"><div aria-hidden="true" data-testid={`severity-bar-${severity}`} className="h-full rounded-full" style={{ width: `${count === 0 ? 0 : (count / maxCount) * 100}%`, backgroundColor: severityColors[severity] }} /></div>
        <span className="w-6 shrink-0 text-right text-[15px] font-bold leading-5 tabular-nums" style={{ color: severityColors[severity] }}>{formatCount(count)}</span>
      </li>)}
    </ul>
    <div role="group" aria-label="Itens que exigem atenção" className="mt-1.5 border-t border-border pt-1">
      <Row label="SLAs vencidos" value={formatCount(data.overdueSla)} tone={data.overdueSla > 0 ? 'danger' : 'neutral'} to="/tickets" compact />
      <Row label="Preventivas atrasadas" value={formatCount(data.overduePreventiveWorkOrders)} tone={data.overduePreventiveWorkOrders > 0 ? 'warning' : 'neutral'} to="/work-orders" compact />
      <Row label={`Documentos vencendo em ${data.expiringDocumentsWithinDays} dias`} value={formatCount(data.expiringDocuments)} tone={data.expiringDocuments > 0 ? 'warning' : 'neutral'} to="/assets?documentos=vencendo" compact />
    </div>
  </PanelCard>
}

/** Estoque (Epic 30): alertas, valor parado e mais usados. Só o administrador. */
export function StockCard({ query }: { query: IndicatorsQuery }) {
  const e = query.data?.estoque ?? null
  const maisUsados = Array.isArray(e?.maisUsados) ? e.maisUsados.slice(0, 3) : []
  return <PanelCard id="stock" title="Estoque" subtitle="Alertas e consumo" chip={WINDOW_CHIP}>
    {query.isPending ? <PanelLoading label="Carregando o estoque" />
      : query.isError ? <PanelError message="Não foi possível carregar o estoque." onRetry={() => void query.refetch()} />
      : !e ? <PanelEmpty title="Sem dados de estoque" hint="Aparecem quando houver itens e movimentações." />
      : <>
        <div className="space-y-0.5">
          <Row label="Abaixo do mínimo" value={formatCount(e.itensAbaixoDoMinimo)} tone={e.itensAbaixoDoMinimo > 0 ? 'warning' : 'neutral'} to="/estoque/alertas" />
          <Row label="Lotes vencendo" value={formatCount(e.lotesVencendo)} tone={e.lotesVencendo > 0 ? 'warning' : 'neutral'} to="/estoque/alertas" />
          <Row label="Pendentes de devolução" value={formatCount(e.retiradasPendentes)} to="/estoque/retiradas" />
          <Row label="Valor parado" value={e.valorParado == null ? '—' : formatBRL(e.valorParado)} />
        </div>
        <div className="mt-2 border-t border-border pt-2">
          <h3 className="text-xs dash:text-[13px] font-semibold text-text-secondary">Mais usados no período</h3>
          {maisUsados.length === 0 ? <p className="mt-1 text-xs dash:text-[13px] text-text-muted">Nenhuma retirada ou baixa no período.</p>
            : <ol aria-label="Itens mais usados" className="mt-1 space-y-0.5 text-xs dash:text-[13px]">{maisUsados.map((i, index) => <li key={i.itemId} className="flex justify-between gap-2"><span title={`${index + 1}. ${i.nome}`} className="min-w-0 truncate text-text-primary">{index + 1}. {i.nome}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatCount(i.quantidade)} {i.unidade}</span></li>)}</ol>}
        </div>
      </>}
  </PanelCard>
}

/** Custos e orçamentos (Epics 28 e 32). Só o administrador. */
export function CostsCard({ query }: { query: IndicatorsQuery }) {
  const c = query.data?.custos ?? null
  const o = query.data?.orcamentos ?? null
  const maisCaros = (c?.maisCaros ?? []).slice(0, 3)
  return <PanelCard id="costs" title="Custos e orçamentos" subtitle="Manutenção e aprovações" chip={WINDOW_CHIP}>
    {query.isPending ? <PanelLoading label="Carregando custos e orçamentos" />
      : query.isError ? <PanelError message="Não foi possível carregar custos e orçamentos." onRetry={() => void query.refetch()} />
      : !c && !o ? <PanelEmpty title="Sem custos nem orçamentos" hint="Aparecem quando houver lançamentos ou orçamentos no período." />
      : <>
        <div className="space-y-0.5">
          <Row label="Custo no período" value={c ? formatBRL(c.custoPeriodo) : '—'} to="/custos" />
          <Row label="Equipamentos acima do limite" value={c ? formatCount(c.acimaDoLimite) : '—'} tone={c && c.acimaDoLimite > 0 ? 'warning' : 'neutral'} to="/custos" />
          <Row label="Orçamentos aguardando" value={o ? formatCount(o.aguardandoAprovacao) : '—'} tone={o && o.aguardandoAprovacao > 0 ? 'warning' : 'neutral'} />
          <Row label="Taxa de aprovação" value={o ? formatPercent(o.taxaAprovacaoPercentual ?? null) : '—'} />
          <Row label="Valor aprovado" value={o ? formatBRL(o.valorAprovadoNoPeriodo) : '—'} />
        </div>
        {maisCaros.length ? <div className="mt-2 border-t border-border pt-2"><h3 className="text-xs dash:text-[13px] font-semibold text-text-secondary">Mais caros</h3><ol aria-label="Equipamentos mais caros" className="mt-1 space-y-0.5 text-xs dash:text-[13px]">{maisCaros.map((i, index) => <li key={i.equipamentoId} className="flex justify-between gap-2"><span title={`${index + 1}. ${i.codigo} · ${i.nome}`} className="min-w-0 truncate text-text-primary">{index + 1}. {i.codigo} · {i.nome}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatBRL(i.valor)}</span></li>)}</ol></div> : null}
      </>}
  </PanelCard>
}

/** Produtividade (23.3): top 5 técnicos por OTs concluídas. Lê `produtividade` dos indicadores; "—" até o backend enviar. */
export function ProductivityCard({ query }: { query: IndicatorsQuery }) {
  const lista = (query.data?.produtividadeTecnicos ?? []).slice(0, 5)
  const max = Math.max(1, ...lista.map((t) => t.otsConcluidas))
  return <PanelCard id="productivity" title="Produtividade" subtitle="OTs concluídas por técnico" chip={WINDOW_CHIP}>
    {query.isPending ? <PanelLoading label="Carregando a produtividade" />
      : query.isError ? <PanelError message="Não foi possível carregar a produtividade." onRetry={() => void query.refetch()} />
      : lista.length === 0 ? <PanelEmpty title="—" hint="Sem OTs concluídas por técnico no período (ou o dado ainda não chegou)." />
      : <ol aria-label="Produtividade dos técnicos" className="space-y-1.5">{lista.map((t, index) => <li key={t.tecnicoId}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm"><span className="min-w-0 break-words text-text-primary">{index + 1}. {t.nome}</span><span className="shrink-0 tabular-nums text-text-secondary"><span className="font-bold text-text-primary">{formatCount(t.otsConcluidas)}</span> · {t.tempoMedioExecucaoMin == null ? 'sem tempo' : `${formatMetric(t.tempoMedioExecucaoMin)} min`}</span></div>
        <div aria-hidden="true" className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full bg-primary" style={{ width: `${(t.otsConcluidas / max) * 100}%` }} /></div>
      </li>)}</ol>}
  </PanelCard>
}

const estadoLabels: Record<string, string> = { ativo: 'Apto', nao_apto: 'Não apto', em_manutencao: 'Em manutenção', desativado: 'Desativado', inativo: 'Inativo', descartado: 'Descartado', obsoleto: 'Obsoleto' }
const estadoColors: Record<string, string> = { ativo: 'var(--primary)', nao_apto: 'var(--danger)', em_manutencao: 'var(--warning)', obsoleto: 'var(--obsoleto)' }
/** Estado desconhecido aparece cru (humanizado), nunca some. */
const estadoLabel = (estado: string) => estadoLabels[estado] ?? estado.replaceAll('_', ' ')

/** Parque por estado (24.3): equipamentos hoje por estado. Lê `parquePorEstado` dos indicadores; "—" até o backend enviar. */
export function ParkCard({ query }: { query: IndicatorsQuery }) {
  const lista = query.data?.parquePorEstado ?? []
  const total = lista.reduce((sum, i) => sum + i.quantidade, 0)
  return <PanelCard id="park" title="Parque" subtitle={total ? `${formatCount(total)} equipamentos` : 'Equipamentos por estado'} chip="Agora">
    {query.isPending ? <PanelLoading label="Carregando o parque" />
      : query.isError ? <PanelError message="Não foi possível carregar o parque." onRetry={() => void query.refetch()} />
      : lista.length === 0 ? <PanelEmpty title="—" hint="O parque por estado ainda não chegou." />
      : <ul aria-label="Equipamentos por estado" className="space-y-1.5">{lista.map((i) => <li key={i.estado}>
        <div className="flex items-center gap-2 text-sm"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: estadoColors[i.estado] ?? 'var(--text-muted)' }} /><span className="min-w-0 flex-1 break-words text-text-secondary">{estadoLabel(i.estado)}</span><span className="font-bold tabular-nums text-text-primary">{formatCount(i.quantidade)}</span><span className="w-12 text-right text-xs dash:text-[13px] tabular-nums text-text-muted">{total ? formatPercent((i.quantidade / total) * 100) : '—'}</span></div>
      </li>)}</ul>}
  </PanelCard>
}

const severityStyle: Record<TicketSeverity, { label: string; tone: StatusTone }> = {
  critical: { label: 'Crítica', tone: 'danger' }, high: { label: 'Alta', tone: 'warning' }, medium: { label: 'Média', tone: 'neutral' }, low: { label: 'Baixa', tone: 'success' },
}

/** Chamados recentes: os últimos do agregado (com a busca do cabeçalho). */
export function RecentTicketsCard({ tickets, query }: { tickets: DashboardSummary['recentTickets']; query: string }) {
  const search = query.trim().toLocaleLowerCase('pt-BR')
  const visible = tickets.filter((t) => [t.code, t.statusLabel].some((v) => v.toLocaleLowerCase('pt-BR').includes(search)))
  return <PanelCard id="recent-tickets" title="Chamados recentes" subtitle="Últimos abertos" chip="Agora" bodyClassName="-mx-1">
    <table className="w-full border-collapse text-left text-xs dash:text-[13px] tabular-nums">
      <thead className="table-head text-xs dash:text-[13px]"><tr className="h-7"><th scope="col" className="px-1 font-medium">Chamado</th><th scope="col" className="px-1 font-medium">Severidade</th><th scope="col" className="px-1 font-medium">SLA</th><th scope="col" className="px-1 font-medium">Status</th></tr></thead>
      <tbody className="[&_*]:text-xs dash:[&_*]:text-[13px]">
        {visible.map((t) => {
          const s = t.severity ? severityStyle[t.severity] : null
          return <tr key={t.id} className="row-divider h-9 hover:bg-surface-hi">
            <td className="px-1"><Link to={`/tickets/${t.id}`} className="rounded text-text-secondary outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary">{t.code}</Link><span className="block whitespace-nowrap text-xs dash:text-[13px] text-text-muted">{t.openedShort}</span></td>
            <td className="px-1">{s ? <StatusBadge tone={s.tone}>{s.label}</StatusBadge> : <span className="text-text-muted">—</span>}</td>
            <td className="px-1">{t.slaStatus ? <TicketSlaBadge status={t.slaStatus} /> : <span className="text-text-muted">—</span>}</td>
            <td className="whitespace-nowrap px-1 text-text-primary">{t.statusLabel}</td>
          </tr>
        })}
        {visible.length === 0 && <tr><td colSpan={4} className="h-16 px-1 text-center text-text-muted">{tickets.length === 0 ? 'Nenhum chamado recente.' : 'Nenhum chamado corresponde à busca.'}</td></tr>}
      </tbody>
    </table>
    <Link to="/tickets" className="mt-1 inline-flex min-h-6 items-center gap-1 rounded px-1 text-xs dash:text-[13px] font-medium text-primary outline-none hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-primary">Ver todos <ArrowRight aria-hidden="true" size={13} /></Link>
  </PanelCard>
}
