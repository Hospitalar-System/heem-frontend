import { ArrowRight } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { buscar } from '../content/busca'
import type { DestinoDeBusca } from '../content/busca'
import type { Agendar } from '../content/origem'
import type { Interesse } from '../content/vitrine'
import { focusRing, landingButtonClasses } from './button-classes'

interface CaixaDePerguntaProps {
  /** Pergunta do chip ativo, usada como dica do campo e como interesse do envio vazio. */
  pergunta: string
  interesseAtivo: Interesse
  onEscolherPainel: (id: Interesse) => void
  onAgendar: Agendar
}

const DESTAQUE_MS = 2600

function reduzMovimento(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Caixa de pergunta do hero. A busca é local, sobre uma lista fixa de termos:
 * nada do que é digitado é enviado, guardado ou medido.
 */
export function CaixaDePergunta({ pergunta, interesseAtivo, onEscolherPainel, onAgendar }: CaixaDePerguntaProps) {
  const base = useId()
  const campoId = `${base}-campo`
  const listaId = `${base}-lista`
  const [valor, setValor] = useState('')
  const [aberta, setAberta] = useState(false)
  const [indice, setIndice] = useState(-1)
  const [aviso, setAviso] = useState('')
  const [semResultado, setSemResultado] = useState(false)
  const temporizador = useRef<number>(0)

  const resultados = buscar(valor)
  const listaVisivel = aberta && resultados.length > 0
  const opcaoId = (i: number) => `${listaId}-${i}`

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  function destacar(elemento: HTMLElement) {
    elemento.setAttribute('data-destaque', 'true')
    window.clearTimeout(temporizador.current)
    temporizador.current = window.setTimeout(() => elemento.removeAttribute('data-destaque'), DESTAQUE_MS)
  }

  function escolher(destino: DestinoDeBusca) {
    setValor('')
    setAberta(false)
    setIndice(-1)
    setSemResultado(false)
    setAviso(`Levando você para ${destino.nome}.`)
    if (destino.alvo.tipo === 'painel') {
      onEscolherPainel(destino.alvo.id)
      return
    }
    const elemento = document.getElementById(destino.alvo.id)
    if (!elemento) return
    elemento.scrollIntoView({ behavior: reduzMovimento() ? 'auto' : 'smooth', block: 'start' })
    destacar(elemento)
  }

  function enviar(event: FormEvent) {
    event.preventDefault()
    if (valor.trim() === '') {
      onAgendar(interesseAtivo, 'caixa-de-pergunta')
      return
    }
    const escolhido = indice >= 0 ? resultados[indice] : resultados[0]
    if (escolhido) {
      escolher(escolhido)
      return
    }
    setAberta(false)
    setAviso('')
    setSemResultado(true)
  }

  function aoDigitar(texto: string) {
    setValor(texto)
    setIndice(-1)
    setSemResultado(false)
    setAviso('')
    setAberta(true)
  }

  function aoTeclar(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (resultados.length === 0) return
      event.preventDefault()
      setAberta(true)
      const passo = event.key === 'ArrowDown' ? 1 : -1
      setIndice((atual) => (atual + passo + resultados.length) % resultados.length)
    } else if (event.key === 'Escape') {
      if (aberta && resultados.length > 0) {
        event.preventDefault()
        setAberta(false)
        setIndice(-1)
      } else if (valor !== '') {
        event.preventDefault()
        aoDigitar('')
        setAberta(false)
      }
    }
  }

  return (
    <div className="landing-hin relative z-10 mx-auto mt-11 w-full max-w-[640px]" style={{ animationDelay: '300ms' }}>
      <form
        role="search"
        onSubmit={enviar}
        className="relative flex items-center gap-4 rounded-full border border-border bg-surface py-2 pl-7 pr-2 text-left shadow-[0_20px_60px_var(--shadow)] transition focus-within:border-primary hover:border-primary"
      >
        <label htmlFor={campoId} className="sr-only">Buscar na página</label>
        <input
          id={campoId}
          type="text"
          role="combobox"
          aria-expanded={listaVisivel}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={listaVisivel && indice >= 0 ? opcaoId(indice) : undefined}
          autoComplete="off"
          spellCheck={false}
          value={valor}
          placeholder="Escreva uma pergunta ou palavra, por exemplo: estoque"
          onChange={(event) => aoDigitar(event.target.value)}
          onKeyDown={aoTeclar}
          className="min-w-0 flex-1 truncate bg-transparent text-[17px] outline-none placeholder:text-text-primary"
        />
        <button
          type="submit"
          aria-label={valor.trim() === '' ? `${pergunta}. Agendar demonstração` : 'Buscar'}
          className={`grid size-[46px] flex-none place-items-center rounded-full bg-primary text-[var(--ink)] ${focusRing}`}
        >
          <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.4} />
        </button>

        <ul
          id={listaId}
          role="listbox"
          aria-label="Sugestões"
          hidden={!listaVisivel}
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 overflow-hidden rounded-3xl border border-border bg-surface p-2 shadow-[0_20px_60px_var(--shadow)]"
        >
          {resultados.map((destino, i) => (
            <li
              key={destino.id}
              id={opcaoId(i)}
              role="option"
              aria-selected={i === indice}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => escolher(destino)}
              className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-3 text-[15px] ${
                i === indice ? 'bg-[var(--primary-soft)] text-[var(--primary-text)]' : 'hover:bg-[var(--primary-soft)]'
              }`}
            >
              <span className="font-medium">{destino.nome}</span>
              <span className="flex-none text-[13px] text-text-muted">{destino.onde}</span>
            </li>
          ))}
        </ul>
      </form>

      <p role="status" className={aviso ? 'mt-3 text-sm text-text-secondary' : 'sr-only'}>
        {aviso || (listaVisivel ? `${resultados.length} ${resultados.length === 1 ? 'sugestão' : 'sugestões'}` : '')}
      </p>

      {semResultado && (
        <div role="alert" className="mt-4 rounded-2xl border border-border bg-surface px-5 py-4 text-left">
          <p className="font-medium">Não encontrei isso por aqui.</p>
          <p className="mt-1 text-sm text-text-secondary">
            O que você digitou não é enviado. Só vai o que você escrever no formulário e enviar.
          </p>
          <button type="button" onClick={() => onAgendar(undefined, 'caixa-de-pergunta')} className={`${landingButtonClasses.primary} mt-3`}>
            Falar com a gente
          </button>
        </div>
      )}
    </div>
  )
}
