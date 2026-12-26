import { ArrowRight } from 'lucide-react'
import { useId, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'
import { INDICE_DE_BUSCA, type ItemDeBusca } from '../content/indice-busca'
import { useLanding } from '../contexto'

/** Sem acento e em minúsculas, para a busca ignorar maiúsculas e acentuação. */
const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const INDICE = INDICE_DE_BUSCA.map((item) => ({ ...item, k: sem(`${item.t} ${item.x}`) }))

/** Leva a tela ao alvo do resultado, abrindo a aba, a pergunta ou o card que o contém. */
function irPara(item: ItemDeBusca, mostrarNoVaral: (e: HTMLElement) => void) {
  const alvo = document.getElementById(item.a)
  if (!alvo) return
  if (alvo.closest('.varal')) {
    document.getElementById('recursos')?.scrollIntoView()
    mostrarNoVaral(alvo)
    return
  }
  if (alvo.classList.contains('carta')) {
    const cartas = Array.from(document.querySelectorAll<HTMLElement>('.carta'))
    const antes = cartas.slice(0, cartas.indexOf(alvo)).reduce((soma, c) => soma + c.offsetHeight, 0)
    const nav = document.querySelector<HTMLElement>('.nav')
    const pilha = document.querySelector('.pil')
    if (pilha) window.scrollTo({ top: pilha.getBoundingClientRect().top + window.scrollY - (nav?.offsetHeight ?? 72) - 14 + antes })
    return
  }
  let destino: HTMLElement = alvo
  if (alvo instanceof HTMLInputElement) {
    alvo.checked = true
    alvo.dispatchEvent(new Event('change', { bubbles: true }))
    destino = alvo.closest<HTMLElement>('.abas') ?? alvo
  } else if (alvo instanceof HTMLDetailsElement) alvo.open = true
  window.setTimeout(() => destino.scrollIntoView({ block: destino.offsetHeight > window.innerHeight * 0.8 ? 'start' : 'center' }), 60)
}

/** Busca na página (combobox com lista de sugestões). O índice é mantido à mão em content/indice-busca.ts. */
export function Busca() {
  const { motor } = useLanding()
  const listaId = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [texto, setTexto] = useState('')
  const [aberta, setAberta] = useState(false)
  const [sel, setSel] = useState(0)

  const palavras = useMemo(() => sem(texto).split(/\s+/).filter((w) => w.length > 1), [texto])
  const achados = useMemo(
    () =>
      palavras.length
        ? INDICE.map((item) => ({ item, n: palavras.filter((w) => item.k.includes(w)).length + (sem(item.t).includes(palavras[0]) ? 0.5 : 0) }))
            .filter((o) => o.n >= 1)
            .sort((a, b) => b.n - a.n)
            .slice(0, 5)
            .map((o) => o.item)
        : [],
    [palavras],
  )
  const mostrarLista = aberta && palavras.length > 0

  const ir = (item: ItemDeBusca) => {
    setAberta(false)
    campo.current?.blur()
    irPara(item, (e) => motor.current?.mostrarNoVaral(e))
  }
  const aoEnviar = (e: FormEvent) => {
    e.preventDefault()
    if (achados[sel]) ir(achados[sel])
    else campo.current?.focus()
  }
  const aoTeclar = (e: KeyboardEvent<HTMLInputElement>) => {
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (d && achados.length) {
      e.preventDefault()
      setSel((s) => (s + d + achados.length) % achados.length)
    }
    if (e.key === 'Escape') campo.current?.blur()
  }

  return (
    <div className="busca hin" style={{ '--d': '.55s' } as CSSProperties}>
      <form role="search" onSubmit={aoEnviar}>
        <label className="sr" htmlFor="campo">Buscar na página</label>
        <input
          ref={campo}
          id="campo"
          role="combobox"
          aria-expanded={mostrarLista}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={mostrarLista && achados.length ? `${listaId}-op${sel}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Busque na página, por exemplo: estoque"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setSel(0)
            setAberta(true)
          }}
          onFocus={() => setAberta(true)}
          onBlur={() => setAberta(false)}
          onKeyDown={aoTeclar}
        />
        <button type="submit" aria-label="Buscar">
          <ArrowRight width={22} height={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </form>
      <ul id={listaId} role="listbox" aria-label="Sugestões" hidden={!mostrarLista}>
        {achados.length
          ? achados.map((item, k) => (
              <li
                key={item.a}
                id={`${listaId}-op${k}`}
                role="option"
                aria-selected={k === sel}
                // pointerdown (não click): o campo perderia o foco e a lista fecharia antes do clique
                onPointerDown={(e) => {
                  e.preventDefault()
                  ir(item)
                }}
              >
                {item.t}
                <small>{item.s}</small>
              </li>
            ))
          : palavras.length > 0 && <li>Nada com essa palavra. Tente “estoque” ou “offline”.</li>}
      </ul>
    </div>
  )
}
