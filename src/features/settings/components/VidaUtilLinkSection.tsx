import { Link } from 'react-router-dom'

/** Story 32.7: a vida útil por marca e modelo tem tela própria; esta seção leva até ela. */
export function VidaUtilLinkSection() {
  return <section className="rounded-lg border border-border bg-surface p-4 md:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="max-w-xl">
        <h2 className="text-sm font-semibold text-text-primary">Vida útil por marca e modelo</h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">Define quantos anos de vida útil a depreciação usa por marca e modelo, marca e categoria ou categoria, sem preencher equipamento por equipamento. A vida útil informada no equipamento continua valendo primeiro.</p>
      </div>
      <Link to="/settings/quality-analysis/vida-util" className="inline-flex h-9 items-center rounded-md border border-border px-3 text-xs font-medium text-text-primary outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary">Configurar referências</Link>
    </div>
  </section>
}
