import { NavLink } from 'react-router-dom'

const linkClass = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${isActive ? 'bg-primary-soft text-primary' : 'text-text-secondary hover:bg-surface hover:text-text-primary'}`

/** Sub-navegação do menu Custos (Epic 32). Os lançamentos ficam na aba Custos de cada equipamento. */
export function CustosNav() {
  return <nav aria-label="Custos" className="-mx-1 mb-5 flex gap-1 overflow-x-auto border-b border-border px-1 pb-3">
    <NavLink to="/custos" end className={linkClass}>Visão geral</NavLink>
    <NavLink to="/custos/notas" className={linkClass}>Notas fiscais</NavLink>
  </nav>
}
