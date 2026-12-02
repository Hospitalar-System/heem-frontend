import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireRole } from '@/app/RequireRole'
import { ThemeProvider } from '@/app/theme-provider'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import type { UserProfileDTO } from '@/features/auth/types'
import { DashboardPage } from '../pages/DashboardPage'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/axios', () => ({ apiClient: { get } }))
vi.mock('../components/WorkOrdersChart', () => ({ WorkOrdersChart: () => null }))

const adminUser: UserProfileDTO = {
  id: 'user-admin',
  name: 'Ana Silva',
  email: 'ana@hospital.com.br',
  roles: ['admin_cliente'],
  tenantId: 'tenant-1',
}

function response() {
  return {
    kpis: {
      activeEquipment: { value: 1284, changePercent: 2.4 },
      openWorkOrders: { value: 3, newToday: 1 },
      emergencies: { value: 3, criticalOpen: 1 },
      availability: { percent: 77.68, weeklyChangePp: -0.4 },
    },
    agendadas: 2,
    emExecucao: 1,
    concluidas: 4,
    canceladas: 1,
    equipamentosAtivos: 1284,
    chamadosAbertosPorSeveridade: { BAIXA: 0, MEDIA: 1, ALTA: 1, CRITICA: 1 },
    chamadosSlaVencido: 4,
    disponibilidadePercentual: 77.68,
    otsPreventivasAtrasadas: 7,
    documentosVencendo30d: 2,
    chamadosRecentes: [{
      id: 'ticket-uuid-5',
      codigo: 'CH-5',
      hospitalId: 'h-1',
      equipamentoId: 'e-1',
      severidade: 'alta',
      status: 'aberto',
      abertoEm: '2026-10-03T22:07:46.304410Z',
      slaStatus: null,
    }],
  }
}

function indicators() {
  return {
    mttaHoras: 1.5,
    mttrHoras: 12.25,
    mtbfHoras: 340,
    severidadesConsideradas: [],
    grupos: [
      { grupoId: 'sector-1', grupoNome: 'UTI Adulto', mtbfHoras: 240 },
      { grupoId: 'sector-2', grupoNome: 'Centro Cirúrgico', mtbfHoras: 190 },
      { grupoId: 'sector-3', grupoNome: 'Emergência', mtbfHoras: 118 },
    ],
  }
}

function mockDashboardResponse(payload: unknown) {
  get.mockImplementation(async (path: string) => ({ data: path === '/relatorios/indicadores' ? indicators() : payload }))
}

function renderDashboard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<h1>Login</h1>} />
            <Route path="/platform/clients" element={<h1>Dashboard da plataforma</h1>} />
            <Route path="/field" element={<h1>Dashboard técnico</h1>} />
            <Route path="/dashboard" element={<RequireRole role="admin_cliente"><DashboardPage /></RequireRole>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    clearAuthSession()
    get.mockReset()
    get.mockImplementation(async (path: string) => ({ data: path === '/relatorios/indicadores' ? indicators() : response() }))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('redireciona para login quando não há sessão autenticada', async () => {
    renderDashboard()
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('permite acesso ao admin_cliente e carrega o agregado do backend', async () => {
    setAuthSession('access-token', adminUser)
    renderDashboard()

    expect(screen.getByLabelText('Carregando dashboard')).toHaveAttribute('aria-busy', 'true')
    expect(await screen.findByRole('article', { name: 'Equipamentos ativos' })).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith('/relatorios/dashboard')
    expect(screen.getByText('1.284')).toBeInTheDocument()
    expect(screen.getByText('+2,4% vs mês anterior')).toBeInTheDocument()
    expect(screen.getByText('1 nova OT hoje')).toBeInTheDocument()
    expect(screen.getByText('−0,4 p.p. nesta semana')).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: 'Chamados abertos' })).getByText('3')).toHaveClass('text-text-primary')
    expect(screen.getByText('77,7%')).toBeInTheDocument() // no máximo 1 casa decimal
    expect(screen.getByRole('heading', { name: 'Chamados recentes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'CH-5' })).toHaveAttribute('href', '/tickets/ticket-uuid-5')
    expect(within(screen.getByRole('article', { name: 'Preventivas atrasadas' })).getByText('7')).toBeInTheDocument()
  })

  it('mostra MTTA, MTTR e MTBF dos últimos 30 dias com ajuda acessível', async () => {
    setAuthSession('access-token', adminUser)
    renderDashboard()
    const section = await screen.findByRole('region', { name: 'Tempos de manutenção' })
    await waitFor(() => expect(within(section).getByText('340 h')).toBeInTheDocument())
    expect(within(section).getByText('1,5 h')).toBeInTheDocument()
    expect(within(section).getByText('12,3 h')).toBeInTheDocument()
    const call = get.mock.calls.find(([path]) => path === '/relatorios/indicadores')
    expect(call?.[1].params.desde).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/)
    expect(call?.[1].params.ate).toMatch(/T23:59:59.999Z$/)
    expect(call?.[1].params.agrupar).toBe('setor')
    expect(await screen.findByRole('img', { name: 'MTBF por setor nos últimos 30 dias: UTI Adulto: 240 h, Centro Cirúrgico: 190 h, Emergência: 118 h' })).toBeInTheDocument()
  })

  it('indica sem dados no período quando o indicador é nulo', async () => {
    get.mockImplementation(async (path: string) => ({ data: path === '/relatorios/indicadores' ? { ...indicators(), mtbfHoras: null } : response() }))
    setAuthSession('access-token', adminUser)
    renderDashboard()
    const section = await screen.findByRole('region', { name: 'Tempos de manutenção' })
    await waitFor(() => expect(within(section).getAllByText('—').length).toBeGreaterThan(0))
  })

  it('mostra estado vazio no gráfico quando não há MTBF agrupado por setor', async () => {
    get.mockImplementation(async (path: string) => ({ data: path === '/relatorios/indicadores' ? { ...indicators(), grupos: [] } : response() }))
    setAuthSession('access-token', adminUser)
    renderDashboard()

    expect(await screen.findByText('Sem dados de MTBF por setor')).toBeInTheDocument()
  })

  it('falha dos indicadores não derruba o restante do painel e permite tentar de novo', async () => {
    const user = userEvent.setup()
    let fail = true
    get.mockImplementation(async (path: string) => {
      if (path === '/relatorios/indicadores') {
        if (fail) throw new Error('falha')
        return { data: indicators() }
      }
      return { data: response() }
    })
    setAuthSession('access-token', adminUser)
    renderDashboard()
    expect(await screen.findByText('1.284')).toBeInTheDocument()
    const times = await screen.findByRole('region', { name: 'Tempos de manutenção' })
    const alert = await within(times).findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar os tempos')
    fail = false
    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('340 h')).toBeInTheDocument()
  })

  it('torna o cartão de documentos vencendo um atalho para a lista filtrada', async () => {
    setAuthSession('access-token', adminUser)
    renderDashboard()
    await screen.findByRole('article', { name: 'Equipamentos ativos' })
    const links = screen.getAllByRole('link', { name: /Documentos vencendo/ })
    expect(links.length).toBeGreaterThanOrEqual(2) // cartão Atenção e chip da faixa Avisos
    links.forEach((link) => expect(link).toHaveAttribute('href', '/assets?documentos=vencendo'))
    links[0].focus()
    expect(links[0]).toHaveFocus()
  })

  it('apresenta o empty state para um agregado sem atividade', async () => {
    const empty = { agendadas: 0, emExecucao: 0, concluidas: 0, canceladas: 0, equipamentosAtivos: 0, chamadosAbertosPorSeveridade: {}, chamadosSlaVencido: 0, disponibilidadePercentual: null, otsPreventivasAtrasadas: 0, documentosVencendo30d: 0, chamadosRecentes: [] }
    mockDashboardResponse(empty)
    setAuthSession('access-token', adminUser)
    renderDashboard()

    expect(await screen.findByRole('heading', { name: 'Ainda não há dados para exibir' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cadastrar equipamento' })).toHaveAttribute('href', '/assets/new')
  })

  it('mostra erro de contrato/API e tenta novamente sem recarregar a página', async () => {
    const user = userEvent.setup()
    let shouldFail = true
    get.mockImplementation(async (path: string) => {
      if (path === '/relatorios/dashboard' && shouldFail) {
        shouldFail = false
        throw new Error('falha de rede')
      }
      return { data: path === '/relatorios/indicadores' ? indicators() : response() }
    })
    setAuthSession('access-token', adminUser)
    renderDashboard()

    const networkAlert = await screen.findByRole('alert')
    expect(networkAlert).toHaveTextContent('Não foi possível carregar o dashboard')
    expect(networkAlert).toHaveTextContent('Verifique sua conexão')
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(get.mock.calls.filter(([path]) => path === '/relatorios/dashboard')).toHaveLength(2))
    expect(await screen.findByText('1.284')).toBeInTheDocument()
  })

  it('não renderiza como real uma resposta fora do contrato do agregado', async () => {
    mockDashboardResponse({ kpis: {} })
    setAuthSession('access-token', adminUser)
    renderDashboard()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar o dashboard')
    expect(alert).toHaveTextContent('formato que o painel ainda não reconhece')
    expect(screen.queryByText('1.284')).not.toBeInTheDocument()
  })

  it('não quebra com campos nulos, ausentes ou desconhecidos', async () => {
    mockDashboardResponse({ equipamentosAtivos: 3, disponibilidadePercentual: null, chamadosRecentes: [{ id: 'x', codigo: null, severidade: 'desconhecida', slaStatus: 'novo' }], campoNovo: true })
    setAuthSession('access-token', adminUser)
    renderDashboard()

    expect(await screen.findByRole('article', { name: 'Equipamentos ativos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Disponibilidade' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /^Disponibilidade: —/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'x' })).toHaveAttribute('href', '/tickets/x')
  })

  it('abre notificações indisponíveis e oferece o botão de alternar o tema', async () => {
    const user = userEvent.setup()
    get.mockImplementation(async (path: string) => ({ data: path === '/notificacoes/contagem' ? { naoLidas: 0 } : path === '/notificacoes' ? [] : path === '/relatorios/indicadores' ? indicators() : response() }))
    setAuthSession('access-token', adminUser)
    renderDashboard()

    await user.click(await screen.findByRole('button', { name: /^Notificações/ }))
    expect(screen.getByRole('dialog', { name: 'Notificações' })).toBeInTheDocument()
    expect(screen.getByText('Nenhuma notificação')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: /^Mudar para o tema (claro|escuro)$/ })).toBeInTheDocument()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
