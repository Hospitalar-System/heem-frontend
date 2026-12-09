import { ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { grupos, linkDireto, type GrupoNavegacao, type ItemNavegacao } from '../content/navegacao'
import { focusRing } from './button-classes'
import { grupoTemAtual, useItemAtual } from './navegacao-util'

const ABRE_EM = 120
const FECHA_EM = 250

function temHover() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches
}

/** Item de um painel ou da folha do celular: ícone em quadrado, título e uma linha de descrição. */
export function ItemDeNavegacao({ item, base, atual, onNavegar, compacto = false }: { item: ItemNavegacao; base: string; atual: boolean; onNavegar?: () => void; compacto?: boolean }) {
  const Icone = item.icone
  const classe = `nav-item grid items-center rounded-xl text-left transition-colors hover:bg-surface-hi ${compacto ? 'grid-cols-[36px_1fr] gap-3 px-3 py-2.5' : 'grid-cols-[40px_1fr] gap-3 p-2.5'} ${atual ? 'bg-[var(--primary-soft)]' : ''} ${focusRing}`
  const conteudo = (
    <>
      <span aria-hidden="true" className={`grid place-items-center rounded-[10px] border border-border bg-bg text-[var(--primary-text)] ${compacto ? 'size-9' : 'size-10'}`}>
        <Icone className="size-5" />
      </span>
      <span className="min-w-0">
        <span className={`block text-[15px] font-semibold leading-[1.3] ${atual ? 'text-[var(--primary-text)]' : 'text-text-primary'}`}>{item.titulo}</span>
        <span className="mt-0.5 block truncate text-[13px] leading-[1.4] text-text-muted">{item.descricao}</span>
      </span>
    </>
  )
  const ariaCurrent = atual ? ('page' as const) : undefined
  return item.rota ? (
    <Link to={item.rota} aria-current={ariaCurrent} onClick={onNavegar} className={classe}>{conteudo}</Link>
  ) : (
    <a href={`${base}${item.hash}`} aria-current={ariaCurrent} onClick={onNavegar} className={classe}>{conteudo}</a>
  )
}

/**
 * Story 48.1: navegação do cabeçalho em desktop. Grupos com painel (abre por clique e teclado; onde há hover, também
 * por hover, com atraso e ponte) e "Para quem" como link direto. Trocar de grupo não fecha e reabre.
 */
export function NavegacaoLP({ base }: { base: string }) {
  const [aberto, setAberto] = useState<GrupoNavegacao['id'] | null>(null)
  const abertoRef = useRef(aberto)
  abertoRef.current = aberto
  const raiz = useRef<HTMLElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const ids = useId()
  const { pathname } = useLocation()
  const itemAtual = useItemAtual()

  const limpar = () => clearTimeout(timer.current)
  const fechar = useCallback(() => { clearTimeout(timer.current); setAberto(null) }, [])

  // Esc fecha e devolve o foco ao botão; clique fora fecha.
  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const id = abertoRef.current
      fechar()
      raiz.current?.querySelector<HTMLElement>(`[data-grupo="${id}"]`)?.focus()
    }
    const aoClicar = (event: MouseEvent) => { if (!raiz.current?.contains(event.target as Node)) fechar() }
    document.addEventListener('keydown', aoTeclar)
    document.addEventListener('mousedown', aoClicar)
    return () => { document.removeEventListener('keydown', aoTeclar); document.removeEventListener('mousedown', aoClicar) }
  }, [aberto, fechar])

  useEffect(() => { fechar() }, [pathname, fechar])
  useEffect(() => () => clearTimeout(timer.current), [])

  const entrar = (id: GrupoNavegacao['id']) => {
    if (!temHover()) return
    limpar()
    // Com um painel já aberto a troca é imediata.
    timer.current = setTimeout(() => setAberto(id), abertoRef.current ? 0 : ABRE_EM)
  }
  const sair = () => {
    limpar()
    if (!temHover()) return
    timer.current = setTimeout(() => setAberto(null), FECHA_EM)
  }

  function aoTeclarNoPainel(event: KeyboardEvent<HTMLDivElement>) {
    const itens = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(".nav-item"))
    const i = itens.indexOf(document.activeElement as HTMLElement)
    const mover = (destino: number) => { event.preventDefault(); itens[(destino + itens.length) % itens.length]?.focus() }
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') mover(i + 1)
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') mover(i - 1)
    else if (event.key === 'Home') mover(0)
    else if (event.key === 'End') mover(itens.length - 1)
  }

  const linkParaQuem = (
        <a key="para-quem" href={`${base}${linkDireto.hash}`} onMouseEnter={() => { limpar(); if (temHover() && abertoRef.current) timer.current = setTimeout(() => setAberto(null), 120) }} className={`inline-flex h-10 items-center rounded-md px-3 text-text-secondary transition-colors hover:text-[var(--primary-text)] ${focusRing}`}>
          {linkDireto.rotulo}
        </a>
  )

  return (
    <nav ref={raiz} aria-label="Seções da página" className="hidden items-center gap-1 text-[15px] lg:flex">
      {[...grupos.slice(0, 1), null, ...grupos.slice(1)].map((grupo) => {
        if (grupo === null) return linkParaQuem
        const painelId = `${ids}-${grupo.id}`
        const aberta = aberto === grupo.id
        const contem = grupoTemAtual(grupo, pathname)
        return (
          <div key={grupo.id} data-testid={`grupo-${grupo.id}`} className="relative" onMouseEnter={() => entrar(grupo.id)} onMouseLeave={sair}>
            <button
              type="button"
              data-grupo={grupo.id}
              aria-expanded={aberta}
              aria-haspopup="true"
              aria-controls={painelId}
              // Com hover o painel já abriu ao chegar: o clique o mantém aberto (alternar fecharia logo depois de abrir).
              onClick={() => { limpar(); setAberto(aberta && !temHover() ? null : grupo.id) }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowDown') return
                event.preventDefault()
                limpar()
                setAberto(grupo.id)
                requestAnimationFrame(() => document.getElementById(painelId)?.querySelector<HTMLElement>('.nav-item')?.focus())
              }}
              className={`nav-grupo inline-flex h-10 items-center gap-1.5 rounded-md px-3 transition-colors ${aberta || contem ? 'text-[var(--primary-text)]' : 'text-text-secondary'} hover:text-[var(--primary-text)] ${focusRing}`}
            >
              {grupo.rotulo}
              <ChevronDown aria-hidden="true" className="nav-chevron size-3.5" data-aberto={aberta} />
            </button>
            <div
              id={painelId}
              role="group"
              aria-label={grupo.rotulo}
              data-aberto={aberta}
              inert={!aberta}
              onKeyDown={aoTeclarNoPainel}
              style={{ width: grupo.largura }}
              className={`nav-painel absolute left-0 top-[64px] max-w-[calc(100vw-32px)] rounded-[20px] border border-border bg-surface shadow-[0_24px_48px_-16px_rgba(0,0,0,0.28)] before:absolute before:inset-x-0 before:-top-6 before:h-6 before:content-[''] ${grupo.secoes.length > 1 ? 'grid grid-cols-[1fr_1px_1fr] gap-x-5 p-5' : 'p-2'}`}
            >
              {grupo.secoes.map((secao, i) => (
                <div key={secao.titulo ?? i} className="contents">
                  {i > 0 && <div aria-hidden="true" className="bg-border" />}
                  <div>
                    {secao.titulo && <p className="mb-2.5 ml-2.5 text-[13px] font-semibold text-text-muted">{secao.titulo}</p>}
                    <ul className="grid gap-0.5">
                      {secao.itens.map((item) => (
                        <li key={item.id}><ItemDeNavegacao item={item} base={base} atual={itemAtual(item)} onNavegar={fechar} /></li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </nav>
  )
}
