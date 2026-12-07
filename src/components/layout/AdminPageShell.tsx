import { Menu, Search, X } from 'lucide-react'
import { useState, type PropsWithChildren, type ReactNode } from 'react'
import { ThemeSwitcher } from '@/app/ThemeSwitcher'
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar'
import { DashboardUserMenu } from '@/features/dashboard/components/DashboardUserMenu'
import { useSidebarPreference } from '@/features/dashboard/hooks/useSidebarPreference'
import { NotificationsPopover } from '@/features/dashboard/components/NotificationsPopover'
import { useBodyScrollLock } from '@/components/ui/useBodyScrollLock'
import { isDemoMode } from '@/lib/demo-mode'
import { Badge } from '@/components/ui/Badge'
import { HelpButton } from '@/features/help/HelpButton'
import type { TopicoAjuda } from '@/features/help/conteudo'

export function AdminPageShell({ title, subtitle, action, tabs, sideNav, help, tituloEmDuasLinhas, children }: PropsWithChildren<{ title: string; subtitle?: string; action?: ReactNode; tabs?: ReactNode; /** Story 37.5: navegação lateral da área (Configurações); no celular fica acima do conteúdo. */ sideNav?: ReactNode; /** Story 34.2: tópico da ajuda curta da tela (botão "?" no cabeçalho). */ help?: TopicoAjuda; /** No celular o título longo quebra em duas linhas e o subtítulo some. */ tituloEmDuasLinhas?: boolean }>) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { collapsed, toggleCollapsed } = useSidebarPreference()
  useBodyScrollLock(mobileNavOpen)

  return (
    <main className="flex min-h-screen w-full bg-bg text-text-primary">
      <div className={`sticky top-0 hidden h-screen h-dvh shrink-0 self-start transition-[width] duration-200 motion-reduce:transition-none lg:flex ${collapsed ? 'w-[72px]' : 'w-[248px]'}`}><DashboardSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} /></div>
      {mobileNavOpen && <div className="fixed inset-0 z-50 flex lg:hidden">
        <button type="button" aria-label="Fechar navegação" onClick={() => setMobileNavOpen(false)} className="absolute inset-0 bg-bg/80" />
        <div className="relative z-10 h-full w-[248px] shadow-xl"><DashboardSidebar onNavigate={() => setMobileNavOpen(false)} />
          <button type="button" aria-label="Fechar menu" onClick={() => setMobileNavOpen(false)} className="absolute right-2 top-4 grid size-8 place-items-center rounded-md bg-surface"><X size={16} /></button>
        </div>
      </div>}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-border bg-bg px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Abrir navegação" onClick={() => setMobileNavOpen(true)} className="grid size-8 shrink-0 place-items-center rounded-md text-text-secondary hover:bg-surface lg:hidden"><Menu size={17} /></button>
            <div className="min-w-0"><h1 className={`text-base font-semibold leading-5 ${tituloEmDuasLinhas ? 'max-sm:line-clamp-2 sm:truncate' : 'truncate'}`}>{title}</h1>{subtitle && <p className={`truncate text-[11px] leading-4 text-text-muted ${tituloEmDuasLinhas ? 'max-sm:hidden' : ''}`}>{subtitle}</p>}</div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <label className="relative hidden h-[38px] w-[240px] xl:block"><Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} /><input type="search" aria-label="Pesquisar" placeholder="Pesquisar" className="h-full w-full rounded-md border border-border bg-surface pl-8 pr-3 text-[13px] outline-none placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
            {isDemoMode && <Badge variant="warning" className="hidden sm:inline-flex">Demonstração · dados locais</Badge>}
            <NotificationsPopover /><ThemeSwitcher />{help ? <HelpButton topico={help} /> : null}{action}<DashboardUserMenu />
          </div>
        </header>
        {sideNav
          ? <div className="min-w-0 flex-1 p-4 md:p-6 xl:flex xl:items-start xl:gap-6 xl:px-8 xl:py-7"><aside className="min-w-0 xl:sticky xl:top-[92px] xl:w-52 xl:shrink-0">{sideNav}</aside><div className="min-w-0 flex-1">{tabs}{children}</div></div>
          : <div className="min-w-0 flex-1 p-4 md:p-6 xl:px-8 xl:py-7">{tabs}{children}</div>}
      </section>
    </main>
  )
}
