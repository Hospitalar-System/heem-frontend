import type { DashboardSummary } from '../types'

export function DashboardKpis({ data }: { data: DashboardSummary }) {
  const statusTone = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger', info: 'badge-info', neutral: 'badge-neutral' } as const
  const statusDot = { success: 'bg-primary', warning: 'bg-warning', danger: 'bg-danger', info: 'bg-info', neutral: 'bg-text-muted' } as const
  const formatDelta = (value: number, unit: string, period: string) => {
    const sign = value > 0 ? '+' : value < 0 ? '−' : ''
    const formattedValue = Math.abs(value).toLocaleString('pt-BR')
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
        ? null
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
      note: `${data.criticalTicketsOpen.toLocaleString('pt-BR')} críticos em aberto`,
      noteTone: data.criticalTicketsOpen > 0 ? 'danger' : 'success',
    },
    {
      label: 'Disponibilidade',
      value: data.availabilityPercent === null ? '—' : `${data.availabilityPercent.toLocaleString('pt-BR')}%`,
      note: data.availabilityWeeklyChangePp === null
        ? null
        : formatDelta(data.availabilityWeeklyChangePp, 'p.p.', 'nesta semana'),
      noteTone: availabilityDeltaTone,
    },
  ] as const

  return (
    <section aria-label="Indicadores operacionais" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
      {cards.map(({ label, value, note, noteTone }) => (
        <article key={label} aria-label={label} className="flex min-h-[118px] flex-col rounded-lg border border-border bg-surface p-4 xl:min-h-[147px] xl:p-5">
          <h2 className="text-[13px] font-medium leading-5 text-text-secondary">{label}</h2>
          <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{value}</p>
          <p className={`mt-auto inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ${statusTone[noteTone]}`}>
            <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${statusDot[noteTone]}`} />
            <span className="truncate">{note ?? '—'}</span>
          </p>
        </article>
      ))}
    </section>
  )
}
