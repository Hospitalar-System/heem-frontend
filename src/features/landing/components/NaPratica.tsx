import { Check } from 'lucide-react'
import { capturasWeb, resolverTela } from '../assets/telas'
import { cartoes } from '../content/pratica'
import type { CardDaPratica } from '../content/pratica'
import { TelaApp } from './TelaApp'

function JanelaWeb({ captura }: { captura: NonNullable<CardDaPratica['captura']> }) {
  const dados = capturasWeb[captura]
  return (
    <div className="pilha-tela-web w-full max-w-[560px] overflow-hidden rounded-[22px] border border-border bg-[var(--phone)] shadow-[0_30px_70px_var(--shadow)]">
      <div aria-hidden="true" className="flex gap-1.5 border-b border-border px-3.5 py-3">
        <i className="size-[9px] rounded-full bg-border" />
        <i className="size-[9px] rounded-full bg-border" />
        <i className="size-[9px] rounded-full bg-border" />
      </div>
      <img src={dados.src} alt={dados.alt} width={dados.largura} height={dados.altura} loading="lazy" decoding="async" className="block h-auto w-full" />
    </div>
  )
}

/**
 * "Na prática": pilha de cards com `position: sticky` (rolagem nativa, sem biblioteca nem JavaScript de animação).
 * As medidas ficam em landing.css (.pilha-*). Janelas baixas e movimento reduzido veem uma lista simples.
 */
export function NaPratica() {
  return (
    <section id="na-pratica" aria-labelledby="pratica-titulo" className="mx-auto w-[min(1120px,100%-32px)] pt-24 text-center md:pt-[120px]">
      <span className="mb-4 block text-sm font-semibold text-[var(--primary-text)]">Na prática</span>
      <h2 id="pratica-titulo" className="mb-12 text-[clamp(30px,4.6vw,52px)] font-semibold leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
        O que a equipe vê no dia a dia.
      </h2>
      <div className="pilha text-left">
        {cartoes.map((card, i) => (
          <article key={card.id} id={card.id} aria-labelledby={`${card.id}-titulo`} className="pilha-card" style={{ '--n': i, zIndex: i + 1 } as React.CSSProperties}>
            <div aria-hidden="true" className="pilha-faixa">
              <span>{String(i + 1).padStart(2, '0')} · {card.tipo}</span>
              <span>{card.nome}</span>
            </div>
            <div className="pilha-corpo">
              <div className="pilha-texto">
                <h3 id={`${card.id}-titulo`} className="mb-3 text-[clamp(26px,3.2vw,38px)] font-semibold leading-[1.12] tracking-tight">{card.nome}</h3>
                <p className="text-[17px] text-text-secondary">{card.texto}</p>
                <ul className="pilha-itens mt-5 space-y-2 text-[15px]">
                  {card.itens.map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check aria-hidden="true" className="size-4 flex-none text-[var(--primary-text)]" strokeWidth={2.4} />
                      {item}
                    </li>
                  ))}
                </ul>
                <span className="pilha-nota mt-4 block text-[13px] text-text-muted">Tela reproduzida com dados de exemplo.</span>
              </div>
              <div className={`pilha-tela ${card.captura ? 'pilha-tela-painel' : 'pilha-tela-app'}`}>
                {card.captura ? (
                  <JanelaWeb captura={card.captura} />
                ) : (
                  card.telas?.map((chave, j) => <TelaApp key={chave} {...resolverTela(chave)} className={j > 0 ? 'max-[900px]:hidden' : ''} />)
                )}
              </div>
            </div>
          </article>
        ))}
        <div aria-hidden="true" className="pilha-pausa" />
      </div>
    </section>
  )
}
