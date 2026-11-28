import { NavLink } from 'react-router-dom'

const linkClass = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${isActive ? 'bg-primary/15 text-primary' : 'text-text-secondary hover:bg-surface hover:text-text-primary'}`

/** Sub-navegação do estoque: itens, locais e movimentações. */
export function EstoqueNav() {
  return <nav aria-label="Estoque" className="-mx-1 mb-5 flex gap-1 overflow-x-auto border-b border-border px-1 pb-3">
    <NavLink to="/estoque" end className={linkClass}>Itens</NavLink>
    <NavLink to="/estoque/locais" className={linkClass}>Locais</NavLink>
    <NavLink to="/estoque/movimentacoes" className={linkClass}>Movimentações</NavLink>
  </nav>
}
