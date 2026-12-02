import type { UseQueryResult } from '@tanstack/react-query'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chartTooltipProps } from '@/components/charts/ChartTooltip'
import { pauseReasonLabel } from '@/features/maintenance/utils/pausa'
import { plural } from '@/lib/plural'
import type { ReportIndicators } from '../api/reports'
import { formatCount, formatHours, formatMetric, formatPercent } from '../components/report-format'
import type { DashboardSummary, WorkOrderStatus } from '../types'
import { PanelCard, PanelEmpty, PanelError, PanelLoading } from './PanelCard'

type IndicatorsQuery = Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError' | 'refetch'>
const WINDOW_CHIP = 'Últimos 30 dias'
const TICK = { fill: 'var(--text-secondary)', fontSize: 12 }

/** Rótulo do eixo X que quebra em linhas ("Em execução" vira duas) em vez de sobrepor o vizinho. */
function WrapTick({ x, y, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const words = String(payload?.value ?? '').split(' ')
  return <text x={x} y={y} textAnchor="middle" fill="var(--text-secondary)" fontSize={12}>{words.map((word, index) => <tspan key={word} x={x} dy={index === 0 ? 12 : 14}>{word}</tspan>)}</text>
}

const statusColors: Record<WorkOrderStatus, string> = {
  scheduled: 'var(--text-secondary)',
  inProgress: 'var(--warning)',
  completed: 'var(--primary)',
  canceled: 'var(--text-muted)',
}

/** OT por status: barras com o número no topo (retrato de agora). */
export function OtStatusCard({ data }: { data: DashboardSummary['workOrdersByStatus'] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0)
  return <PanelCard id="ot-status" title="OT por status" subtitle={`${formatCount(total)} ordens no total`} chip="Agora">
    <div role="img" aria-label={`Ordens de trabalho por status: ${data.map(({ label, count }) => `${label}: ${count}`).join(', ')}`} className="h-full min-h-40">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 22, right: 8, left: 0, bottom: 2 }} barCategoryGap="24%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" opacity={0.55} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={<WrapTick />} interval={0} height={44} />
          <YAxis axisLine={false} tickLine={false} tick={{ ...TICK, fill: 'var(--text-muted)' }} allowDecimals={false} width={34} />
          <Tooltip {...chartTooltipProps} formatter={(value) => [value, 'Ordens']} />
          <Bar dataKey="count" radius={[7, 7, 2, 2]} maxBarSize={72} isAnimationActive={false}>
            <LabelList dataKey="count" position="top" fill="var(--text-primary)" fontSize={14} fontWeight={700} />
            {data.map((entry) => <Cell key={entry.status} fill={statusColors[entry.status]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </PanelCard>
}

/** MTBF por setor (área), últimos 30 dias. */
export function MtbfCard({ query }: { query: IndicatorsQuery }) {
  const chartData = (query.data?.grupos ?? []).filter((g) => g.mtbfHoras != null && Number.isFinite(g.mtbfHoras)).map((g) => ({ sector: g.grupoNome, hours: g.mtbfHoras as number }))
  return <PanelCard id="mtbf" title="MTBF por setor" subtitle="Tempo médio entre falhas" chip={WINDOW_CHIP}>
    {query.isPending ? <PanelLoading label="Carregando MTBF por setor" />
      : query.isError ? <PanelError message="A série por setor está indisponível." onRetry={() => void query.refetch()} />
      : chartData.length === 0 ? <PanelEmpty title="Sem dados de MTBF por setor" hint="Aparecem quando houver chamados de falha no período." />
      : <div role="img" aria-label={`MTBF por setor nos últimos 30 dias: ${chartData.map(({ sector, hours }) => `${sector}: ${formatHours(hours)}`).join(', ')}`} className="h-full min-h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
            <defs><linearGradient id="mtbf-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.24} /><stop offset="95%" stopColor="var(--primary)" stopOpacity={0.015} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
            <XAxis dataKey="sector" axisLine={false} tickLine={false} tick={TICK} interval="preserveStartEnd" minTickGap={14} />
            <YAxis axisLine={false} tickLine={false} tick={{ ...TICK, fill: 'var(--text-muted)' }} tickFormatter={(value: number) => formatMetric(Number(value))} width={40} />
            <Tooltip {...chartTooltipProps} formatter={(value) => [formatHours(Number(value)), 'MTBF']} />
            <Area type="monotone" dataKey="hours" name="MTBF" stroke="var(--primary)" strokeWidth={2.5} fill="url(#mtbf-fill)" dot={{ r: 3, fill: 'var(--surface)', stroke: 'var(--primary)', strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>}
  </PanelCard>
}

const times = [
  { key: 'mttaHoras', label: 'MTTA', hint: 'Atendimento' },
  { key: 'mttrHoras', label: 'MTTR', hint: 'Resolução' },
  { key: 'mtbfHoras', label: 'MTBF', hint: 'Entre falhas' },
  { key: 'triagemHoras', label: 'Triagem', hint: 'Até iniciar' },
  { key: 'esperaPecaHoras', label: 'Espera de peça', hint: 'Em média' },
] as const

/** Tempos de manutenção (MTTA, MTTR, MTBF, triagem, espera de peça), resolvidos sem OT e espera por motivo de pausa. */
export function TimesCard({ query }: { query: IndicatorsQuery }) {
  const d = query.data
  const motivos = (d?.esperaPorMotivo ?? []).filter((m) => m.chamados > 0)
  const maxMotivo = Math.max(1, ...motivos.map((m) => m.horasMedias ?? 0))
  return <PanelCard id="times" title="Tempos de manutenção" subtitle="MTTA, MTTR, MTBF e esperas" chip={WINDOW_CHIP}>
    {query.isPending ? <PanelLoading label="Carregando tempos de manutenção" />
      : query.isError || !d ? <PanelError message="Não foi possível carregar os tempos." onRetry={() => void query.refetch()} />
      : <>
        <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
          {times.map(({ key, label, hint }) => <div key={key} className="min-w-0"><dt className="break-words text-xs dash:text-[13px] font-medium text-text-secondary">{label}</dt><dd className="text-[22px] font-bold leading-7 tabular-nums text-text-primary">{formatHours(d[key] ?? null)}</dd><p className="break-words text-xs dash:text-[13px] text-text-muted">{hint}</p></div>)}
          <div className="min-w-0"><dt className="break-words text-xs dash:text-[13px] font-medium text-text-secondary">Resolvidos sem OT</dt><dd className="text-[22px] font-bold leading-7 tabular-nums text-text-primary">{formatPercent(d.resolvidosSemOtPct ?? null)}</dd><p className="break-words text-xs dash:text-[13px] text-text-muted">{d.chamadosResolvidosSemOt == null ? 'Sem dado' : `${plural(d.chamadosResolvidosSemOt, 'chamado', 'chamados')}`}</p></div>
        </dl>
        <div className="mt-3 border-t border-border pt-2">
          <h3 className="text-xs dash:text-[13px] font-semibold text-text-secondary">Espera por motivo de pausa (média)</h3>
          {motivos.length === 0 ? <p className="mt-1 text-xs dash:text-[13px] text-text-muted">Nenhum chamado pausado no período.</p>
            : <ul aria-label="Espera por motivo" className="mt-1 space-y-1">{motivos.map((m) => <li key={m.motivo} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-2 text-xs dash:text-[13px]">
              <span className="break-words text-text-primary">{pauseReasonLabel(m.motivo)}</span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-bg"><span className="block h-full rounded-full bg-warning" style={{ width: `${((m.horasMedias ?? 0) / maxMotivo) * 100}%` }} /></span>
              <span className="tabular-nums text-text-secondary">{formatHours(m.horasMedias)} · {plural(m.chamados, 'chamado', 'chamados')}</span>
            </li>)}</ul>}
        </div>
      </>}
  </PanelCard>
}

/** Agenda das preventivas (Epic 27): aderência à data prevista e carga das próximas semanas. */
export function AgendaCard({ query }: { query: IndicatorsQuery }) {
  const a = query.data?.agendaPreventiva ?? null
  const semanas = a?.cargaPorSemana ?? []
  const maximo = Math.max(1, ...semanas.map((s) => s.agendadas + s.previstas))
  const data = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/')
  return <PanelCard id="agenda" title="Agenda das preventivas" subtitle="Aderência e carga por semana" chip="Próximas semanas">
    {query.isPending ? <PanelLoading label="Carregando a agenda das preventivas" />
      : query.isError ? <PanelError message="Não foi possível carregar a agenda." onRetry={() => void query.refetch()} />
      : !a ? <PanelEmpty title="Sem dados da agenda" hint="Aparece quando houver preventivas agendadas." />
      : <>
        <div role="group" aria-label="Aderência à data prevista"><p className="text-xs dash:text-[13px] font-medium text-text-secondary">Aderência à data prevista</p><p className="text-[32px] font-bold leading-9 tabular-nums text-text-primary">{formatPercent(a.percentualNaDataPrevista ?? null)}</p><p className="text-xs dash:text-[13px] text-text-muted">{a.feitasNaDataPrevista} de {a.concluidas} concluídas no dia previsto</p></div>
        <ol aria-label="Carga por semana" className="mt-2 space-y-1">{semanas.map((s) => <li key={s.inicio} className="grid grid-cols-[3rem_1fr_auto] items-center gap-2 text-xs dash:text-[13px]">
          <span className="text-text-secondary">{data(s.inicio)}</span>
          <span aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-bg"><span className="bg-primary" style={{ width: `${(s.agendadas / maximo) * 100}%` }} /><span className="bg-primary-soft" style={{ width: `${(s.previstas / maximo) * 100}%` }} /></span>
          <span className="tabular-nums text-text-primary">{plural(s.agendadas, 'agendada', 'agendadas')}{s.previstas ? ` + ${plural(s.previstas, 'prevista', 'previstas')}` : ''}</span>
        </li>)}</ol>
      </>}
  </PanelCard>
}
