import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ROTA_INDICADORES } from './reports-routes'
import { rotaDoTema, TEMAS } from './reports-themes'

const linkClass = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-[32px] shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${isActive ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-text-secondary hover:text-text-primary'}`

/** Story 39.3: um endereço por tema dos indicadores. */
export function ThemeNav() {
  const ref = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  // No celular as pílulas rolam: a da aba aberta precisa ficar na tela.
  useEffect(() => {
    ref.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ inline: 'center', block: 'nearest' })
  }, [pathname])
  return <nav ref={ref} aria-label="Temas dos indicadores" className="flex gap-2 overflow-x-auto pb-1">
    {TEMAS.map((tema) => <NavLink key={tema.id} end to={rotaDoTema(ROTA_INDICADORES, tema)} className={linkClass}>{tema.label}</NavLink>)}
  </nav>
}
