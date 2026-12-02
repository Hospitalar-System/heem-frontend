import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { PreventiveAgendaPage } from '../pages/PreventiveAgendaPage'
import { diasDoMes, isoDia } from '../api/agenda'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

const hoje = new Date()
const dia = (offset: number) => isoDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + offset))
const base = { equipamentoId: 'e1', equipamentoCodigo: 'EQ-1001', equipamentoNome: 'Monitor', setorId: 's1', hospitalId: 'h1', tecnicoId: 't1' }

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
}

describe('Agenda das preventivas (Epic 27)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'a', name: 'Ana', roles: ['admin_cliente'], tenantId: 't' })
    vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
      if (url === '/agenda-preventivas') {
        const { desde, ate } = (config as { params: { desde: string; ate: string } }).params
        const itens = [
          { ...base, tipo: 'ot', data: dia(0), situacao: 'em_dia', origem: 'plano', otId: 'ot-1', codigo: 'OT-1', status: 'agendada' },
          { ...base, tipo: 'ot', data: dia(0), situacao: 'atrasada', origem: 'avulsa', otId: 'ot-2', codigo: 'OT-2', status: 'agendada' },
          { ...base, tipo: 'previsao', data: dia(0), situacao: 'prevista', origem: 'plano', planoId: 'p1' },
          { ...base, tipo: 'ot', data: dia(0), situacao: 'concluida', origem: 'campanha', otId: 'ot-3', codigo: 'OT-3', status: 'concluida' },
          { ...base, tipo: 'ot', data: dia(0), situacao: 'situacao_nova', origem: 'avulsa', otId: 'ot-4', codigo: 'OT-4', status: 'agendada' },
        ].filter((i) => i.data >= desde && i.data <= ate)
        return { data: { desde, ate, itens, truncado: false } } as never
      }
      if (url === '/relatorios/indicadores') return { data: { agendaPreventiva: { concluidas: 8, feitasNaDataPrevista: 6, percentualNaDataPrevista: 75, cargaPorSemana: [{ inicio: dia(0), agendadas: 4, previstas: 2 }] } } } as never
      return { data: [] } as never
    })
  })

  it('o mês mostra as OTs com link, a previsão sem link e a situação desconhecida crua', async () => {
    render(<PreventiveAgendaPage />, { wrapper: Providers })
    const celula = await screen.findByLabelText(new RegExp(`, 5 itens$`))
    expect(within(celula).getByRole('link', { name: /OT-1/ })).toHaveAttribute('href', '/work-orders/ot-1')
    const chips = within(celula).getAllByRole('listitem')
    expect(chips.length).toBe(3) // os demais ficam em "+2 mais"
    expect(within(celula).getByRole('button', { name: '+2 mais' })).toBeInTheDocument()
  })

  it('a situação tem sinal além da cor: glifo na frente do código e na legenda', async () => {
    render(<PreventiveAgendaPage />, { wrapper: Providers })
    const celula = await screen.findByLabelText(/, 5 itens$/)
    expect(within(celula).getByText('○')).toBeInTheDocument() // agendada (OT-1)
    expect(within(celula).getByText('▲')).toBeInTheDocument() // atrasada (OT-2)
    const legenda = screen.getByRole('list', { name: 'Legenda' })
    for (const glifo of ['○', '▲', '✓', '✕']) expect(within(legenda).getByText(glifo)).toBeInTheDocument()
    expect(within(legenda).getByText('Previsão do plano')).toBeInTheDocument()
  })

  it('os rótulos de período usam maiúscula só na 1ª letra (sem Title Case)', async () => {
    render(<PreventiveAgendaPage />, { wrapper: Providers })
    const titulo = await screen.findByRole('heading', { level: 2, name: /\d{4}$/ })
    expect(titulo.className).toContain('first-letter:uppercase')
    expect(titulo.className).not.toContain('capitalize')
    expect(titulo.textContent).toMatch(/ de \d{4}$/)
  })

  it('"+N mais" abre o dia com todos os itens; previsão marcada como previsão (sem link)', async () => {
    const user = userEvent.setup()
    render(<PreventiveAgendaPage />, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: '+2 mais' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Previsão do plano')).toBeInTheDocument()
    expect(within(dialog).getByText('situacao nova')).toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: /EQ-1001$/ })).toBeNull()
    expect(within(dialog).getAllByRole('link').length).toBe(4) // as 4 OTs; a previsão não é link
  })

  it('visão de semana mostra todos os itens do dia, sem "+N"', async () => {
    const user = userEvent.setup()
    render(<PreventiveAgendaPage />, { wrapper: Providers })
    await screen.findByRole('button', { name: '+2 mais' })
    await user.click(screen.getByRole('button', { name: 'Semana' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: '+2 mais' })).toBeNull())
    expect(screen.getByRole('button', { name: 'Semana anterior' })).toBeInTheDocument()
    const celula = await screen.findByLabelText(/, 5 itens$/)
    expect(within(celula).getAllByRole('listitem').length).toBe(5)
  })

  it('mostra os indicadores isolados (aderência e carga por semana)', async () => {
    render(<PreventiveAgendaPage />, { wrapper: Providers })
    expect(await screen.findByRole('group', { name: 'Aderência à data prevista' })).toHaveTextContent('75%')
    expect(screen.getByRole('list', { name: 'Carga por semana' })).toHaveTextContent('4 agendadas + 2 previstas')
  })

  it('a grade do mês tem 35 ou 42 dias começando na segunda', () => {
    const dias = diasDoMes(2026, 11) // dezembro de 2026
    expect([35, 42]).toContain(dias.length)
    expect(dias[0].getDay()).toBe(1)
    expect(dias[dias.length - 1].getDay()).toBe(0)
  })
})
