import type { UseQueryResult } from '@tanstack/react-query'
import type { ReportIndicators } from '../api/reports'
import type { DashboardSummary } from '../types'
import { plural } from '@/lib/plural'
import { Slot } from './PanelCard'
import { formatCount, formatMetric, formatPercent } from '../components/report-format'

type IndicatorsQuery = Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError'>
type Tone = 'neutral' | 'danger' | 'warning' | 'success'

const NO_COMPARISON = 'Sem comparação ainda'
const toneClass: Record<Tone, string> = { neutral: 'text-text-primary', danger: 'text-danger', warning: 'text-warning', success: 'text-text-primary' }
const pillClass: Record<Tone, string> = { neutral: 'badge-neutral', danger: 'badge-danger', warning: 'badge-warning', success: 'badge-success' }
const dotClass: Record<Tone, string> = { neutral: 'bg-text-muted', danger: 'bg-danger', warning: 'bg-warning', success: 'bg-primary' }

function Kpi({ label, value, note, noteTone = 'neutral', valueTone = 'neutral', loading = false }: { label: string; value: string; note: string; noteTone?: Tone; valueTone?: Tone; loading?: boolean }) {
  return <Slot span={3}><article aria-label={label} aria-busy={loading || undefined} className="flex h-full min-w-0 flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04]">
    <h2 className="break-words text-sm font-medium leading-4 text-text-secondary">{label}</h2>
    {loading ? <div className="h-11 w-24 animate-pulse rounded bg-bg" /> : <p className={`text-[40px] font-bold leading-[44px] tracking-tight tabular-nums ${toneClass[valueTone]}`}>{value}</p>}
    <p title={note} className={`inline-flex w-fit max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium leading-4 ${pillClass[noteTone]}`}><span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dotClass[noteTone]}`} /><span className="truncate">{note}</span></p>
  </article></Slot>
}

/**
 * Faixa 1 (Epic 31): os seis números dominantes. Os quatro primeiros vêm do agregado do dashboard; SLA e assinaturas, dos
 * indicadores (30 dias). Sem dado, o cartão fica com "—" e diz por quê; nunca some.
 */
export function KpiRow({ data, indicators }: { data: DashboardSummary; indicators: IndicatorsQuery }) {
  const sla = indicators.data?.slaResolucaoPct ?? null
  const slaAtendimento = indicators.data?.slaAtendimentoPct ?? null
  const assinaturas = indicators.data?.assinaturasPendentes ?? null
  const totalAssinaturas = assinaturas ? assinaturas.ots + assinaturas.chamados + assinaturas.campanhas : null
  const indicatorsNote = indicators.isError ? 'Indicadores indisponíveis' : 'Sem dado no período'
  const change = data.activeEquipmentChangePercent
  return <>
    <Kpi label="Equipamentos ativos" value={formatCount(data.activeEquipment)} note={change === null ? NO_COMPARISON : `${change > 0 ? '+' : change < 0 ? '−' : ''}${formatMetric(Math.abs(change))}% vs mês ant.`} />
    <Kpi label="OT em aberto" value={formatCount(data.openWorkOrders)} note={data.newWorkOrdersToday === null ? `${formatCount(data.inExecutionWorkOrders)} em execução` : `${formatCount(data.newWorkOrdersToday)} ${data.newWorkOrdersToday === 1 ? 'nova OT' : 'novas OTs'} hoje`} noteTone={data.newWorkOrdersToday === null ? 'warning' : 'neutral'} />
    <Kpi label="Chamados abertos" value={formatCount(data.openTickets)} note={`${plural(data.criticalTicketsOpen, 'crítico', 'críticos')} em aberto`} noteTone={data.criticalTicketsOpen > 0 ? 'danger' : 'success'} />
    <Kpi label="SLA de resolução no prazo" value={formatPercent(sla)} loading={indicators.isPending} note={sla === null ? indicatorsNote : `Atend. ${formatPercent(slaAtendimento)}`} noteTone={sla === null ? 'neutral' : sla >= 90 ? 'success' : sla >= 75 ? 'warning' : 'danger'} />
    <Kpi label="Preventivas atrasadas" value={formatCount(data.overduePreventiveWorkOrders)} valueTone={data.overduePreventiveWorkOrders > 0 ? 'warning' : 'neutral'} note={data.overduePreventiveWorkOrders > 0 ? 'Agende as pendentes' : 'Preventivas em dia'} noteTone={data.overduePreventiveWorkOrders > 0 ? 'warning' : 'success'} />
    <Kpi label="Assinaturas pendentes" value={formatCount(totalAssinaturas)} loading={indicators.isPending} note={assinaturas ? `${assinaturas.ots} OT · ${assinaturas.chamados} ch. · ${assinaturas.campanhas} camp.` : indicatorsNote} noteTone={totalAssinaturas ? 'warning' : 'neutral'} valueTone={totalAssinaturas ? 'warning' : 'neutral'} />
  </>
}
