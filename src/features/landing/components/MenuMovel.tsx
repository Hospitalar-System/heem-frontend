import { ChevronDown, Menu, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { grupos, linkDireto } from '../content/navegacao'
import type { Agendar } from '../content/origem'
import { focusRing, landingButtonClasses } from './button-classes'
import { ItemDeNavegacao } from './NavegacaoLP'
import { grupoTemAtual, useItemAtual } from './navegacao-util'

/** Botão que abre a folha do menu (abaixo de 1024 px). */
export function BotaoMenu({ aberto, onAlternar, controla }: { aberto: boolean; onAlternar: () => void; controla: string }) {
  const Icone = aberto ? X : Menu
  return (
    <button
      type="button"
      aria-label={aberto ? 'Fechar o menu' : 'Abrir o menu'}
      aria-expanded={aberto}
      aria-controls={controla}
      onClick={onAlternar}
      className={`grid size-10 place-items-center rounded-full border border-border text-text-primary transition hover:border-text-secondary lg:hidden ${focusRing}`}
    >
      <Icone aria-hidden="true" className="size-5" />
    </button>
  )
}

/**
 * Story 48.1: folha do menu em telas estreitas. Ocupa a altura toda abaixo do cabeçalho; os grupos são um acordeão
 * (um aberto por vez), "Para quem" é link e "Agendar demonstração" fecha a folha. Fica fora do `<header>` porque o
 * `backdrop-filter` dele cria o bloco de contenção de elementos `fixed`.
 */
export function FolhaDoMenu({ id, aberta, base, onFechar, onAgendar }: { id: string; aberta: boolean; base: string; onFechar: () => void; onAgendar?: Agendar }) {
  const [grupoAberto, setGrupoAberto] = useState<string | null>(null)
  const ids = useId()
  const { pathname } = useLocation()
  const itemAtual = useItemAtual()

  useEffect(() => {
    if (!aberta) return
    const aoTeclar = (event: KeyboardEvent) => { if (event.key === 'Escape') onFechar() }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aberta, onFechar])

  useEffect(() => { onFechar() }, [pathname, onFechar])

  const linkParaQuem = (
          <a key="para-quem" href={`${base}${linkDireto.hash}`} onClick={onFechar} className={`flex min-h-14 items-center rounded-md border-b border-border px-3 text-lg font-semibold text-text-primary ${focusRing}`}>
            {linkDireto.rotulo}
          </a>
  )

  return (
    <div id={id} data-testid="menu-movel" inert={!aberta} hidden={!aberta} className={`fixed inset-x-0 bottom-0 top-[72px] z-[19] flex-col overflow-auto bg-bg px-4 pb-6 pt-2 lg:hidden ${aberta ? 'flex' : 'hidden'}`}>
      <nav aria-label="Menu" className="flex flex-1 flex-col">
        {[...grupos.slice(0, 1), null, ...grupos.slice(1)].map((grupo) => {
          if (grupo === null) return linkParaQuem
          const aberto = grupoAberto === grupo.id
          const painel = `${ids}-${grupo.id}`
          return (
            <div key={grupo.id} className="border-b border-border">
              <button
                type="button"
                aria-expanded={aberto}
                aria-controls={painel}
                onClick={() => setGrupoAberto(aberto ? null : grupo.id)}
                className={`flex min-h-14 w-full items-center justify-between rounded-md px-3 text-left text-lg font-semibold ${grupoTemAtual(grupo, pathname) ? 'text-[var(--primary-text)]' : 'text-text-primary'} ${focusRing}`}
              >
                {grupo.rotulo}
                <ChevronDown aria-hidden="true" className={`size-[18px] text-text-muted transition-transform duration-200 ${aberto ? 'rotate-180' : ''}`} />
              </button>
              <div id={painel} hidden={!aberto} className="pb-2.5">
                {grupo.secoes.map((secao, i) => (
                  <div key={secao.titulo ?? i}>
                    {secao.titulo && <p className="mb-1 ml-3 mt-2.5 text-xs font-semibold text-text-muted">{secao.titulo}</p>}
                    <ul>
                      {secao.itens.map((item) => (
                        <li key={item.id}><ItemDeNavegacao item={item} base={base} atual={itemAtual(item)} onNavegar={onFechar} compacto /></li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </nav>
      {onAgendar ? (
        <button type="button" onClick={() => { onFechar(); onAgendar(undefined, 'menu') }} className={`${landingButtonClasses.primary} mt-6 h-12 w-full text-base`}>
          Agendar demonstração
        </button>
      ) : (
        <a href="/#contato" onClick={onFechar} className={`${landingButtonClasses.primary} mt-6 h-12 w-full text-base`}>
          Agendar demonstração
        </a>
      )}
    </div>
  )
}
