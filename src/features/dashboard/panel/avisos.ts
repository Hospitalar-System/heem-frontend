import type { UseQueryResult } from '@tanstack/react-query'
import { plural } from '@/lib/plural'
import type { ReportIndicators } from '../api/reports'
import type { useDashboardExtras } from '../api/panel'
import { formatCount, formatMetric, formatPercent } from '../components/report-format'
import type { DashboardSummary } from '../types'

type IndicatorsQuery = Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError'>
type Extras = ReturnType<typeof useDashboardExtras>
type Tone = 'neutral' | 'warning' | 'danger'
export interface Aviso { key: string; label: string; value: string; note?: string; tone: Tone; to?: string }

const DIA_MS = 86_400_000

/** Contratos de SLA (35.1) que vencem nos próximos 30 dias, pela política aplicada em cada hospital. */
export function contratosVencendo(lista: NonNullable<ReportIndicators['slaPorHospital']>, now = Date.now()) {
  return lista.filter((h) => h.politica === 'contrato' && h.vigenciaFim && Date.parse(`${h.vigenciaFim}T23:59:59`) - now <= 30 * DIA_MS).length
}

const loading = '…'
const unknown = '—'

/** Avisos do administrador (Epics 22 a 30 e 33 que não cabem nos cartões): um chip por tema, com o número e o destino. */
export function avisosDoAdmin(summary: DashboardSummary, ind: IndicatorsQuery, extras: Extras, now = Date.now()): Aviso[] {
  const d = ind.data
  const pick = (q: { isPending: boolean; isError: boolean }, ok: string) => (q.isPending ? loading : q.isError ? unknown : ok)
  const sla = d?.slaPorHospital ?? null
  const notDone = extras.notDone.data
  const pecas = Array.isArray(extras.parts.data) ? extras.parts.data : undefined
  const ratings = extras.ratings.data
  const estoque = d?.estoque ?? null
  return [
    { key: 'emprestimos', label: 'Empréstimos em atraso', value: pick(ind, d?.emprestimos ? formatCount(d.emprestimos.atrasados) : unknown), note: d?.emprestimos ? `${formatCount(d.emprestimos.abertos)} em aberto` : undefined, tone: (d?.emprestimos?.atrasados ?? 0) > 0 ? 'danger' : 'neutral', to: '/assets?emprestimo=atrasado' },
    { key: 'contratos', label: 'Contratos de SLA vencendo', value: pick(ind, sla ? formatCount(contratosVencendo(sla, now)) : unknown), note: 'em 30 dias', tone: sla && contratosVencendo(sla, now) > 0 ? 'warning' : 'neutral', to: '/hospitals' },
    { key: 'nao-realizadas', label: 'Visitas não realizadas', value: pick(extras.notDone, notDone ? formatCount(notDone.naoRealizadas) : unknown), note: notDone ? `${formatCount(notDone.emUsoSeguidas?.length ?? 0)} equip. em uso seguidas` : undefined, tone: (notDone?.emUsoSeguidas?.length ?? 0) > 0 ? 'warning' : 'neutral', to: '/reports' },
    { key: 'reincidentes', label: 'Equipamentos reincidentes', value: pick(extras.recurrent, extras.recurrent.data ? formatCount((extras.recurrent.data.equipamentos?.length ?? 0)) : unknown), tone: (extras.recurrent.data?.equipamentos?.length ?? 0) > 0 ? 'warning' : 'neutral', to: '/reports' },
    { key: 'sem-ot', label: 'Resolvidos sem OT', value: pick(ind, formatPercent(d?.resolvidosSemOtPct ?? null)), note: d?.chamadosResolvidosSemOt == null ? undefined : plural(d.chamadosResolvidosSemOt, 'chamado', 'chamados'), tone: 'neutral', to: '/tickets' },
    { key: 'preventiva', label: 'Chamados de preventiva', value: pick(ind, d?.chamadosDePreventiva ? formatCount(d.chamadosDePreventiva.manuais + d.chamadosDePreventiva.automaticos) : unknown), note: d?.chamadosDePreventiva ? `${formatCount(d.chamadosDePreventiva.automaticos)} automáticos` : undefined, tone: 'neutral', to: '/tickets' },
    { key: 'pecas', label: 'Peças trocadas', value: pick(extras.parts, pecas ? formatCount(pecas.reduce((sum, p) => sum + p.pecas, 0)) : unknown), note: pecas ? plural(pecas.reduce((sum, p) => sum + p.trocas, 0), 'troca', 'trocas') : undefined, tone: 'neutral', to: '/reports' },
    { key: 'avaliacao', label: 'Avaliação média', value: pick(extras.ratings, ratings?.media == null ? unknown : `${formatMetric(ratings.media)} / 5`), note: ratings ? plural(ratings.quantidade, 'avaliação', 'avaliações') : undefined, tone: 'neutral', to: '/reports' },
    { key: 'documentos', label: 'Documentos vencendo', value: formatCount(summary.expiringDocuments), note: `em ${summary.expiringDocumentsWithinDays} dias`, tone: summary.expiringDocuments > 0 ? 'warning' : 'neutral', to: '/assets?documentos=vencendo' },
    { key: 'estoque', label: 'Estoque em alerta', value: pick(ind, estoque ? formatCount(estoque.itensAbaixoDoMinimo + estoque.lotesVencendo) : unknown), note: estoque ? `${formatCount(estoque.itensAbaixoDoMinimo)} abaixo do mínimo` : undefined, tone: estoque && estoque.itensAbaixoDoMinimo + estoque.lotesVencendo > 0 ? 'warning' : 'neutral', to: '/estoque/alertas' },
  ]
}

/** Avisos dos demais papéis: só o que o agregado do dashboard já traz. */
export function avisosBasicos(summary: DashboardSummary): Aviso[] {
  return [
    { key: 'sla', label: 'SLAs vencidos', value: formatCount(summary.overdueSla), tone: summary.overdueSla > 0 ? 'danger' : 'neutral', to: '/tickets' },
    { key: 'criticos', label: 'Chamados críticos', value: formatCount(summary.criticalTicketsOpen), tone: summary.criticalTicketsOpen > 0 ? 'danger' : 'neutral', to: '/tickets' },
    { key: 'documentos', label: 'Documentos vencendo', value: formatCount(summary.expiringDocuments), note: `em ${summary.expiringDocumentsWithinDays} dias`, tone: summary.expiringDocuments > 0 ? 'warning' : 'neutral', to: '/assets?documentos=vencendo' },
  ]
}
