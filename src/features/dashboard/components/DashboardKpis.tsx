import type { DashboardSummary } from '../types'
import { plural } from '@/lib/plural'
import { formatMetric, formatPercent } from './report-format'

// raio e espessura num viewBox de 36; a circunferência vale 100 nos traços (pathLength)
const RAIO = 15
const ESPESSURA = 4
const PONTA = (ESPESSURA / (2 * Math.PI * RAIO)) * 100

/** Anel da porcentagem. Só desenho: o número já está em texto no cartão. */
function AnelPercentual({ percentual }: { percentual: number }) {
  const p = Math.min(100, Math.max(0, percentual))
  // desconta as pontas arredondadas do traço para 98% não parecer 100%
  const traco = Math.max(0.01, p - PONTA)
  const circulo = { cx: 18, cy: 18, r: RAIO, fill: 'none', strokeWidth: ESPESSURA, pathLength: 100 } as const
  return <svg aria-hidden="true" data-testid="anel-percentual" data-percentual={p} viewBox="0 0 36 36" className="pointer-events-none absolute right-4 top-4 size-[60px] -rotate-90 xl:right-5 xl:top-5 xl:size-20">
    <circle {...circulo} stroke="var(--border)" />
    {p >= 100 ? <circle {...circulo} stroke="var(--primary)" />
      : p > 0 ? <circle {...circulo} stroke="var(--primary)" strokeLinecap="round" strokeDasharray={`${traco} ${100 - traco}`} strokeDashoffset={-PONTA / 2} /> : null}
  </svg>
}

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
        <article key={label} aria-label={label} className="relative flex min-h-[118px] flex-col rounded-lg border border-border bg-surface p-4 xl:min-h-[147px] xl:p-5">
          <h2 className="text-[13px] font-medium leading-5 text-text-secondary">{label}</h2>
          <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{value}</p>
          {'percentual' in card && card.percentual !== null ? <AnelPercentual percentual={card.percentual} /> : null}
          <p className={`mt-auto inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ${statusTone[noteTone]}`}>
            <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${statusDot[noteTone]}`} />
            <span className="truncate">{note}</span>
          </p>
        </article>
      ))}
    </section>
  )
}
