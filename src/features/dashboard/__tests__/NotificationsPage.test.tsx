import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { NotificationsPage } from '../pages/NotificationsPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) => (
    <main><header><h1>{title}</h1><p>{subtitle}</p></header>{children}</main>
  ),
}))

const notifications = [
  { id: 'n-1', tipo: 'chamado_atribuido', titulo: 'Chamado CH-0002 atribuído a você', texto: 'Alarme de pressão · Centro Cirúrgico', alvoTipo: 'chamado', alvoId: 'ticket-2', link: null, criadaEm: '2026-11-28T18:00:00.000Z', lidaEm: null },
  { id: 'n-2', tipo: 'documento_vencendo', titulo: 'Documento vence em 15 dias', texto: 'Certificado de calibração', alvoTipo: 'equipamento', alvoId: 'equipment-1', link: null, criadaEm: '2026-11-28T16:00:00.000Z', lidaEm: '2026-11-28T17:00:00.000Z' },
  { id: 'n-3', tipo: 'chamado_atribuido', titulo: 'Chamado CH-0003 atribuído a você', texto: 'Falha no equipamento', alvoTipo: null, alvoId: null, link: null, criadaEm: '2026-11-28T14:00:00.000Z', lidaEm: null },
]

function Location() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname}{location.search}</output>
}

function Providers({ children, initialEntry = '/notifications' }: PropsWithChildren<{ initialEntry?: string }>) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchInterval: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={[initialEntry]}><Location /><Routes>
    <Route path="/notifications" element={children} />
    <Route path="/tickets/:id" element={<h1>Detalhe do chamado</h1>} />
  </Routes></MemoryRouter></QueryClientProvider>
}

function renderPage(initialEntry?: string) {
  return render(<NotificationsPage />, { wrapper: (props) => <Providers {...props} initialEntry={initialEntry} /> })
}

describe('Central de notificações', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
      if (url === '/notificacoes/contagem') return { data: { naoLidas: 2 } } as never
      const page = Number((config?.params as Record<string, unknown> | undefined)?.pagina ?? 0)
      return { data: page === 0 ? notifications : [] } as never
    })
    vi.mocked(apiClient.post).mockResolvedValue({ data: { marcadas: 2 } } as never)
  })

  it('exibe notificações recentes com estado, tipo, texto e data', async () => {
    renderPage()
    const list = await screen.findByRole('list', { name: 'Lista de notificações' })
    expect(within(list).getByText('Chamado CH-0002 atribuído a você')).toBeInTheDocument()
    expect(within(list).getByText('Alarme de pressão · Centro Cirúrgico')).toBeInTheDocument()
    expect(within(list).getByText('Documento vence em 15 dias')).toBeInTheDocument()
    expect(within(list).getAllByText('Chamado atribuído')).toHaveLength(2)
    expect(within(list).getAllByRole('button', { name: 'Marcar como lida' })).toHaveLength(2)
    expect(apiClient.get).toHaveBeenCalledWith('/notificacoes', { params: { pagina: 0, tamanho: 20 } })
  })

  it('sincroniza filtros de leitura e tipo com a query string', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('list', { name: 'Lista de notificações' })

    await user.click(screen.getByRole('button', { name: 'Não lidas (2)' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/notifications?filter=unread')
    expect(within(screen.getByRole('list', { name: 'Lista de notificações' })).getAllByRole('listitem')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Chamado atribuído' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/notifications?filter=unread&type=chamado_atribuido')
    expect(within(screen.getByRole('list', { name: 'Lista de notificações' })).getAllByRole('listitem')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Lidas' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/notifications?filter=read&type=chamado_atribuido')
    expect(screen.getByText('Nenhuma notificação encontrada com estes filtros.')).toBeInTheDocument()
  })

  it('marca uma notificação como lida e abre o destino web compatível', async () => {
    const user = userEvent.setup()
    renderPage()
    const list = await screen.findByRole('list', { name: 'Lista de notificações' })
    const firstRow = within(list).getAllByRole('listitem')[0]
    await user.click(within(firstRow).getByRole('button', { name: 'Marcar como lida' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notificacoes/n-1/lida'))

    await user.click(within(list).getByRole('link', { name: /Chamado CH-0002 atribuído a você/ }))
    expect(await screen.findByRole('heading', { name: 'Detalhe do chamado' })).toBeInTheDocument()
  })

  it('marca todas como lidas usando o endpoint disponível', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('list', { name: 'Lista de notificações' })
    await user.click(screen.getByRole('button', { name: 'Marcar todas como lidas' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notificacoes/lidas'))
  })

  it('carrega a página seguinte sob demanda', async () => {
    const firstPage = Array.from({ length: 20 }, (_, index) => ({
      ...notifications[0], id: `n-${index}`, titulo: `Notificação ${index}`,
    }))
    vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
      if (url === '/notificacoes/contagem') return { data: { naoLidas: 20 } } as never
      return { data: Number((config?.params as Record<string, unknown> | undefined)?.pagina) === 0 ? firstPage : [{ ...notifications[1], id: 'older', titulo: 'Notificação anterior' }] } as never
    })
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Notificação 0')
    await user.click(screen.getByRole('button', { name: 'Carregar notificações anteriores' }))
    expect(await screen.findByText('Notificação anterior')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/notificacoes', { params: { pagina: 1, tamanho: 20 } })
  })

  it('oferece estado vazio, vazio filtrado e retry em erro', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/notificacoes/contagem') return { data: { naoLidas: 0 } } as never
      return { data: [] } as never
    })
    const view = renderPage()
    expect(await screen.findByText('Nenhuma notificação')).toBeInTheDocument()
    view.unmount()

    vi.mocked(apiClient.get).mockRejectedValue(new Error('Falha de rede'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as notificações.')
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] } as never)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Nenhuma notificação')).toBeInTheDocument()
  })
})
