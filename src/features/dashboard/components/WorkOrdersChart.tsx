import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useId } from 'react'
import { chartTooltipProps } from '@/components/charts/ChartTooltip'
import type { DashboardSummary, WorkOrderStatus } from '../types'

const statusColors: Record<WorkOrderStatus, string> = {
  scheduled: 'var(--text-secondary)',
  inProgress: 'var(--warning)',
  completed: 'var(--primary)',
  canceled: 'var(--text-muted)',
}

export function WorkOrdersChart({ data }: { data: DashboardSummary['workOrdersByStatus'] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0)
  const chartId = useId().replaceAll(':', '')
  const gradientIds: Record<WorkOrderStatus, string> = {
    scheduled: `${chartId}-scheduled`,
    inProgress: `${chartId}-in-progress`,
    completed: `${chartId}-completed`,
    canceled: `${chartId}-canceled`,
  }

  return (
    <section aria-labelledby="work-orders-chart-title" className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04] xl:h-[318px] xl:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="work-orders-chart-title" className="text-sm font-semibold text-text-primary">OT por status</h2>
          <p className="mt-1 text-[11px] text-text-muted">Distribuição das ordens de trabalho</p>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-bg px-2.5 py-1 text-[10px] font-medium tabular-nums text-text-secondary">
          {total.toLocaleString('pt-BR')} ordens
        </span>
      </div>
      <div role="img" aria-label={`Ordens de trabalho por status: ${data.map(({ label, count }) => `${label}: ${count}`).join(', ')}`} className="h-[205px] xl:h-[248px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 12, left: 0, bottom: 2 }} barCategoryGap="28%">
            <defs>
              {(Object.keys(statusColors) as WorkOrderStatus[]).map((status) => (
                <linearGradient key={status} id={gradientIds[status]} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={statusColors[status]} stopOpacity={0.96} />
                  <stop offset="100%" stopColor={statusColors[status]} stopOpacity={0.72} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" opacity={0.55} />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} tickMargin={9} interval={0} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} allowDecimals={false} width={38} />
            <Tooltip {...chartTooltipProps} formatter={(value) => [value, 'Ordens']} />
            <Bar dataKey="count" radius={[7, 7, 2, 2]} maxBarSize={68}>
              <LabelList dataKey="count" position="top" fill="var(--text-primary)" fontSize={11} fontWeight={600} />
              {data.map((entry) => <Cell key={entry.status} fill={`url(#${gradientIds[entry.status]})`} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
