import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { useListaServidor } from '../useListaServidor'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn() } }))

interface Item { id: string; nome: string }
const itens: Item[] = [{ id: '1', nome: 'Luva nitrílica' }, { id: '2', nome: 'Luva cirúrgica' }, { id: '3', nome: 'Máscara N95' }]
const textoDe = (i: Item) => i.nome

function wrapper({ children }: PropsWithChildren) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function usar(busca: string, page = 1, size = 2) {
  return renderHook(() => useListaServidor<Item>({ queryKey: ['t'], path: '/x', params: { ativo: true, vazio: undefined }, busca, page, size, textoDe }), { wrapper })
}

describe('useListaServidor', () => {
  beforeEach(() => vi.clearAllMocks())

  it('backend novo: manda q, pagina (0-based) e tamanho, e usa o total do header', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [itens[0]], headers: { 'x-total-count': '7' } } as never)
    const { result } = usar('', 3, 2)
    await waitFor(() => expect(result.current.itens).toHaveLength(1))
    expect(result.current.total).toBe(7)
    expect(apiClient.get).toHaveBeenCalledWith('/x', { params: { ativo: true, pagina: 2, tamanho: 2 } })
  })

  it('manda q sem acento intacto depois do debounce, sem filtrar de novo no navegador', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [itens[0]], headers: { 'x-total-count': '1' } } as never)
    const { result } = usar('NITRILICA')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/x', { params: { ativo: true, q: 'NITRILICA', pagina: 0, tamanho: 2 } }))
    await waitFor(() => expect(result.current.itens).toEqual([itens[0]]))
  })

  it('backend antigo (sem X-Total-Count): filtra sem acento e pagina no navegador', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: itens, headers: {} } as never)
    const { result: todos } = usar('')
    await waitFor(() => expect(todos.current.total).toBe(3))
    expect(todos.current.itens.map((i) => i.id)).toEqual(['1', '2'])
    const { result: segunda } = usar('', 2)
    await waitFor(() => expect(segunda.current.itens.map((i) => i.id)).toEqual(['3']))
    const { result: busca } = usar('CIRURGICA')
    await waitFor(() => expect(busca.current.total).toBe(1))
    expect(busca.current.itens.map((i) => i.id)).toEqual(['2'])
  })

  it('backend antigo sem headers no objeto: também cai no modo local', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: itens } as never)
    const { result } = usar('')
    await waitFor(() => expect(result.current.total).toBe(3))
  })
})
