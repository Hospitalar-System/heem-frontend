import {
  Activity,
  Boxes,
  BriefcaseBusiness,
  Building2,
  ChartNoAxesColumn,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  UsersRound,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { useId, useState, useSyncExternalStore, type FocusEvent, type MouseEvent } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/brand/BrandMark'
import { logout } from '@/features/auth/api/logout'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import type { UserRole } from '@/features/auth/types'
import { canSeeSettings } from '@/features/settings/access'
import { NOME_PRODUTO } from '@/features/landing/brand'
import { preloadRoute } from '@/lib/route-preload'

const roleLabels: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin_cliente: 'Admin do Cliente',
  tecnico: 'Técnico',
  interno_hospital: 'Interno do Hospital',
}

/** Epic 30: o estoque é do Admin do Cliente e do Técnico. */
const canSeeEstoque = (roles: UserRole[]) => roles.includes('admin_cliente') || roles.includes('tecnico')

const navItems = [
  { label: 'Dashboard', to: '/dashboard', Icon: LayoutDashboard },
  { label: 'Equipamentos', to: '/assets', Icon: Package },
  { label: 'Ordens de Trabalho', to: '/work-orders', Icon: ClipboardList },
  { label: 'Chamados de Emergência', to: '/tickets', Icon: Activity },
  { label: 'Checklists', to: '/checklists', Icon: ClipboardCheck },
  { label: 'Estoque', to: '/estoque', Icon: Boxes },
  { label: 'Hospitais', to: '/hospitals', Icon: Building2 },
  { label: 'Relatórios', to: '/reports', Icon: ChartNoAxesColumn },
  { label: 'Configurações', to: '/settings', Icon: Settings },
]

type TooltipState = { label: string; id: string; top: number; left: number }
type SidebarItemProps = {
  label: string
  to: string
  Icon: typeof LayoutDashboard
  collapsed: boolean
  onNavigate?: () => void
  onTooltipChange: (tooltip: TooltipState | null) => void
}

function SidebarItem({ label, to, Icon, collapsed, onNavigate, onTooltipChange }: SidebarItemProps) {
  const descriptionId = useId()

  function showTooltip(event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) {
    if (!collapsed) return
    const rect = event.currentTarget.getBoundingClientRect()
    onTooltipChange({
      label,
      id: `${descriptionId}-tooltip`,
      top: Math.max(8, Math.min(rect.top + rect.height / 2, window.innerHeight - 8)),
      left: rect.right + 10,
    })
  }

  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      onMouseEnter={(event) => { preloadRoute(to); showTooltip(event) }}
      onFocus={(event) => { preloadRoute(to); showTooltip(event) }}
      onMouseLeave={() => onTooltipChange(null)}
      onBlur={() => onTooltipChange(null)}
      aria-label={collapsed ? label : undefined}
      aria-describedby={collapsed ? `${descriptionId} ${descriptionId}-tooltip` : undefined}
      className={({ isActive }) => `flex min-h-[39px] items-center rounded-md text-[14px] font-medium leading-[17px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${isActive ? 'bg-primary/15 text-primary' : 'text-text-secondary hover:bg-surface hover:text-text-primary'}`}
    >
      <Icon aria-hidden="true" className="size-[16px] shrink-0" strokeWidth={1.8} />
      {!collapsed && <span>{label}</span>}
      {collapsed && <span id={descriptionId} className="sr-only">{label}</span>}
    </NavLink>
  )
}

export function DashboardSidebar({
  onNavigate,
  collapsed = false,
  onToggleCollapsed,
}: {
  onNavigate?: () => void
  collapsed?: boolean
  onToggleCollapsed?: () => void
}) {
  const navigate = useNavigate()
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const menuId = useId()
  const logoutDescriptionId = useId()
  const user = auth.user
  const roles = user?.roles ?? []
  const isSuperAdmin = roles.includes('super_admin')
  const roleLabel = roles.map((role) => roleLabels[role]).find(Boolean) ?? 'Usuário'
  const personName = user?.name?.trim() || user?.email?.trim() || ''
  const displayName = personName || roleLabel
  const visibleNavItems = navItems.filter(({ to }) =>
    (to !== '/settings' || canSeeSettings(roles)) && (to !== '/estoque' || canSeeEstoque(roles)),
  )

  function handleLogout() {
    void logout()
    onNavigate?.()
    navigate('/login', { replace: true })
  }

  return (
    <aside aria-label="Navegação principal" className={`relative flex h-full max-h-dvh w-full shrink-0 flex-col overflow-hidden border-r border-border bg-bg-brand transition-[width] duration-200 motion-reduce:transition-none ${collapsed ? 'items-center' : ''}`}>
      <div className={`flex h-[68px] w-full shrink-0 items-center ${collapsed ? 'justify-center px-0' : 'gap-3 px-[22px]'}`}>
        <BrandMark height={36} alt={collapsed ? NOME_PRODUTO : ''} />
        {!collapsed && <span className="text-[19px] font-bold tracking-tight text-text-primary">{NOME_PRODUTO}</span>}
      </div>

      <div id={menuId} data-testid="sidebar-menu" className="min-h-0 w-full flex-1 overflow-y-auto pb-3">
        {isSuperAdmin && (
          <div className={`mb-3 mt-3 space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}>
            {!collapsed && <p className="mb-2 px-[14px] text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">Administração</p>}
            <SidebarItem label="Clientes" to="/platform/clients" Icon={BriefcaseBusiness} collapsed={collapsed} onNavigate={onNavigate} onTooltipChange={setTooltip} />
            <SidebarItem label="Usuários da Plataforma" to="/platform/users" Icon={UsersRound} collapsed={collapsed} onNavigate={onNavigate} onTooltipChange={setTooltip} />
          </div>
        )}
        {!collapsed && <p className="mb-2 mt-3 px-[26px] text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">Operação</p>}
        <nav aria-label="Operação" className={`space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}>
          {visibleNavItems.map(({ label, to, Icon }) => (
            <SidebarItem key={to} label={label} to={to} Icon={Icon} collapsed={collapsed} onNavigate={onNavigate} onTooltipChange={setTooltip} />
          ))}
        </nav>
      </div>

      <div className={`flex min-h-[60px] w-full shrink-0 items-center border-t border-border ${collapsed ? 'justify-between px-1' : 'gap-2 px-3'}`}>
        <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-bg-brand ${collapsed ? 'size-[30px] text-[10px]' : 'size-[34px] text-[11px]'}`}>{getInitials(personName || roleLabel)}</span>
        {!collapsed && <span className="min-w-0 flex-1">
          <span title={user?.email || undefined} className="block truncate text-[11px] font-semibold text-text-primary">{displayName}</span>
          {personName ? <span className="block truncate text-[11px] text-text-muted">{roleLabel}</span> : null}
        </span>}
        <button type="button" aria-label="Sair" aria-describedby={collapsed ? `${logoutDescriptionId} ${logoutDescriptionId}-tooltip` : undefined} title="Sair" onClick={handleLogout} onMouseEnter={(event) => { if (collapsed) { const rect = event.currentTarget.getBoundingClientRect(); setTooltip({ label: 'Sair', id: `${logoutDescriptionId}-tooltip`, top: rect.top + rect.height / 2, left: rect.right + 10 }) } }} onMouseLeave={() => setTooltip(null)} onFocus={(event) => { if (collapsed) { const rect = event.currentTarget.getBoundingClientRect(); setTooltip({ label: 'Sair', id: `${logoutDescriptionId}-tooltip`, top: rect.top + rect.height / 2, left: rect.right + 10 }) } }} onBlur={() => setTooltip(null)} className={`grid shrink-0 place-items-center rounded-md text-text-secondary outline-none hover:bg-surface hover:text-danger focus-visible:ring-2 focus-visible:ring-primary ${collapsed ? 'size-7' : 'size-8'}`}>
          <LogOut aria-hidden="true" size={15} />
        </button>
        {collapsed && <span id={logoutDescriptionId} className="sr-only">Sair</span>}
      </div>

      {onToggleCollapsed && <div className="flex h-[48px] w-full shrink-0 items-center justify-center border-t border-border">
        <button type="button" aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'} aria-expanded={!collapsed} aria-controls={menuId} onClick={onToggleCollapsed} className="grid size-9 place-items-center rounded-md text-text-secondary outline-none transition-colors hover:bg-surface hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none">
          {collapsed ? <ChevronsRight aria-hidden="true" size={17} /> : <ChevronsLeft aria-hidden="true" size={17} />}
        </button>
      </div>}

      {collapsed && tooltip && typeof document !== 'undefined' && createPortal(
        <span id={tooltip.id} role="tooltip" className="pointer-events-none fixed z-[100] -translate-y-1/2 whitespace-nowrap rounded-md border border-border bg-surface px-3 py-2 text-xs font-medium text-text-primary shadow-lg" style={{ top: tooltip.top, left: tooltip.left }}>
          {tooltip.label}
        </span>,
        document.body,
      )}
    </aside>
  )
}

function getInitials(value: string) {
  const words = value.trim().split('@')[0].split(/[\s._-]+/).filter(Boolean)
  if (words.length > 1) return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase()
  return (words[0] ?? 'U').slice(0, 2).toLocaleUpperCase()
}
