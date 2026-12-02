import { Maximize2, Menu, Minimize2, Plus, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { ThemeSwitcher } from '@/app/ThemeSwitcher'
import { useBodyScrollLock } from '@/components/ui/useBodyScrollLock'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { useDashboardSummary } from '../api/dashboard'
import { DashboardAttention } from '../components/DashboardAttention'
import { DashboardKpis } from '../components/DashboardKpis'
import { DashboardSidebar } from '../components/DashboardSidebar'
import { DashboardUserMenu } from '../components/DashboardUserMenu'
import { useSidebarPreference } from '../hooks/useSidebarPreference'
import { DashboardEmptyState, DashboardErrorState, DashboardLoadingState } from '../components/DashboardStates'
import { NotificationsPopover } from '../components/NotificationsPopover'
import { RecentTicketsTable } from '../components/RecentTicketsTable'
import { WorkOrdersChart } from '../components/WorkOrdersChart'
import { AdminPanel } from '../panel/AdminPanel'
import { useAutoRefresh, useLastUpdated } from '../panel/auto-refresh'
import { useFullscreen } from '../panel/fullscreen'
import { DashboardContractError, isDashboardSummaryEmpty } from '../types'

const lastUpdatedLabel = (at: number | null) => (at ? new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : null)

/** Resumo dos demais papéis: os indicadores de manutenção (/relatorios/indicadores) são só do administrador, então não são pedidos. */
function BasicSummary({ summary, search }: { summary: NonNullable<ReturnType<typeof useDashboardSummary>['data']>; search: string }) {
  return <div className="space-y-4 xl:space-y-5">
    <DashboardKpis data={summary} />
    <DashboardAttention data={summary} />
    <WorkOrdersChart data={summary.workOrdersByStatus} />
    <RecentTicketsTable tickets={summary.recentTickets} query={search} />
  </div>
}

export function DashboardPage() {
  const [search, setSearch] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { collapsed, toggleCollapsed } = useSidebarPreference()
  useBodyScrollLock(mobileNavOpen)
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const isAdmin = auth.user?.roles.includes('admin_cliente') ?? false
  const dashboard = useDashboardSummary()
  const summary = dashboard.data
  const isEmpty = summary ? isDashboardSummaryEmpty(summary) : false

  const pageRef = useRef<HTMLElement>(null)
  const fullscreenButton = useRef<HTMLButtonElement>(null)
  const wasActive = useRef(false)
  const fullscreen = useFullscreen(pageRef)
  const showFullscreen = isAdmin && fullscreen.supported
  const active = isAdmin && fullscreen.active
  useAutoRefresh(active)
  const updatedAt = lastUpdatedLabel(useLastUpdated())
  useEffect(() => {
    if (wasActive.current && !fullscreen.active) fullscreenButton.current?.focus()
    wasActive.current = fullscreen.active
  }, [fullscreen.active])

  const fullscreenToggle = (label: string, Icon: typeof Maximize2, onClick: () => void, ref?: typeof fullscreenButton) => (
    <button ref={ref} type="button" onClick={onClick} className="inline-flex h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-surface px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary"><Icon aria-hidden="true" size={14} />{label}</button>
  )

  return (
    <main ref={pageRef} className="flex min-h-screen w-full bg-bg text-text-primary">
      {!active && <div className={`fixed inset-0 z-40 bg-bg/80 transition-opacity motion-reduce:transition-none lg:hidden ${mobileNavOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />}
      {!active && (
        <div className={`sticky top-0 hidden h-screen h-dvh shrink-0 self-start transition-[width] duration-200 motion-reduce:transition-none lg:flex ${collapsed ? 'w-[72px]' : 'w-[248px]'}`}>
          <DashboardSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        </div>
      )}

      {mobileNavOpen && !active && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Fechar navegação" onClick={() => setMobileNavOpen(false)} className="absolute inset-0 bg-bg/80" />
          <div className="relative z-10 h-full w-[248px] shadow-xl">
            <DashboardSidebar onNavigate={() => setMobileNavOpen(false)} />
            <button type="button" aria-label="Fechar menu" onClick={() => setMobileNavOpen(false)} className="absolute right-2 top-4 grid size-8 place-items-center rounded-md bg-surface text-text-primary"><X size={16} /></button>
          </div>
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        {active ? (
          <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-bg px-4">
            <h1 className="text-base font-semibold text-text-primary">Dashboard</h1>
            <div className="flex items-center gap-3">
              <p className="text-sm text-text-secondary" aria-live="off">{updatedAt ? `Atualizado às ${updatedAt}` : 'Carregando…'}</p>
              {fullscreenToggle('Sair da tela cheia', Minimize2, () => void fullscreen.exit())}
            </div>
          </header>
        ) : (
          <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-border bg-bg px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" aria-label="Abrir navegação" onClick={() => setMobileNavOpen(true)} className="grid size-8 shrink-0 place-items-center rounded-md text-text-secondary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary lg:hidden">
                <Menu aria-hidden="true" size={17} />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold leading-5 text-text-primary">Dashboard</h1>
                <p className="truncate text-xs leading-4 text-text-muted">{isAdmin && updatedAt ? `Resumo operacional · atualizado às ${updatedAt}` : 'Resumo operacional'}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <label className="relative hidden h-[38px] w-[280px] xl:block">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                <input
                  type="search"
                  aria-label="Buscar equipamento, OT ou chamado"
                  placeholder="Buscar equipamento, OT, chamado…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="h-full w-full rounded-md border border-border bg-surface pl-8 pr-3 text-[13px] text-text-primary outline-none placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </label>
              {showFullscreen ? fullscreenToggle('Tela cheia', Maximize2, () => void fullscreen.enter(), fullscreenButton) : null}
              <NotificationsPopover />
              <ThemeSwitcher />
              <Link to="/work-orders/new" className="inline-flex h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand outline-none transition hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary">
                <Plus aria-hidden="true" size={13} /> Nova OT
              </Link>
              <DashboardUserMenu />
            </div>
          </header>
        )}

        <div className={`min-w-0 flex-1 ${active ? 'p-4' : 'p-4 md:p-6 xl:px-8 xl:py-7'}`}>
          {dashboard.isPending ? <DashboardLoadingState /> : null}
          {dashboard.isError ? <DashboardErrorState kind={dashboard.error instanceof DashboardContractError ? 'contract' : 'network'} onRetry={() => void dashboard.refetch()} /> : null}
          {!dashboard.isPending && !dashboard.isError && isEmpty ? <DashboardEmptyState /> : null}
          {!dashboard.isPending && !dashboard.isError && summary && !isEmpty && (isAdmin ? <AdminPanel summary={summary} search={search} fullscreen={active} /> : <BasicSummary summary={summary} search={search} />)}
        </div>
      </section>
    </main>
  )
}

