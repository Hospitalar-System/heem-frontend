import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { EstoqueRetiradasPage } from '../pages/EstoqueRetiradasPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

const retirada = (n: number) => ({
  id: `r${n}`, itemId: 'i1', unidadeId: null, quantidade: 1, localOrigemId: null, autorId: null, ocorridoEm: '2026-12-01T10:00:00Z',
  finalidade: 'uso_geral', ordemTrabalhoId: null, chamadoId: null, finalidadeTexto: `Uso ${n}`, pendente: 0, voltaAoEstoque: false,
})

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('Retiradas: paginação no servidor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAuthSession('token', { id: 'u1', name: 'Clara', roles: ['admin_cliente'], tenantId: 't1' })
  })
  afterEach(() => clearAuthSession())

  it('pede a página ao servidor com os filtros, usa o total do header, troca de página e volta à primeira ao mudar o filtro', async () => {
    vi.mocked(apiClient.get).mockImplementation((async (url: string, config?: { params?: Record<string, unknown> }) => {
      if (url !== '/estoque/retiradas') return { data: [], headers: {} }
      const pagina = Number(config?.params?.pagina ?? 0)
      return { data: [retirada(pagina * 2 + 1), retirada(pagina * 2 + 2)], headers: { 'x-total-count': '40' } }
    }) as never)
    const user = userEvent.setup()
    render(<Providers><MemoryRouter initialEntries={['/estoque/retiradas?tamanho=10']}><EstoqueRetiradasPage /></MemoryRouter></Providers>)
    expect(await screen.findByText('Mostrando 1–10 de 40')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/estoque/retiradas', { params: { pendentes: true, pagina: 0, tamanho: 10 } })
    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/retiradas', { params: { pendentes: true, pagina: 1, tamanho: 10 } }))
    expect(await screen.findByText('Mostrando 11–20 de 40')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Só pendentes de devolução' }))
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/retiradas', { params: { pagina: 0, tamanho: 10 } }))
    expect(await screen.findByText('Mostrando 1–10 de 40')).toBeInTheDocument()
  })

  it('backend antigo (lista inteira, sem header): a tela pagina no navegador', async () => {
    const todas = Array.from({ length: 12 }, (_, i) => retirada(i + 1))
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => ({ data: url === '/estoque/retiradas' ? todas : [], headers: {} })) as never)
    render(<Providers><MemoryRouter initialEntries={['/estoque/retiradas?tamanho=10']}><EstoqueRetiradasPage /></MemoryRouter></Providers>)
    expect(await screen.findByText('Mostrando 1–10 de 12')).toBeInTheDocument()
  })
})
