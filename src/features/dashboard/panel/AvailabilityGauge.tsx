import { formatMetric, formatPercent } from '../components/report-format'
import { GAUGE_OK, GAUGE_WARNING, gaugeStatus } from './gauge'

const SIZE = 114
const STROKE = 12
const R = (SIZE - STROKE) / 2
const CENTER = SIZE / 2
// anel de 270°, aberto embaixo: começa em 135° e termina em 405°
const START = 135
const SWEEP = 270
const polar = (angle: number) => ({ x: CENTER + R * Math.cos((angle * Math.PI) / 180), y: CENTER + R * Math.sin((angle * Math.PI) / 180) })
function arc(from: number, to: number) {
  const a = polar(from)
  const b = polar(to)
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
}

/**
 * Medidor de disponibilidade em % (Epic 31): anel de 270° com o valor dominante no centro, a faixa (dentro da meta,
 * atenção, crítico) por cor e por texto e a variação semanal. role=img com o valor e a faixa no aria-label.
 */
export function AvailabilityGauge({ percent, weeklyChangePp }: { percent: number | null; weeklyChangePp: number | null }) {
  const status = gaugeStatus(percent)
  const clamped = percent === null ? 0 : Math.min(100, Math.max(0, percent))
  const end = START + (SWEEP * clamped) / 100
  const delta = weeklyChangePp === null ? 'Sem comparação ainda' : `${weeklyChangePp > 0 ? '+' : weeklyChangePp < 0 ? '−' : ''}${formatMetric(Math.abs(weeklyChangePp))} p.p. nesta semana`
  const pill = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger', neutral: 'badge-neutral' }[status.tone]
  const dot = { success: 'bg-primary', warning: 'bg-warning', danger: 'bg-danger', neutral: 'bg-text-muted' }[status.tone]
  return <section aria-labelledby="availability-gauge-title" className="flex h-full min-w-0 items-center gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04]">
    <div role="img" aria-label={`Disponibilidade: ${formatPercent(percent)}. ${status.label}. Meta ${GAUGE_OK}%.`} className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <path d={arc(START, START + SWEEP)} fill="none" stroke="var(--border)" strokeWidth={STROKE} strokeLinecap="round" />
        {percent !== null && clamped > 0 ? <path d={arc(START, Math.max(end, START + 0.5))} fill="none" stroke={status.color} strokeWidth={STROKE} strokeLinecap="round" /> : null}
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[26px] font-bold tabular-nums leading-none text-text-primary">{formatPercent(percent)}</span>
    </div>
    <div className="min-w-0">
      <h2 id="availability-gauge-title" className="text-base font-semibold leading-6 text-text-primary">Disponibilidade</h2>
      <p className={`mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs dash:text-[13px] font-medium ${pill}`}><span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} /><span className="break-words">{status.label}</span></p>
      <p className="mt-1 text-xs dash:text-[13px] text-text-secondary">{delta}</p>
      <p className="text-xs dash:text-[13px] text-text-muted">Meta: {GAUGE_OK}% · atenção abaixo de {GAUGE_OK}%, crítico abaixo de {GAUGE_WARNING}%</p>
    </div>
  </section>
}
