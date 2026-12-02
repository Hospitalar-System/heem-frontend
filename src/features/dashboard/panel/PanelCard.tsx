import { AlertCircle, CalendarDays } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

/**
 * Painel (Epic 31): cartão do padrão do Leo (rounded-xl, border, bg-surface, shadow-sm) feito para a TV: nada abaixo de
 * 12 px, título de 16 px e corpo que rola por dentro quando o conteúdo não cabe (nunca corta nem some).
 */
export function PanelCard({ title, subtitle, chip, id, children, className = '', bodyClassName = '' }: {
  title: string
  subtitle?: string
  /** Janela dos dados: "Últimos 30 dias", "Próximas 8 semanas", "Agora". */
  chip?: string
  id: string
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return <section aria-labelledby={`${id}-title`} className={`flex h-full min-h-0 min-w-0 flex-col rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04] ${className}`}>
    <header className="mb-2 flex shrink-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <div className="min-w-0">
        <h2 id={`${id}-title`} className="text-base font-semibold leading-6 text-text-primary">{title}</h2>
        {subtitle ? <p className="text-xs dash:text-[13px] leading-4 text-text-muted">{subtitle}</p> : null}
      </div>
      {chip ? <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-bg px-2.5 py-1 text-xs dash:text-[13px] font-medium text-text-secondary"><CalendarDays aria-hidden="true" size={12} />{chip}</span> : null}
    </header>
    <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>
  </section>
}

/** Carregando: esqueleto no lugar do corpo, com aria-busy. */
export function PanelLoading({ label }: { label: string }) {
  return <div aria-busy="true" aria-label={label} className="h-full min-h-24 animate-pulse rounded-lg bg-bg" />
}

/** Falha deste cartão: não derruba a página; tentar de novo só refaz esta consulta. */
export function PanelError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div role="alert" className="grid h-full min-h-24 place-items-center rounded-lg border border-dashed border-border px-4 text-center">
    <div className="flex flex-col items-center gap-2">
      <p className="flex items-center gap-2 text-sm text-text-secondary"><AlertCircle aria-hidden="true" className="text-danger" size={16} />{message}</p>
      {onRetry ? <button type="button" onClick={onRetry} className="rounded-md border border-border bg-bg px-3 py-1.5 text-xs dash:text-[13px] font-medium text-text-primary outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary">Tentar novamente</button> : null}
    </div>
  </div>
}

/** Sem dado: o cartão continua, com a explicação (nenhuma informação some). */
export function PanelEmpty({ title, hint }: { title: string; hint?: string }) {
  return <div role="status" className="grid h-full min-h-24 place-items-center rounded-lg border border-dashed border-border px-4 text-center">
    <div><p className="text-sm font-medium text-text-secondary">{title}</p>{hint ? <p className="mt-1 text-xs dash:text-[13px] text-text-muted">{hint}</p> : null}</div>
  </div>
}

/** Número grande de um cartão (legível de longe) com rótulo de 14 px e nota de 12 px. */
export function BigStat({ label, value, note, tone = 'neutral' }: { label: string; value: string; note?: string; tone?: 'neutral' | 'danger' | 'warning' | 'success' }) {
  const color = tone === 'danger' ? 'text-danger' : tone === 'warning' ? 'text-warning' : 'text-text-primary'
  return <div role="group" aria-label={label} className="min-w-0">
    <p className="break-words text-sm font-medium text-text-secondary">{label}</p>
    <p className={`text-[32px] font-bold leading-9 tracking-tight tabular-nums ${color}`}>{value}</p>
    {note ? <p className="break-words text-xs dash:text-[13px] text-text-muted">{note}</p> : null}
  </div>
}

/** Posição na grade de 24 colunas (só na faixa de TV: ≥1536 x ≥900); nos outros níveis o cartão ocupa a coluna dele. */
export function Slot({ span, wide = false, children }: { span: number; /** Ocupa as 2 colunas do nível intermediário. */ wide?: boolean; children: ReactNode }) {
  return <div style={{ '--s': span } as CSSProperties} className={`min-h-0 min-w-0 ${wide ? 'lg:col-span-2' : ''} dash:col-auto dash:[grid-column:span_var(--s)_/_span_var(--s)]`}>{children}</div>
}
