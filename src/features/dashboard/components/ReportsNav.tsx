import { NavLink } from 'react-router-dom'
import { ABAS_DE_RELATORIOS } from './reports-routes'

const linkClass = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${isActive ? 'bg-primary-soft text-primary' : 'text-text-secondary hover:bg-surface hover:text-text-primary'}`

/** Story 39.1: as duas abas da área "Relatórios & Indicadores", cada uma com endereço próprio. */
export function ReportsNav() {
  return <nav aria-label="Relatórios e indicadores" className="-mx-1 mb-5 flex gap-1 overflow-x-auto border-b border-border px-1 pb-3">
    {ABAS_DE_RELATORIOS.map((aba) => <NavLink key={aba.to} to={aba.to} className={linkClass}>{aba.label}</NavLink>)}
  </nav>
}
