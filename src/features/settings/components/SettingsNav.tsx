import { useSyncExternalStore } from 'react'
import { NavLink } from 'react-router-dom'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { getSettingsGroups } from '../access'

const linkClass = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary lg:flex lg:w-full lg:whitespace-normal lg:py-1.5 ${isActive ? 'bg-primary/15 text-primary' : 'text-text-secondary hover:bg-surface hover:text-text-primary'}`

/**
 * Story 37.5: navegação da área de Configurações em três seções (Cadastros, Regras do cliente, Empresa e acesso).
 * Lateral no desktop; no celular vira uma faixa rolável por dentro (a página não rola na horizontal). Mostra só os
 * itens que existem e que o papel pode acessar.
 */
export function SettingsNav() {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const groups = getSettingsGroups(auth.user?.roles ?? [])
  if (groups.length === 0) return null

  return <nav aria-label="Configurações" className="mb-5 flex gap-4 overflow-x-auto border-b border-border pb-3 lg:mb-0 lg:flex-col lg:gap-5 lg:overflow-visible lg:border-b-0 lg:pb-0">
    {groups.map((group) => <div key={group.id} role="group" aria-labelledby={`settings-group-${group.id}`} className="flex shrink-0 items-center gap-1 lg:flex-col lg:items-stretch">
      <p id={`settings-group-${group.id}`} className="shrink-0 px-3 text-[11px] font-semibold uppercase tracking-wide text-text-muted lg:mb-1">{group.label}</p>
      {group.items.map(({ label, to }) => <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>)}
    </div>)}
  </nav>
}
