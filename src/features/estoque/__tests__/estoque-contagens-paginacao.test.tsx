import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { EstoqueContagensPage } from '../pages/EstoqueContagensPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

const locais = [{ id: 'l1', nome: 'Central', tipo: 'almoxarifado', hospitalId: null, setorId: null, paiId: null, ativo: true }]
const contagem = (n: number) => ({ id: `c${n}`, localId: 'l1', status: 'aberta', abertaEm: '2026-12-01T10:00:00Z', observacao: `Contagem ${n}` })

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('Contagens: paginação no servidor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAuthSession('token', { id: 'u1', name: 'Clara', roles: ['admin_cliente'], tenantId: 't1' })
  })
  afterEach(() => clearAuthSession())

  it('pede a página ao servidor, usa o total do header e troca de página', async () => {
    vi.mocked(apiClient.get).mockImplementation((async (url: string, config?: { params?: Record<string, unknown> }) => {
      if (url === '/estoque/locais') return { data: locais, headers: {} }
      const pagina = Number(config?.params?.pagina ?? 0)
      return { data: [contagem(pagina * 2 + 1), contagem(pagina * 2 + 2)], headers: { 'x-total-count': '60' } }
    }) as never)
    const user = userEvent.setup()
    render(<Providers><MemoryRouter initialEntries={['/estoque/contagens?tamanho=10']}><EstoqueContagensPage /></MemoryRouter></Providers>)
    expect(await screen.findByText('Mostrando 1–10 de 60')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/estoque/contagens', { params: { pagina: 0, tamanho: 10 } })
    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/contagens', { params: { pagina: 1, tamanho: 10 } }))
    expect(await screen.findByText('Mostrando 11–20 de 60')).toBeInTheDocument()
  })

  it('backend antigo (lista inteira, sem header): a tela pagina no navegador', async () => {
    const todas = Array.from({ length: 12 }, (_, i) => contagem(i + 1))
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => url === '/estoque/locais' ? { data: locais, headers: {} } : { data: todas, headers: {} }) as never)
    render(<Providers><MemoryRouter initialEntries={['/estoque/contagens?tamanho=10']}><EstoqueContagensPage /></MemoryRouter></Providers>)
    expect(await screen.findByText('Mostrando 1–10 de 12')).toBeInTheDocument()
    expect(screen.getAllByText('Contagem 1').length).toBeGreaterThan(0)
    expect(screen.queryByText('Contagem 11')).not.toBeInTheDocument()
  })
})
