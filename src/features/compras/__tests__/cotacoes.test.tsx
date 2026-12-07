import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren, type ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { handleCotacoes } from '@/lib/demo-cotacoes'
import { handleEstoque } from '@/lib/demo-estoque'
import { handleFornecedores } from '@/lib/demo-fornecedores'
import { handleRequisicoes } from '@/lib/demo-requisicoes'
import { RequisicaoDetailPage } from '../pages/RequisicaoDetailPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, tabs, children }: PropsWithChildren<{ title: string; action?: ReactNode; tabs?: ReactNode }>) => <main><h1>{title}</h1>{action}{tabs}{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const hospitais = [{ id: 'hospital-demo-1', nome: 'Hospital São Lucas', cnpj: '00000000000191' }]
const usuarios = [{ id: 'user-demo-2', nome: 'Rafael Costa', role: 'tecnico' }, { id: 'user-demo-admin', nome: 'Clara', role: 'admin_cliente' }]

// A rede do teste é o próprio modo demonstração (mesmas regras: papéis, travas e justificativa).
function responder(method: string) {
  return async (url: string, bodyOrConfig?: unknown, config?: { params?: Record<string, unknown> }) => {
    const params = method === 'get' ? (bodyOrConfig as { params?: Record<string, unknown> } | undefined)?.params : config?.params
    const body = method === 'get' ? {} : (bodyOrConfig as Record<string, unknown>) ?? {}
    if (url === '/hospitais') return { data: hospitais, headers: {} }
    if (url === '/users') return { data: usuarios, headers: {} }
    const data = handleCotacoes(method, url, body) ?? handleRequisicoes(method, url, body, params) ?? handleFornecedores(method, url, body, params) ?? handleEstoque(method, url, body, params)
    return { data, headers: { 'x-total-count': String(Array.isArray(data) ? data.length : 0) } }
  }
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const renderAt = (path: string) => render(<Providers><MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Routes>
  <Route path="/estoque/requisicoes/:id" element={<RequisicaoDetailPage />} />
</Routes></MemoryRouter></Providers>)

const comoAdmin = () => setAuthSession('token', { id: 'user-demo-admin', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })

describe('Cotações da requisição de compra (Story 37.3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(responder('get') as never)
    vi.mocked(apiClient.post).mockImplementation(responder('post') as never)
    vi.mocked(apiClient.put).mockImplementation(responder('put') as never)
  })
  afterEach(() => { clearAuthSession(); vi.unstubAllGlobals() })

  it('no celular o comparativo vira um bloco por fornecedor e os itens também, sem tabela', async () => {
    comoAdmin()
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 639px)', media: query, addEventListener: () => {}, removeEventListener: () => {} }))
    renderAt('/estoque/requisicoes/req-demo-4')
    const lista = await screen.findByRole('list', { name: 'Comparativo das cotações por fornecedor' })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(within(lista).getByText('MedPeças')).toBeInTheDocument()
    expect(within(lista).getByText(/Biotec/)).toBeInTheDocument()
    expect(within(lista).getByText('menor total')).toBeInTheDocument()
    expect(within(lista).getByText('menor prazo')).toBeInTheDocument()
    expect(within(lista).getAllByRole('button', { name: /Editar cotação de/ })).toHaveLength(2)
    expect(screen.getByRole('list', { name: 'Itens da requisição' })).toHaveTextContent(/Pedido30/)
    expect(screen.getByRole('list', { name: 'Itens da requisição' })).toHaveTextContent(/Valor estimado/)
  })

  it('técnico não vê nem consulta cotações', async () => {
    setAuthSession('token', { id: 'user-demo-tecnico', name: 'Rafael Costa', roles: ['tecnico'], tenantId: 'tenant-1' })
    renderAt('/estoque/requisicoes/req-demo-1')
    await screen.findByRole('heading', { name: 'Requisição REQ-0001' })
    expect(screen.queryByRole('heading', { name: 'Cotações' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Iniciar cotação/ })).not.toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalledWith('/compras/requisicoes/req-demo-1/cotacoes')
  })

  it('comparativo: marca menor preço, menor prazo e proposta vencida com texto', async () => {
    comoAdmin()
    renderAt('/estoque/requisicoes/req-demo-4')
    const tabela = await screen.findByRole('table', { name: 'Comparativo das cotações por fornecedor' })
    expect(within(tabela).getByRole('columnheader', { name: /MedPeças/ })).toBeInTheDocument()
    expect(within(tabela).getByRole('columnheader', { name: /Biotec/ })).toBeInTheDocument()
    expect(within(tabela).getByRole('row', { name: /Total/ })).toHaveTextContent(/menor total/)
    expect(within(tabela).getByRole('row', { name: /Total/ })).toHaveTextContent(/R\$\s*1\.260,00/)
    expect(within(tabela).getByRole('row', { name: /Prazo de entrega/ })).toHaveTextContent(/3 dias\s*menor prazo/)
    expect(within(tabela).getByRole('row', { name: /Validade/ })).toHaveTextContent(/vencida/)
    expect(within(tabela).getByRole('link', { name: /proposta-medpecas\.pdf/ })).toBeInTheDocument()
    expect(screen.queryByText(/está em cotação: a aprovação escolhe/)).not.toBeInTheDocument()
  })

  it('aprovar uma cotação que não é a mais barata exige a justificativa', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes/req-demo-4')
    await screen.findByRole('table', { name: 'Comparativo das cotações por fornecedor' })
    await user.click(screen.getByRole('button', { name: 'Aprovar com cotação vencedora' }))
    const dialog = await screen.findByRole('dialog', { name: 'Aprovar com cotação vencedora' })
    await user.click(await within(dialog).findByRole('radio', { name: /Biotec/ }))
    expect(within(dialog).getByLabelText(/Por que não a cotação mais barata/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Aprovar requisição' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Justifique a escolha de uma cotação que não é a mais barata.')
    expect(apiClient.post).not.toHaveBeenCalledWith('/compras/requisicoes/req-demo-4/aprovar', expect.anything())
    await user.type(within(dialog).getByLabelText(/Por que não a cotação mais barata/), 'Entrega em 3 dias evita ruptura')
    await user.click(within(dialog).getByRole('button', { name: 'Aprovar requisição' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-4/aprovar', { cotacaoId: 'cot-demo-2', justificativa: 'Entrega em 3 dias evita ruptura' }))
    expect(await screen.findByText('Entrega em 3 dias evita ruptura')).toBeInTheDocument()
    expect(screen.getByText('Vencedora')).toBeInTheDocument()
    // depois da aprovação os valores ficam travados: sem editar nem registrar, só anexar
    expect(screen.queryByRole('button', { name: /Registrar cotação/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Editar cotação de/ })).not.toBeInTheDocument()
    expect(screen.getAllByText('Anexar PDF').length).toBeGreaterThan(0)
  })

  it('iniciar cotação, registrar a cotação de um fornecedor e aprovar com a única (sem justificativa)', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes/req-demo-1')
    await user.click(await screen.findByRole('button', { name: /Iniciar cotação/ }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-1/iniciar-cotacao'))
    expect(await screen.findByText(/Nenhuma cotação ainda/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Registrar cotação/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Registrar cotação' })
    await user.type(within(dialog).getByRole('combobox'), 'Distrib')
    await user.click(await within(dialog).findByRole('option', { name: /Distribuidora Saúde/ }))
    // faltando valor: o formulário avisa e nada é enviado
    await user.click(within(dialog).getByRole('button', { name: 'Salvar cotação' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/Informe o valor unitário de/)
    expect(apiClient.post).not.toHaveBeenCalledWith('/compras/requisicoes/req-demo-1/cotacoes', expect.anything())
    const campos = within(dialog).getAllByPlaceholderText('0,00')
    await user.type(campos[0], '30,50')
    await user.type(campos[1], '900')
    await user.type(within(dialog).getByLabelText('Prazo de entrega (dias)'), '5')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar cotação' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-1/cotacoes', expect.objectContaining({ fornecedorId: 'fornecedor-demo-3', prazoEntregaDias: 5, valores: [expect.objectContaining({ valorUnitario: 30.5 }), expect.objectContaining({ valorUnitario: 900 })] })))
    const tabela = await screen.findByRole('table', { name: 'Comparativo das cotações por fornecedor' })
    expect(within(tabela).getByRole('columnheader', { name: /Distribuidora Saúde/ })).toBeInTheDocument()
    expect(screen.getByText(/Com uma só cotação não há comparação/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Aprovar com cotação vencedora' }))
    const aprovar = await screen.findByRole('dialog', { name: 'Aprovar com cotação vencedora' })
    await user.click(await within(aprovar).findByRole('radio', { name: /Distribuidora/ }))
    expect(within(aprovar).queryByLabelText(/Por que não a cotação mais barata/)).not.toBeInTheDocument()
    await user.click(within(aprovar).getByRole('button', { name: 'Aprovar requisição' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-1/aprovar', { cotacaoId: expect.any(String), justificativa: null }))
  })
})
