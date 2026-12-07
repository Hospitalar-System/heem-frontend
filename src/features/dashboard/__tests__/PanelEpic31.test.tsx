import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import type { UserProfileDTO } from '@/features/auth/types'
import { DashboardPage } from '../pages/DashboardPage'
import { contratosVencendo } from '../panel/avisos'
import { AvisosCard, ParkCard, ProductivityCard } from '../panel/ExtraCards'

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
    expect(await screen.findByRole('region', { name: 'Indicadores adicionais' })).toBeInTheDocument()
    for (const name of ['Equipamentos ativos', 'OT em aberto', 'Chamados abertos', 'Disponibilidade']) expect(screen.getByRole('article', { name })).toBeInTheDocument()
    const prod = await screen.findByRole('list', { name: 'Produtividade dos técnicos' })
    expect(within(prod).getByText(/Beto Técnico/)).toBeInTheDocument()
    expect(within(prod).getByText(/42,5 min/)).toBeInTheDocument()
    expect(within(prod).getByText(/sem tempo/)).toBeInTheDocument()
    const park = await screen.findByRole('list', { name: 'Equipamentos por estado' })
    expect(within(park).getByText('Obsoleto')).toBeInTheDocument()
    const avisos = await screen.findByRole('list', { name: 'Avisos' })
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
      expect(screen.queryByRole('region', { name: 'Indicadores adicionais' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Tela cheia/ })).not.toBeInTheDocument()
      view.unmount()
    }
  })

  it('botão Tela cheia só aparece com suporte e alterna para Sair da tela cheia, sem mudar o layout', async () => {
    const requestFullscreen = vi.fn(async () => { Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => document.documentElement }); document.dispatchEvent(new Event('fullscreenchange')) })
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: requestFullscreen })
    const exitFullscreen = vi.fn(async () => { Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => null }); document.dispatchEvent(new Event('fullscreenchange')) })
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exitFullscreen })
    setAuthSession('t', user(['admin_cliente']))
    renderPage()
    const enter = await screen.findByRole('button', { name: 'Tela cheia' })
    await userEvent.setup().click(enter)
    const exit = await screen.findByRole('button', { name: 'Sair da tela cheia' })
    expect(screen.queryByText(/Atualizado às/)).not.toBeInTheDocument()
    await userEvent.setup().click(exit)
    expect(await screen.findByRole('button', { name: 'Tela cheia' })).toBeInTheDocument()
    Reflect.deleteProperty(document, 'fullscreenElement')
  })

  it('concordância no singular nos avisos', async () => {
    get.mockImplementation(async (path: string) => {
      if (path === '/relatorios/indicadores') return { data: { ...indicators, chamadosDePreventiva: { manuais: 0, automaticos: 1 }, assinaturasPendentes: { ots: 1, chamados: 1, campanhas: 1 } } }
      if (path === '/relatorios/dashboard') return { data: summary }
      if (path.startsWith('/notificacoes')) return { data: path.endsWith('contagem') ? { naoLidas: 0 } : [] }
      return { data: {} }
    })
    setAuthSession('t', user(['admin_cliente']))
    renderPage()
    expect(await screen.findByText('1 automático')).toBeInTheDocument()
  })

  it('avisos: com quantidade ímpar o último tile ocupa as duas colunas; com par, nenhum', () => {
    const make = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, label: `Aviso ${i}`, value: String(i), tone: 'neutral' as const }))
    const spans = (n: number) => { const { unmount } = render(<MemoryRouter><AvisosCard avisos={make(n)} /></MemoryRouter>); const r = within(screen.getByRole('list', { name: 'Avisos' })).queryAllByRole('listitem').map((li) => li.className.includes('sm:col-span-2')); unmount(); return r }
    expect(spans(9).filter(Boolean)).toHaveLength(1)
    expect(spans(9).at(-1)).toBe(true)
    expect(spans(8).some(Boolean)).toBe(false)
    expect(spans(10).some(Boolean)).toBe(false)
    expect(spans(1)).toEqual([true])
    expect(spans(0)).toEqual([])
  })

  it('avisos em linha inteira: três colunas e nenhum atalho esticado em xl', () => {
    const avisos = Array.from({ length: 9 }, (_, i) => ({ key: `k${i}`, label: `Aviso ${i}`, value: String(i), tone: 'neutral' as const }))
    render(<MemoryRouter><AvisosCard avisos={avisos} largo /></MemoryRouter>)
    const lista = screen.getByRole('list', { name: 'Avisos' })
    expect(lista.className).toContain('xl:grid-cols-3')
    expect(screen.getByRole('region', { name: 'Avisos' }).className).toContain('xl:col-span-2')
    expect(within(lista).getAllByRole('listitem').at(-1)?.className).toContain('xl:col-span-1')
  })

  it('avisos: a grade fecha sem buraco com qualquer quantidade, em uma, duas e três colunas', () => {
    for (const largo of [false, true]) for (let n = 1; n <= 12; n += 1) {
      const avisos = Array.from({ length: n }, (_, i) => ({ key: `k${i}`, label: `Aviso ${i}`, value: String(i), tone: 'neutral' as const }))
      const { unmount } = render(<MemoryRouter><AvisosCard avisos={avisos} largo={largo} /></MemoryRouter>)
      const classes = within(screen.getByRole('list', { name: 'Avisos' })).getAllByRole('listitem').map((li) => li.className)
      unmount()
      // células ocupadas = atalhos de uma coluna + colunas do último
      const ocupadas = (prefixos: string[]) => classes.reduce((total, c) => {
        const spans = prefixos.map((p) => c.match(new RegExp(`${p}:col-span-([0-9])`))?.[1]).filter(Boolean)
        return total + Number(spans.at(-1) ?? 1)
      }, 0)
      expect([largo, n, ocupadas(['sm']) % 2]).toEqual([largo, n, 0])
      if (largo) expect([largo, n, ocupadas(['sm', 'xl']) % 3]).toEqual([largo, n, 0])
    }
  })

  it('contratos de SLA vencendo contam só contrato com fim em até 30 dias', () => {
    const now = Date.parse('2026-12-02T12:00:00')
    expect(contratosVencendo([
      { hospitalId: '1', hospitalNome: 'A', politica: 'contrato', vigenciaFim: '2026-12-20' },
      { hospitalId: '2', hospitalNome: 'B', politica: 'contrato', vigenciaFim: '2027-03-01' },
      { hospitalId: '3', hospitalNome: 'C', politica: 'cliente', vigenciaFim: '2026-12-10' },
      { hospitalId: '4', hospitalNome: 'D', politica: 'contrato', vigenciaFim: null },
    ], now)).toBe(1)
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


})
