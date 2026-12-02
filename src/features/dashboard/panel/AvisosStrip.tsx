import { Link } from 'react-router-dom'
import type { Aviso } from './avisos'

type Tone = Aviso['tone']
const toneBorder: Record<Tone, string> = { neutral: 'border-border', warning: 'border-warning', danger: 'border-danger' }
const toneValue: Record<Tone, string> = { neutral: 'text-text-primary', warning: 'text-warning', danger: 'text-danger' }

/** Faixa 4: avisos clicáveis por tema (cada um leva à tela de origem). */
export function AvisosStrip({ avisos }: { avisos: Aviso[] }) {
  return <section aria-label="Avisos" className="flex h-full min-w-0 flex-wrap content-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-2 shadow-sm shadow-black/[0.04] dash:flex-nowrap dash:overflow-x-auto">
    <h2 className="sr-only">Avisos</h2>
    {avisos.map((a) => {
      const body = <><span className="block whitespace-nowrap text-xs dash:text-[13px] font-medium text-text-secondary">{a.label}</span><span className="flex items-baseline gap-1.5"><span className={`text-base font-bold tabular-nums ${toneValue[a.tone]}`}>{a.value}</span>{a.note ? <span className="whitespace-nowrap text-xs dash:text-[13px] text-text-muted">{a.note}</span> : null}</span></>
      const cls = `shrink-0 rounded-lg border bg-bg px-2.5 py-1 ${toneBorder[a.tone]}`
      return a.to
        ? <Link key={a.key} to={a.to} aria-label={`${a.label}: ${a.value}${a.note ? `, ${a.note}` : ''}`} className={`${cls} outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary`}>{body}</Link>
        : <div key={a.key} role="group" aria-label={`${a.label}: ${a.value}`} className={cls}>{body}</div>
    })}
  </section>
}
