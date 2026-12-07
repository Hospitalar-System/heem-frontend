import { AlertCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/**
 * Cartão dos indicadores adicionais do dashboard (Epic 31). Mesma linguagem dos cartões de gráfico que já existem
 * (rounded-xl, borda, fundo, sombra leve, título de 14 px, subtítulo de 11 px, selo de 10 px) e altura que acompanha o conteúdo.
 */
export function ExtraCard({ id, title, subtitle, chip, className = '', children }: { id: string; title: string; subtitle?: string; chip?: string; className?: string; children: ReactNode }) {
  return <section aria-labelledby={`${id}-title`} className={`min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04] xl:p-5 ${className}`}>
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <h2 id={`${id}-title`} className="text-sm font-semibold text-text-primary">{title}</h2>
        {subtitle ? <p className="mt-1 text-[11px] text-text-muted">{subtitle}</p> : null}
      </div>
      {chip ? <span className="shrink-0 rounded-full border border-border bg-bg px-2.5 py-1 text-[10px] font-medium text-text-secondary">{chip}</span> : null}
    </div>
    {children}
  </section>
}

export function ExtraLoading({ label }: { label: string }) {
  return <div aria-busy="true" aria-label={label} className="h-28 animate-pulse rounded-lg bg-bg" />
}

export function ExtraError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border px-4 py-5">
    <p className="flex items-center gap-2 text-xs text-text-secondary"><AlertCircle aria-hidden="true" className="text-danger" size={16} />{message}</p>
    {onRetry ? <button type="button" onClick={onRetry} className="rounded-md border border-border bg-bg px-3 py-1.5 text-xs font-medium text-text-primary outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary">Tentar novamente</button> : null}
  </div>
}

export function ExtraEmpty({ title, hint }: { title: string; hint?: string }) {
  return <div role="status" className="grid place-items-center rounded-lg border border-dashed border-border px-5 py-8 text-center">
    <div><p className="text-xs font-medium text-text-secondary">{title}</p>{hint ? <p className="mt-1 text-[11px] text-text-muted">{hint}</p> : null}</div>
  </div>
}

const tones = { neutral: 'text-text-primary', warning: 'text-warning', danger: 'text-danger' } as const

/** Linha rótulo / valor (13 px e 14 px, como as listas do cartão de severidade); com `to` vira atalho para a tela de origem. */
export function ExtraRow({ label, value, to, tone = 'neutral' }: { label: string; value: string; to?: string; tone?: keyof typeof tones }) {
  const body = <><span className="min-w-0 flex-1 text-[13px] text-text-secondary">{label}</span><span className={`text-sm font-semibold tabular-nums ${tones[tone]}`}>{value}</span></>
  const cls = 'flex items-center gap-2.5 border-b border-border py-2.5 first:pt-0 last:border-b-0 last:pb-0'
  return to
    ? <Link to={to} className={`${cls} rounded outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary`}>{body}</Link>
    : <div className={cls}>{body}</div>
}

/** Seção interna do cartão (ex.: "Mais usados"). */
export function ExtraSub({ title, children }: { title: string; children: ReactNode }) {
  return <div className="mt-3 border-t border-border pt-3"><h3 className="mb-2 text-xs font-medium text-text-secondary">{title}</h3>{children}</div>
}
