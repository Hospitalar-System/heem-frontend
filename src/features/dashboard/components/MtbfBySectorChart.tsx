import type { UseQueryResult } from '@tanstack/react-query'
import { Activity, CalendarDays } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chartTooltipProps } from '@/components/charts/ChartTooltip'
import type { ReportIndicators } from '../api/reports'
import { formatHours } from './report-format'

type DashboardIndicatorsQuery = Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError'>

export function MtbfBySectorChart({ query, windowDays }: { query: DashboardIndicatorsQuery; windowDays: number }) {
  if (query.isPending) {
    return <section aria-label="Carregando MTBF por setor" aria-busy="true" className="h-[318px] animate-pulse rounded-xl border border-border bg-surface p-5" />
  }

  const chartData = (query.data?.grupos ?? [])
    .filter((group) => group.mtbfHoras != null && Number.isFinite(group.mtbfHoras))
    .map((group) => ({ sector: group.grupoNome, hours: group.mtbfHoras as number }))

  return (
    <section aria-labelledby="mtbf-sector-chart-title" className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04] xl:h-[318px] xl:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="mtbf-sector-chart-title" className="text-sm font-semibold text-text-primary">MTBF por setor</h2>
          <p className="mt-1 text-[11px] text-text-muted">Tempo médio entre falhas</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-bg px-2.5 py-1 text-[10px] font-medium text-text-secondary">
          <CalendarDays aria-hidden="true" size={11} /> Últimos {windowDays} dias
        </span>
      </div>

      {query.isError ? (
        <div role="status" className="grid h-[205px] place-items-center rounded-lg border border-dashed border-border bg-bg/40 px-5 text-center xl:h-[248px]">
          <p className="max-w-xs text-xs leading-5 text-text-muted">A série por setor está indisponível. Use a opção de tentar novamente nos indicadores de manutenção.</p>
        </div>
      ) : chartData.length === 0 ? (
        <div role="status" className="grid h-[205px] place-items-center rounded-lg border border-dashed border-border bg-bg/40 px-5 text-center xl:h-[248px]">
          <div className="flex flex-col items-center">
            <span className="mb-2 grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Activity aria-hidden="true" size={15} /></span>
            <p className="text-xs font-medium text-text-secondary">Sem dados de MTBF por setor</p>
            <p className="mt-1 text-[11px] text-text-muted">Os dados aparecerão quando houver medições no período.</p>
          </div>
        </div>
      ) : (
        <div
          role="img"
          aria-label={`MTBF por setor nos últimos ${windowDays} dias: ${chartData.map(({ sector, hours }) => `${sector}: ${formatHours(hours)}`).join(', ')}`}
          className="h-[205px] xl:h-[248px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="mtbf-sector-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.015} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
              <XAxis
                dataKey="sector"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                interval="preserveStartEnd"
                minTickGap={16}
                angle={chartData.length > 5 ? -18 : 0}
                textAnchor={chartData.length > 5 ? 'end' : 'middle'}
                height={chartData.length > 5 ? 42 : 24}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                tickFormatter={(value: number) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
                width={40}
              />
              <Tooltip {...chartTooltipProps} formatter={(value) => [formatHours(Number(value)), 'MTBF']} />
              <Area
                type="monotone"
                dataKey="hours"
                name="MTBF"
                stroke="var(--primary)"
                strokeWidth={2.5}
                fill="url(#mtbf-sector-fill)"
                activeDot={{ r: 5, fill: 'var(--surface)', stroke: 'var(--primary)', strokeWidth: 2 }}
                dot={{ r: 3, fill: 'var(--surface)', stroke: 'var(--primary)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
