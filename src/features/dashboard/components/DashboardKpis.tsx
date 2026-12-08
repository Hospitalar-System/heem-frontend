import type { DashboardSummary } from '../types'
import { plural } from '@/lib/plural'
import { MedidorDisponibilidade } from './MedidorDisponibilidade'
import { formatMetric, formatPercent } from './report-format'

/** Sem dado do período anterior para comparar. */
const NO_COMPARISON = 'Sem comparação ainda'

export function DashboardKpis({ data }: { data: DashboardSummary }) {
  const statusTone = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger', info: 'badge-info', neutral: 'badge-neutral' } as const
  const statusDot = { success: 'bg-primary', warning: 'bg-warning', danger: 'bg-danger', info: 'bg-info', neutral: 'bg-text-muted' } as const
  const formatDelta = (value: number, unit: string, period: string) => {
    const sign = value > 0 ? '+' : value < 0 ? '−' : ''
    const formattedValue = formatMetric(Math.abs(value))
    return `${sign}${formattedValue}${unit === '%' ? '%' : ` ${unit}`} ${period}`
  }
  const availabilityDeltaTone = data.availabilityWeeklyChangePp === null
    ? 'neutral'
    : data.availabilityWeeklyChangePp > 0 ? 'success' : data.availabilityWeeklyChangePp < 0 ? 'danger' : 'neutral'
  const cards = [
    {
      label: 'Equipamentos ativos',
      value: data.activeEquipment.toLocaleString('pt-BR'),
      note: data.activeEquipmentChangePercent === null
        ? NO_COMPARISON
        : formatDelta(data.activeEquipmentChangePercent, '%', 'vs mês anterior'),
      noteTone: data.activeEquipmentChangePercent === null ? 'neutral' : 'info',
    },
    {
      label: 'OT em aberto',
      value: data.openWorkOrders.toLocaleString('pt-BR'),
      note: data.newWorkOrdersToday === null
        ? `${data.inExecutionWorkOrders.toLocaleString('pt-BR')} em execução`
        : `${data.newWorkOrdersToday.toLocaleString('pt-BR')} ${data.newWorkOrdersToday === 1 ? 'nova OT' : 'novas OTs'} hoje`,
      noteTone: data.newWorkOrdersToday === null ? 'warning' : 'info',
    },
    {
      label: 'Chamados abertos',
      value: data.openTickets.toLocaleString('pt-BR'),
      note: `${plural(data.criticalTicketsOpen, 'crítico', 'críticos')} em aberto`,
      noteTone: data.criticalTicketsOpen > 0 ? 'danger' : 'success',
    },
    {
      label: 'Disponibilidade',
      value: formatPercent(data.availabilityPercent),
      note: data.availabilityWeeklyChangePp === null
        ? NO_COMPARISON
        : formatDelta(data.availabilityWeeklyChangePp, 'p.p.', 'nesta semana'),
      noteTone: availabilityDeltaTone,
      percentual: data.availabilityPercent,
    },
  ] as const

  return (
    <section aria-label="Indicadores operacionais" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
      {cards.map(({ label, value, note, noteTone, ...card }) => (
        <article key={label} aria-label={label} className="relative flex min-h-[138px] flex-col rounded-lg border border-border bg-surface p-4 xl:min-h-[167px] xl:p-5">
          <h2 className="text-[13px] font-medium leading-5 text-text-secondary">{label}</h2>
          {/* com valor, a Disponibilidade mostra o número no centro do medidor */}
          {'percentual' in card && card.percentual !== null
            ? <MedidorDisponibilidade percentual={card.percentual} texto={value} />
            : <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{value}</p>}
          <p className={`mt-auto inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ${statusTone[noteTone]}`}>
            <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${statusDot[noteTone]}`} />
            <span className="truncate">{note}</span>
          </p>
        </article>
      ))}
    </section>
  )
}
