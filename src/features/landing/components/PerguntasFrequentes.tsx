import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { faq, respostaEmTexto } from '../content/faq'
import { focusRing } from './button-classes'
import { Reveal } from './Reveal'

const marcacao = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((item) => ({
    '@type': 'Question',
    name: item.pergunta,
    acceptedAnswer: { '@type': 'Answer', text: respostaEmTexto(item) },
  })),
})

/** FAQ: cada pergunta abre e fecha por conta própria; a de dados começa aberta. */
export function PerguntasFrequentes() {
  const base = useId()
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set([faq[0].id]))

  function alternar(id: string) {
    setAbertos((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  return (
    <section id="faq" aria-labelledby="faq-titulo" className="mx-auto w-[min(820px,100%-32px)] py-24 md:py-[120px]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: marcacao }} />
      <Reveal>
        <div className="text-center">
          <span className="mb-4 block text-sm font-semibold text-[var(--primary-text)]">Perguntas frequentes</span>
          <h2 id="faq-titulo" className="text-[clamp(30px,4.6vw,52px)] font-semibold leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
            O que costumam perguntar antes de começar.
          </h2>
        </div>
      </Reveal>
      <ul className="mt-14 grid gap-3">
        {faq.map((item) => {
          const aberto = abertos.has(item.id)
          const botaoId = `${base}-${item.id}-botao`
          const painelId = `${base}-${item.id}-painel`
          return (
            <li key={item.id} className="rounded-[24px] bg-surface">
              <h3>
                <button
                  type="button"
                  id={botaoId}
                  aria-expanded={aberto}
                  aria-controls={painelId}
                  onClick={() => alternar(item.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-[24px] px-6 py-5 text-left text-[17px] font-semibold ${focusRing}`}
                >
                  {item.pergunta}
                  <ChevronDown aria-hidden="true" className={`size-5 flex-none text-text-muted transition-transform motion-reduce:transition-none ${aberto ? 'rotate-180' : ''}`} />
                </button>
              </h3>
              <div id={painelId} role="region" aria-labelledby={botaoId} hidden={!aberto} className="px-6 pb-6 text-[16px] text-text-secondary">
                {item.abertura && <p>{item.abertura}</p>}
                {item.lista && (
                  <ul className="mt-3 grid gap-2">
                    {item.lista.map((entrada) => (
                      <li key={entrada.texto} className="pl-4 [text-indent:-1rem] before:mr-2 before:text-[var(--primary-text)] before:content-['•']">
                        {entrada.titulo && <b className="font-semibold text-text-primary">{entrada.titulo}: </b>}
                        {entrada.texto}
                      </li>
                    ))}
                  </ul>
                )}
                {item.fecho && <p className="mt-3">{item.fecho}</p>}
                {item.link && (
                  <Link to={item.link.to} className={`mt-4 inline-block rounded-md font-semibold text-[var(--primary-text)] underline underline-offset-4 ${focusRing}`}>
                    {item.link.texto}
                  </Link>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
