import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { contagemExibida, haQuantoTempo, rotaDaNotificacao } from '../api/notifications'
import { NotificationsPopover } from '../components/NotificationsPopover'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))

const agora = Date.now()
const notificacoes = [
  { id: 'n1', tipo: 'chamado_atribuido', titulo: 'Chamado CH-0002 atribuído a você', texto: 'Alarme de pressão', alvoTipo: 'chamado', alvoId: 't2', link: '/chamados/t2', criadaEm: new Date(agora - 12 * 60_000).toISOString(), lidaEm: null },
  { id: 'n2', tipo: 'documento_vencendo', titulo: 'Documento vence em 15 dias', texto: 'Certificado', alvoTipo: 'equipamento', alvoId: 'e1', link: '/equipamentos/e1', criadaEm: new Date(agora - 26 * 3600_000).toISOString(), lidaEm: new Date(agora).toISOString() },
]

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={['/dashboard']}><Routes>
    <Route path="/dashboard" element={children} />
    <Route path="/tickets/:id" element={<h1>Detalhe do chamado</h1>} />
  </Routes></MemoryRouter></QueryClientProvider>
}

describe('Story 33.2: sininho no web', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url) => (url === '/notificacoes/contagem' ? { data: { naoLidas: 1 } } : { data: notificacoes }) as never)
    vi.mocked(apiClient.post).mockResolvedValue({ data: { marcadas: 1 } } as never)
  })

  it('mostra a contagem de não lidas, lista com título, texto e há quanto tempo, e clicar abre o item e marca como lida', async () => {
    const user = userEvent.setup()
    render(<NotificationsPopover />, { wrapper: Providers })
    const sino = await screen.findByRole('button', { name: 'Notificações, 1 não lida' })
    await user.click(sino)
    const lista = await screen.findByRole('list', { name: 'Notificações' })
    expect(within(lista).getByText('Chamado CH-0002 atribuído a você')).toBeInTheDocument()
    expect(within(lista).getByText('há 12 min')).toBeInTheDocument()
    expect(within(lista).getByText('há 1 dia')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/notificacoes', { params: { pagina: 0, tamanho: 20 } })
    await user.click(within(lista).getByRole('button', { name: /Chamado CH-0002/ }))
    expect(apiClient.post).toHaveBeenCalledWith('/notificacoes/n1/lida')
    expect(await screen.findByRole('heading', { name: 'Detalhe do chamado' })).toBeInTheDocument()
  })

  it('"Marcar todas como lidas" chama o POST /lidas; vazio mantém o estado vazio', async () => {
    const user = userEvent.setup()
    render(<NotificationsPopover />, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: /Notificações/ }))
    await user.click(await screen.findByRole('button', { name: 'Marcar todas como lidas' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notificacoes/lidas'))
  })

  it('sem notificações: estado vazio e sem selo de contagem', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url) => (url === '/notificacoes/contagem' ? { data: { naoLidas: 0 } } : { data: [] }) as never)
    const user = userEvent.setup()
    render(<NotificationsPopover />, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: 'Notificações' }))
    expect(await screen.findByText('Nenhuma notificação')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marcar todas como lidas' })).not.toBeInTheDocument()
  })

  it('rotas do web pelo alvo (com fallback seguro), "99+" e o tempo relativo', () => {
    expect(rotaDaNotificacao({ alvoTipo: 'chamado', alvoId: 'a b' })).toBe('/tickets/a%20b')
    expect(rotaDaNotificacao({ alvoTipo: 'ordem_trabalho', alvoId: 'o1' })).toBe('/work-orders/o1')
    expect(rotaDaNotificacao({ alvoTipo: 'equipamento', alvoId: 'e1' })).toBe('/assets/e1')
    expect(rotaDaNotificacao({ alvoTipo: 'campanha', alvoId: 'c1' })).toBe('/work-orders/campanhas/c1')
    expect(rotaDaNotificacao({ alvoTipo: 'estoque', alvoId: null })).toBe('/estoque/alertas')
    expect(rotaDaNotificacao({ alvoTipo: 'desconhecido', alvoId: 'x' })).toBeNull()
    expect(contagemExibida(120)).toBe('99+')
    expect(haQuantoTempo(new Date(agora - 30_000).toISOString(), agora)).toBe('agora')
    expect(haQuantoTempo(new Date(agora - 3 * 3600_000).toISOString(), agora)).toBe('há 3 h')
  })
})
