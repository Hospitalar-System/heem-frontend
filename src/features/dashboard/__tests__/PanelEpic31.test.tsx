import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import type { UserProfileDTO } from '@/features/auth/types'
import { DashboardPage } from '../pages/DashboardPage'
import { gaugeStatus } from '../panel/gauge'
import { avisosBasicos, contratosVencendo } from '../panel/avisos'
import { ParkCard, ProductivityCard } from '../panel/Band3'
import { useAutoRefresh } from '../panel/auto-refresh'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/axios', () => ({ apiClient: { get } }))
vi.mock('../components/WorkOrdersChart', () => ({ WorkOrdersChart: () => null }))

const user = (roles: UserProfileDTO['roles']): UserProfileDTO => ({ id: 'u', name: 'Ana', email: 'a@h.com', roles, tenantId: 't' })

const summary = {
  kpis: { activeEquipment: { value: 10, changePercent: 1 }, openWorkOrders: { value: 2, newToday: 1 }, emergencies: { value: 1, criticalOpen: 1 }, availability: { percent: 96, weeklyChangePp: 0.5 } },
  agendadas: 1, emExecucao: 1, concluidas: 1, canceladas: 0, equipamentosAtivos: 10, chamadosAbertosPorSeveridade: { CRITICA: 1 }, chamadosSlaVencido: 2, disponibilidadePercentual: 96, otsPreventivasAtrasadas: 3, documentosVencendo30d: 4,
  chamadosRecentes: [{ id: 't1', codigo: 'CH-1', hospitalId: 'h', equipamentoId: 'e', severidade: 'alta', status: 'aberto', abertoEm: '2026-10-03T22:07:46Z', slaStatus: null }],
}
const indicators = {
  mttaHoras: 1, mttrHoras: 2, mtbfHoras: 3, severidadesConsideradas: [], grupos: [],
  produtividadeTecnicos: [{ tecnicoId: 'a', nome: 'Beto Técnico', otsConcluidas: 7, tempoMedioExecucaoMin: 42.5 }, { tecnicoId: 'b', nome: 'Carla', otsConcluidas: 2, tempoMedioExecucaoMin: null }],
  parquePorEstado: [{ estado: 'ativo', quantidade: 8 }, { estado: 'obsoleto', quantidade: 2 }, { estado: 'inativo', quantidade: 0 }],
  emprestimos: { abertos: 3, atrasados: 1, semDataPrevista: 0 },
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><ThemeProvider><MemoryRouter><DashboardPage /></MemoryRouter></ThemeProvider></QueryClientProvider>)
}

describe('Painel do Epic 31', () => {
  beforeEach(() => {
    clearAuthSession()
    get.mockReset()
    get.mockImplementation(async (path: string) => {
      if (path === '/relatorios/indicadores') return { data: indicators }
      if (path === '/relatorios/dashboard') return { data: summary }
      if (path.startsWith('/notificacoes')) return { data: path.endsWith('contagem') ? { naoLidas: 0 } : [] }
      return { data: {} }
    })
  })
  afterEach(() => { vi.restoreAllMocks(); Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen') })

  it('administrador vê o painel completo: seis KPIs, medidor, faixa Avisos, produtividade e parque', async () => {
    setAuthSession('t', user(['admin_cliente']))
    renderPage()
    expect(await screen.findByRole('article', { name: 'SLA de resolução no prazo' })).toBeInTheDocument()
    for (const name of ['Equipamentos ativos', 'OT em aberto', 'Chamados abertos', 'Preventivas atrasadas', 'Assinaturas pendentes']) expect(screen.getByRole('article', { name })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /^Disponibilidade: 96%/ })).toBeInTheDocument()
    const prod = await screen.findByRole('list', { name: 'Produtividade dos técnicos' })
    expect(within(prod).getByText(/Beto Técnico/)).toBeInTheDocument()
    expect(within(prod).getByText(/42,5 min/)).toBeInTheDocument()
    expect(within(prod).getByText(/sem tempo/)).toBeInTheDocument()
    const park = await screen.findByRole('list', { name: 'Equipamentos por estado' })
    expect(within(park).getByText('Obsoleto')).toBeInTheDocument()
    const avisos = screen.getByRole('region', { name: 'Avisos' })
    expect(within(avisos).getByRole('link', { name: /Empréstimos em atraso: 1/ })).toHaveAttribute('href', '/assets?emprestimo=atrasado')
    expect(within(avisos).getByRole('link', { name: /Estoque em alerta/ })).toHaveAttribute('href', '/estoque/alertas')
  })

  it('técnico e interno recebem o resumo sem pedir os indicadores do administrador (nada de erro nem cartão em branco)', async () => {
    for (const role of ['tecnico', 'interno_hospital'] as const) {
      get.mockClear()
      clearAuthSession()
      setAuthSession('t', user([role]))
      const view = renderPage()
      expect(await screen.findByRole('link', { name: 'CH-1' })).toBeInTheDocument()
      expect(get.mock.calls.some(([path]) => String(path).startsWith('/relatorios/') && path !== '/relatorios/dashboard')).toBe(false)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Avisos' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Tela cheia/ })).not.toBeInTheDocument()
      view.unmount()
    }
  })

  it('botão Tela cheia só aparece com suporte; entra, mostra a barra mínima e Esc/sair devolve o foco ao botão', async () => {
    const requestFullscreen = vi.fn(async () => { Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => document.documentElement }); document.dispatchEvent(new Event('fullscreenchange')) })
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: requestFullscreen })
    const exitFullscreen = vi.fn(async () => { Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => null }); document.dispatchEvent(new Event('fullscreenchange')) })
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exitFullscreen })
    setAuthSession('t', user(['admin_cliente']))
    renderPage()
    const enter = await screen.findByRole('button', { name: 'Tela cheia' })
    await userEvent.setup().click(enter)
    const exit = await screen.findByRole('button', { name: 'Sair da tela cheia' })
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByText(/Atualizado às/)).toBeInTheDocument()
    await userEvent.setup().click(exit)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tela cheia' })).toHaveFocus())
    Reflect.deleteProperty(document, 'fullscreenElement')
  })

  it('concordância no singular e abertura curta (dd/MM hh:mm) nos chamados recentes', async () => {
    get.mockImplementation(async (path: string) => {
      if (path === '/relatorios/indicadores') return { data: { ...indicators, chamadosDePreventiva: { manuais: 0, automaticos: 1 }, assinaturasPendentes: { ots: 1, chamados: 1, campanhas: 1 } } }
      if (path === '/relatorios/dashboard') return { data: summary }
      if (path.startsWith('/notificacoes')) return { data: path.endsWith('contagem') ? { naoLidas: 0 } : [] }
      return { data: {} }
    })
    setAuthSession('t', user(['admin_cliente']))
    renderPage()
    expect(await screen.findByText('1 crítico em aberto')).toBeInTheDocument()
    expect(await screen.findByText('1 automático')).toBeInTheDocument()
    expect(screen.getByText('1 OT · 1 ch. · 1 camp.')).toBeInTheDocument()
    expect(screen.getByText(/^\d{2}\/\d{2} \d{2}:\d{2}$/)).toBeInTheDocument()
  })

  it('medidor: meta 95%, atenção abaixo de 95%, crítico abaixo de 85%, sem dado neutro', () => {
    expect(gaugeStatus(95).label).toBe('Dentro da meta')
    expect(gaugeStatus(94.9).label).toBe('Atenção')
    expect(gaugeStatus(85).label).toBe('Atenção')
    expect(gaugeStatus(84.9).label).toBe('Crítico')
    expect(gaugeStatus(null).label).toBe('Sem dado')
  })

  it('contratos de SLA vencendo contam só contrato com fim em até 30 dias; avisos básicos sempre existem', () => {
    const now = Date.parse('2026-12-02T12:00:00')
    expect(contratosVencendo([
      { hospitalId: '1', hospitalNome: 'A', politica: 'contrato', vigenciaFim: '2026-12-20' },
      { hospitalId: '2', hospitalNome: 'B', politica: 'contrato', vigenciaFim: '2027-03-01' },
      { hospitalId: '3', hospitalNome: 'C', politica: 'cliente', vigenciaFim: '2026-12-10' },
      { hospitalId: '4', hospitalNome: 'D', politica: 'contrato', vigenciaFim: null },
    ], now)).toBe(1)
    expect(avisosBasicos({ overdueSla: 0, criticalTicketsOpen: 0, expiringDocuments: 0, expiringDocumentsWithinDays: 30 } as never)).toHaveLength(3)
  })

  it('cartões novos: produtividade e parque tratam carregando, erro e vazio sem sumir', () => {
    const refetch = vi.fn()
    const { rerender } = render(<MemoryRouter><ProductivityCard query={{ data: undefined, isPending: true, isError: false, refetch }} /></MemoryRouter>)
    expect(screen.getByLabelText('Carregando a produtividade')).toHaveAttribute('aria-busy', 'true')
    rerender(<MemoryRouter><ProductivityCard query={{ data: undefined, isPending: false, isError: true, refetch }} /></MemoryRouter>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(<MemoryRouter><ParkCard query={{ data: { ...indicators, parquePorEstado: [] } as never, isPending: false, isError: false, refetch }} /></MemoryRouter>)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('atualização automática: só ligada refaz as consultas e pausa com a aba oculta', () => {
    vi.useFakeTimers()
    const invalidate = vi.fn()
    const client = new QueryClient()
    client.invalidateQueries = invalidate as never
    function Probe({ on }: { on: boolean }) { useAutoRefresh(on, 1000); return null }
    const wrap = (on: boolean) => <QueryClientProvider client={client}><Probe on={on} /></QueryClientProvider>
    const { rerender, unmount } = render(wrap(false))
    act(() => { vi.advanceTimersByTime(5000) })
    expect(invalidate).not.toHaveBeenCalled()
    rerender(wrap(true))
    act(() => { vi.advanceTimersByTime(3000) })
    expect(invalidate).toHaveBeenCalledTimes(3)
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    act(() => { vi.advanceTimersByTime(3000) })
    expect(invalidate).toHaveBeenCalledTimes(3)
    Reflect.deleteProperty(document, 'hidden')
    unmount()
    vi.useRealTimers()
  })
})
