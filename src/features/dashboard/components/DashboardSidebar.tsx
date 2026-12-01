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
  Package,
  Settings,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { useId, useState, useSyncExternalStore, type FocusEvent, type MouseEvent } from 'react'
import { NavLink } from 'react-router-dom'
import { BrandMark } from '@/components/brand/BrandMark'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import type { UserRole } from '@/features/auth/types'
import { canSeeSettings } from '@/features/settings/access'
import { NOME_PRODUTO } from '@/features/landing/brand'
import { preloadRoute } from '@/lib/route-preload'

/** Epic 30: o estoque é do Admin do Cliente e do Técnico. */
const canSeeEstoque = (roles: UserRole[]) => roles.includes('admin_cliente') || roles.includes('tecnico')
/** Epic 32: custos só para o Admin do Cliente. */
const canSeeCustos = (roles: UserRole[]) => roles.includes('admin_cliente')

const navItems = [
  { label: 'Dashboard', to: '/dashboard', Icon: LayoutDashboard },
  { label: 'Equipamentos', to: '/assets', Icon: Package },
  { label: 'Ordens de Trabalho', to: '/work-orders', Icon: ClipboardList },
  { label: 'Chamados de Emergência', to: '/tickets', Icon: Activity },
  { label: 'Checklists', to: '/checklists', Icon: ClipboardCheck },
  { label: 'Estoque', to: '/estoque', Icon: Boxes },
  { label: 'Custos', to: '/custos', Icon: Wallet },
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
      {!collapsed && <span className={to === '/tickets' ? 'whitespace-nowrap text-[13px] tracking-tight' : undefined}>{label}</span>}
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
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const menuId = useId()
  const roles = auth.user?.roles ?? []
  const isSuperAdmin = roles.includes('super_admin')
  const visibleNavItems = navItems.filter(({ to }) =>
    (to !== '/settings' || canSeeSettings(roles)) && (to !== '/estoque' || canSeeEstoque(roles)) && (to !== '/custos' || canSeeCustos(roles)),
  )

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
