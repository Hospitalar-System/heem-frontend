import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import type { UserRole } from '@/features/auth/types'
import { WorkOrdersTabs } from '@/features/maintenance/components/WorkOrdersTabs'
import { getSettingsGroups, getSettingsSections, settingsSections } from '../access'
import { SettingsNav } from '../components/SettingsNav'

function login(roles: UserRole[]) {
  clearAuthSession()
  setAuthSession('token', { id: 'user-1', name: 'Teste', roles, tenantId: 'tenant-1' })
}

afterEach(() => clearAuthSession())

describe('SettingsNav (Story 37.5)', () => {
  it('admin_cliente vê as três seções com os itens disponíveis e a ativa tem aria-current', () => {
    login(['admin_cliente'])
    render(<MemoryRouter initialEntries={['/settings/regras/sla']}><SettingsNav /></MemoryRouter>)
    const nav = screen.getByRole('navigation', { name: 'Configurações' })
    expect(within(nav).getAllByRole('group').map((g) => g.getAttribute('aria-labelledby'))).toEqual(['settings-group-cadastros', 'settings-group-regras', 'settings-group-empresa'])
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(['Fornecedores', 'Contratos de manutenção', 'Categorias', 'Importação em lote', 'Política de SLA', 'Qualidade da análise e avisos', 'Vida útil por marca e modelo', 'Perfil da empresa', 'Usuários e papéis'])
    expect(screen.getByRole('link', { name: 'Política de SLA' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Categorias' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Qualidade da análise e avisos' })).toHaveAttribute('href', '/settings/regras/qualidade-da-analise')
    expect(screen.getByRole('link', { name: 'Usuários e papéis' })).toHaveAttribute('href', '/settings/empresa/usuarios')
    expect(screen.getByRole('link', { name: 'Perfil da empresa' })).toHaveAttribute('href', '/settings/empresa/perfil')
  })

  it('Fornecedores (37.1) e Contratos de manutenção (38.1) aparecem; todos os itens do registro estão disponíveis', () => {
    login(['admin_cliente'])
    render(<MemoryRouter><SettingsNav /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Fornecedores' })).toHaveAttribute('href', '/settings/cadastros/fornecedores')
    expect(screen.getByRole('link', { name: 'Contratos de manutenção' })).toHaveAttribute('href', '/settings/cadastros/contratos')
    expect(settingsSections.filter((s) => !s.disponivel)).toEqual([])
  })

  it('item só aparece quando disponivel e permitido; seção sem item some', () => {
    const contratos = settingsSections.find((s) => s.label === 'Contratos de manutenção')!
    contratos.disponivel = false
    try {
      expect(getSettingsGroups(['admin_cliente']).find((g) => g.id === 'cadastros')!.items.map((i) => i.label)).toEqual(['Fornecedores', 'Categorias', 'Importação em lote'])
      expect(getSettingsSections(['tecnico'])).toEqual([])
    } finally {
      contratos.disponivel = true
    }
    expect(getSettingsGroups(['super_admin']).map((g) => g.id)).toEqual(['empresa'])
  })

  it('super_admin vê só Usuários e papéis, dentro de Empresa e acesso', () => {
    login(['super_admin'])
    render(<MemoryRouter initialEntries={['/settings/empresa/usuarios']}><SettingsNav /></MemoryRouter>)
    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['Usuários e papéis'])
    expect(screen.getAllByRole('group')).toHaveLength(1)
    expect(screen.getByText('Empresa e acesso')).toBeInTheDocument()
  })

  it.each([['tecnico'], ['interno_hospital']] as [UserRole][])('%s não vê nada', (role) => {
    login([role])
    render(<MemoryRouter><SettingsNav /></MemoryRouter>)
    expect(screen.queryByRole('navigation', { name: 'Configurações' })).not.toBeInTheDocument()
  })
})

describe('menu lateral', () => {
  it.each([['admin_cliente'], ['super_admin']] as [UserRole][])('%s vê Configurações', (role) => {
    login([role])
    render(<MemoryRouter><DashboardSidebar /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Configurações' })).toHaveAttribute('href', '/settings')
  })

  it.each([['tecnico'], ['interno_hospital']] as [UserRole][])('%s não vê Configurações', (role) => {
    login([role])
    render(<MemoryRouter><DashboardSidebar /></MemoryRouter>)
    expect(screen.queryByRole('link', { name: 'Configurações' })).not.toBeInTheDocument()
  })

  it('não lista mais os itens movidos', () => {
    login(['admin_cliente'])
    render(<MemoryRouter><DashboardSidebar /></MemoryRouter>)
    for (const name of ['Categorias', 'Política de SLA', 'Importação em lote', 'Usuários & Papéis', 'Planos preventivos', 'Campanha de preventiva']) {
      expect(screen.queryByRole('link', { name })).not.toBeInTheDocument()
    }
  })

  it('Ordens de Trabalho fica ativo nas três abas', () => {
    login(['admin_cliente'])
    for (const path of ['/work-orders', '/work-orders/rotinas', '/work-orders/campanhas/camp-1']) {
      const view = render(<MemoryRouter initialEntries={[path]}><DashboardSidebar /></MemoryRouter>)
      expect(screen.getByRole('link', { name: 'Ordens de Trabalho' })).toHaveAttribute('aria-current', 'page')
      view.unmount()
    }
  })
})

describe('WorkOrdersTabs', () => {
  it.each([
    ['/work-orders', 'OTs'],
    ['/work-orders/rotinas', 'Rotinas'],
    ['/work-orders/campanhas', 'Campanhas'],
  ])('em %s a aba ativa é %s', (path, active) => {
    render(<MemoryRouter initialEntries={[path]}><WorkOrdersTabs /></MemoryRouter>)
    const links = screen.getAllByRole('link')
    expect(links.map((a) => a.textContent)).toEqual(['OTs', 'Rotinas', 'Agenda', 'Campanhas'])
    expect(links.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent)).toEqual([active])
  })
})
