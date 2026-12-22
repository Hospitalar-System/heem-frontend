import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { HospitalsPage } from '../pages/HospitalsPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

const hospital = (n: number, nome = `Hospital ${n}`) => ({ id: `h${n}`, nome, cnpj: String(10000000000000 + n), contratoNumero: null })

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const abrir = () => render(<Providers><MemoryRouter initialEntries={['/hospitals?tamanho=10']}><HospitalsPage /></MemoryRouter></Providers>)

describe('Hospitais: busca e paginação no servidor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAuthSession('token', { id: 'u1', name: 'Clara', roles: ['admin_cliente'], tenantId: 't1' })
  })
  afterEach(() => clearAuthSession())

  it('pede a página ao servidor, manda q depois de digitar e volta à primeira página', async () => {
    vi.mocked(apiClient.get).mockImplementation((async (url: string, config?: { params?: Record<string, unknown> }) => {
      if (url !== '/hospitais') return { data: [], headers: {} }
      if (config?.params?.q === 'norte') return { data: [hospital(9, 'Clínica Vital Norte')], headers: { 'x-total-count': '1' } }
      const pagina = Number(config?.params?.pagina ?? 0)
      return { data: [hospital(pagina * 2 + 1), hospital(pagina * 2 + 2)], headers: { 'x-total-count': '30' } }
    }) as never)
    const user = userEvent.setup()
    abrir()
    expect(await screen.findByText('Mostrando 1–10 de 30')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/hospitais', { params: { pagina: 0, tamanho: 10 } })
    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(await screen.findByText('Mostrando 11–20 de 30')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Buscar hospital' }), 'norte')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/hospitais', { params: { q: 'norte', pagina: 0, tamanho: 10 } }))
    expect(await screen.findByText('Mostrando 1–1 de 1')).toBeInTheDocument()
    expect(screen.getByText('Clínica Vital Norte')).toBeInTheDocument()
  })

  it('backend antigo (lista inteira, sem header): filtra sem acento e pagina no navegador', async () => {
    const todos = [hospital(1, 'Hospital São Lucas'), hospital(2, 'Clínica Vital Norte'), ...Array.from({ length: 10 }, (_, i) => hospital(i + 3))]
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => ({ data: url === '/hospitais' ? todos : [], headers: {} })) as never)
    const user = userEvent.setup()
    abrir()
    expect(await screen.findByText('Mostrando 1–10 de 12')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Buscar hospital' }), 'SAO lucas')
    expect(await screen.findByText('Mostrando 1–1 de 1')).toBeInTheDocument()
    expect(screen.getAllByText('Hospital São Lucas').length).toBeGreaterThan(0)
  })

  it('busca sem resultado mostra o vazio da busca, não o de "nenhum cadastrado"', async () => {
    vi.mocked(apiClient.get).mockImplementation((async (url: string, config?: { params?: Record<string, unknown> }) => {
      if (url !== '/hospitais') return { data: [], headers: {} }
      return config?.params?.q ? { data: [], headers: { 'x-total-count': '0' } } : { data: [hospital(1)], headers: { 'x-total-count': '1' } }
    }) as never)
    const user = userEvent.setup()
    abrir()
    await screen.findAllByText('Hospital 1')
    await user.type(screen.getByRole('searchbox', { name: 'Buscar hospital' }), 'zzz')
    expect(await screen.findByText('Nenhum hospital encontrado')).toBeInTheDocument()
    expect(screen.queryByText('Nenhum hospital cadastrado')).not.toBeInTheDocument()
  })

  it('CNPJ digitado com máscara vai ao servidor só com os dígitos, e o campo mantém o que foi digitado', async () => {
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => ({ data: url === '/hospitais' ? [hospital(1)] : [], headers: { 'x-total-count': '1' } })) as never)
    const user = userEvent.setup()
    abrir()
    await screen.findAllByText('Hospital 1')
    const campo = screen.getByRole('searchbox', { name: 'Buscar hospital' })
    await user.type(campo, '00.000.000/0001-91')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/hospitais', { params: { q: '00000000000191', pagina: 0, tamanho: 10 } }))
    expect(campo).toHaveValue('00.000.000/0001-91')
  })

  it('backend antigo: CNPJ com máscara também acha o hospital pelo CNPJ guardado só com dígitos', async () => {
    const todos = [{ id: 'h1', nome: 'Hospital Um', cnpj: '00000000000191', contratoNumero: null }, { id: 'h2', nome: 'Hospital Dois', cnpj: '11222333000155', contratoNumero: null }]
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => ({ data: url === '/hospitais' ? todos : [], headers: {} })) as never)
    const user = userEvent.setup()
    abrir()
    expect(await screen.findByText('Mostrando 1–2 de 2')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Buscar hospital' }), '11.222.333/0001-55')
    expect(await screen.findByText('Mostrando 1–1 de 1')).toBeInTheDocument()
  })
})
