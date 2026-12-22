import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { usePageClamp, usePaginationParams } from '../usePaginationParams'
import { useListaServidor } from '../useListaServidor'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn() } }))

function Tela() {
  const pagination = usePaginationParams()
  const lista = useListaServidor<{ id: string }>({ queryKey: ['x'], path: '/x', page: pagination.page, size: pagination.size, textoDe: () => '' })
  usePageClamp(pagination, lista.total, lista.pronto)
  return <p data-testid="url">{useLocation().search}</p>
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const abrir = (url: string) => render(<Providers><MemoryRouter initialEntries={[url]}><Tela /></MemoryRouter></Providers>)
const responder = (total: string) => vi.mocked(apiClient.get).mockImplementation((() => new Promise((resolve) => setTimeout(() => resolve({ data: [{ id: 'a' }], headers: { 'x-total-count': total } }), 80))) as never)

describe('useListaServidor + usePageClamp', () => {
  it('link direto numa página válida não volta para a 1 enquanto a lista carrega', async () => {
    responder('100')
    abrir('/x?pagina=3&tamanho=10')
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(screen.getByTestId('url')).toHaveTextContent('pagina=3')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/x', { params: { pagina: 2, tamanho: 10 } }))
    await new Promise((resolve) => setTimeout(resolve, 120))
    expect(screen.getByTestId('url')).toHaveTextContent('pagina=3')
  })

  it('página além do total, depois de carregar, volta para a última página válida', async () => {
    responder('15')
    abrir('/x?pagina=9&tamanho=10')
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('pagina=2'))
  })
})
