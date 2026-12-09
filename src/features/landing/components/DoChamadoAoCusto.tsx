import { ChevronRight } from 'lucide-react'
import { etapas } from '../content/fluxo'
import { Reveal } from './Reveal'

/** Mostra como as funções se encaixam: da operação ao custo e à gestão. */
export function DoChamadoAoCusto() {
  return (
    <section id="do-chamado-ao-custo" aria-labelledby="fluxo-titulo" className="mx-auto w-[min(1120px,100%-32px)] py-24 text-center md:py-[120px]">
      <Reveal>
        <span className="mb-4 block text-sm font-semibold text-[var(--primary-text)]">Do chamado ao custo</span>
        <h2 id="fluxo-titulo" className="text-[clamp(30px,4.6vw,52px)] font-semibold leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
          Cada etapa alimenta a seguinte.
        </h2>
      </Reveal>
      <ol className="mt-16 grid gap-5 text-left lg:grid-cols-4">
        {etapas.map((etapa, i) => {
          const Icone = etapa.icone
          return (
            <li key={etapa.titulo} className="relative flex">
              <Reveal variant="scale" delay={i * 100} className="flex w-full">
                <article className="w-full rounded-[28px] bg-surface p-8">
                  <div className="mb-[22px] flex items-center justify-between">
                    <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary-text)]">
                      <Icone className="size-5" strokeWidth={2} />
                    </span>
                    <span aria-hidden="true" className="text-sm font-semibold text-text-muted">{i + 1}</span>
                  </div>
                  <h3 className="mb-3 text-lg font-semibold tracking-tight">{etapa.titulo}</h3>
                  <ul className="space-y-2 text-[15px] text-text-secondary">
                    {etapa.funcoes.map((funcao) => (
                      <li key={funcao}>{funcao}</li>
                    ))}
                  </ul>
                </article>
              </Reveal>
              {i < etapas.length - 1 && (
                <span aria-hidden="true" className="absolute -right-[19px] top-1/2 z-10 hidden size-8 -translate-y-1/2 place-items-center rounded-full border border-border bg-bg text-text-muted lg:grid">
                  <ChevronRight className="size-4" />
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
