import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren, type ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { rotaDaNotificacao } from '@/features/dashboard/api/notifications'
import { apresentacaoNotificacao } from '@/features/dashboard/components/notification-presentation'
import { EstoqueItensPage } from '@/features/estoque/pages/EstoqueItensPage'
import { EstoqueNav } from '@/features/estoque/components/EstoqueNav'
import { apiClient } from '@/lib/axios'
import { handleEstoque } from '@/lib/demo-estoque'
import { handleRequisicoes } from '@/lib/demo-requisicoes'
import { chooseOption } from '@/test/select-helpers'
import { chooseRowAction } from '@/test/row-action-helpers'
import { RequisicaoDetailPage } from '../pages/RequisicaoDetailPage'
import { RequisicoesPage } from '../pages/RequisicoesPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, tabs, children }: PropsWithChildren<{ title: string; action?: ReactNode; tabs?: ReactNode }>) => <main><h1>{title}</h1>{action}{tabs}{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const hospitais = [{ id: 'hospital-demo-1', nome: 'Hospital São Lucas', cnpj: '00000000000191' }, { id: 'hospital-demo-2', nome: 'Clínica Vital Norte', cnpj: '00000000000272' }]
const usuarios = [{ id: 'user-demo-2', nome: 'Rafael Costa', role: 'tecnico' }, { id: 'user-demo-admin', nome: 'Clara', role: 'admin_cliente' }]

// A rede do teste é o próprio modo demonstração (mesmas regras: sugestão, papéis, valores só do admin).
function responder(method: string) {
  return async (url: string, bodyOrConfig?: unknown, config?: { params?: Record<string, unknown> }) => {
    const params = method === 'get' ? (bodyOrConfig as { params?: Record<string, unknown> } | undefined)?.params : config?.params
    const body = method === 'get' ? {} : (bodyOrConfig as Record<string, unknown>) ?? {}
    if (url === '/hospitais') return { data: hospitais, headers: {} }
    if (url === '/users') return { data: usuarios, headers: {} }
    const data = handleRequisicoes(method, url, body, params) ?? handleEstoque(method, url, body, params)
    return { data, headers: { 'x-total-count': String(Array.isArray(data) ? data.length : 0) } }
  }
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function renderAt(path: string) {
  return render(<Providers><MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Routes>
    <Route path="/estoque" element={<EstoqueItensPage />} />
    <Route path="/estoque/requisicoes" element={<RequisicoesPage />} />
    <Route path="/estoque/requisicoes/:id" element={<RequisicaoDetailPage />} />
  </Routes></MemoryRouter></Providers>)
}

const comoAdmin = () => setAuthSession('token', { id: 'user-demo-admin', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
const comoTecnico = () => setAuthSession('token', { id: 'user-demo-tecnico', name: 'Rafael Costa', roles: ['tecnico'], tenantId: 'tenant-1' })

describe('Requisições de compra (Story 37.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(responder('get') as never)
    vi.mocked(apiClient.post).mockImplementation(responder('post') as never)
    vi.mocked(apiClient.put).mockImplementation(responder('put') as never)
  })
  afterEach(() => clearAuthSession())

  it('administrador: lista com código, situação em texto e valor estimado; filtra por situação e solicitante', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes')
    const tabela = await screen.findByRole('table', { name: 'Requisições de compra' })
    const aguardando = await within(tabela).findByRole('row', { name: /REQ-0001/ })
    expect(within(aguardando).getByText('Aguardando aprovação')).toBeInTheDocument()
    expect(within(aguardando).getByText('Rafael Costa')).toBeInTheDocument()
    expect(within(aguardando).getByText(/R\$\s*2\.980,00/)).toBeInTheDocument()
    expect(within(tabela).getByRole('row', { name: /REQ-0002/ })).toBeInTheDocument()
    expect(within(tabela).getByText('Rascunho')).toBeInTheDocument()
    await chooseOption(user, 'Filtrar por situação', 'Rascunho')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/compras/requisicoes', { params: expect.objectContaining({ situacao: 'rascunho' }) }))
    await chooseOption(user, 'Filtrar por solicitante', 'Rafael Costa')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/compras/requisicoes', { params: expect.objectContaining({ situacao: 'rascunho', solicitanteId: 'user-demo-2' }) }))
  })

  it('técnico: só as próprias, sem nenhum valor em reais e sem o filtro de solicitante', async () => {
    comoTecnico()
    renderAt('/estoque/requisicoes')
    const tabela = await screen.findByRole('table', { name: 'Requisições de compra' })
    await within(tabela).findByRole('row', { name: /REQ-0001/ })
    expect(within(tabela).queryByRole('row', { name: /REQ-0003/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument()
    expect(screen.queryByText('Valor estimado')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Filtrar por solicitante' })).not.toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalledWith('/users')
  })

  it('pedir compra a partir de item abaixo do mínimo: abre já com a quantidade sugerida e cria o rascunho', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque')
    const tabela = await screen.findByRole('table', { name: 'Itens do estoque' })
    await within(tabela).findByRole('row', { name: /Bateria do monitor/ })
    expect(screen.getByRole('button', { name: /Ações de Sensor de SpO2/ })).toBeInTheDocument()
    await chooseRowAction(user, /Ações de Bateria do monitor/, 'Pedir compra')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/compras/requisicoes/sugestao', { params: { itemIds: 'item-demo-bateria' } }))
    const dialog = await screen.findByRole('dialog', { name: 'Nova requisição de compra' })
    expect(within(dialog).getByLabelText('Quantidade de Bateria do monitor multiparamétrico')).toHaveValue('3')
    await user.clear(within(dialog).getByLabelText('Quantidade de Bateria do monitor multiparamétrico'))
    await user.type(within(dialog).getByLabelText('Quantidade de Bateria do monitor multiparamétrico'), '5')
    await user.type(within(dialog).getByLabelText('Justificativa (opcional)'), 'Reposição urgente')
    await user.click(within(dialog).getByRole('button', { name: 'Criar rascunho' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes', { hospitalId: null, justificativa: 'Reposição urgente', itens: [{ itemId: 'item-demo-bateria', quantidade: 5, observacao: null }] }))
  })

  it('item que não está abaixo do mínimo não oferece "Pedir compra"', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque')
    await screen.findByRole('row', { name: /Sensor de SpO2/ })
    await user.click(screen.getByRole('button', { name: /Ações de Sensor de SpO2/ }))
    const menu = await screen.findByRole('menu')
    expect(within(menu).queryByRole('menuitem', { name: 'Pedir compra' })).not.toBeInTheDocument()
  })

  it('criação à mão: escolhe os itens e a quantidade é obrigatória', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes')
    await screen.findByRole('row', { name: /REQ-0001/ })
    await user.click(screen.getAllByRole('button', { name: /Nova requisição/ })[0])
    const dialog = await screen.findByRole('dialog', { name: 'Nova requisição de compra' })
    await user.click(within(dialog).getByRole('button', { name: 'Criar rascunho' }))
    expect(await within(dialog).findByText('Escolha pelo menos um item.')).toBeInTheDocument()
    await chooseOption(user, 'Adicionar item', /Luva de procedimento/)
    await user.click(within(dialog).getByRole('button', { name: 'Criar rascunho' }))
    expect(await within(dialog).findByText(/Informe a quantidade de "Luva de procedimento M"/)).toBeInTheDocument()
    expect(apiClient.post).not.toHaveBeenCalled()
  })

  it('técnico dono do rascunho edita e envia para aprovação; sem botões de decisão nem valores', async () => {
    comoTecnico()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes/req-demo-2')
    expect(await screen.findByRole('heading', { name: 'Requisição REQ-0002' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Editar rascunho/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Aprovar/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cancelar requisição/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Enviar para aprovação/ }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-2/enviar', undefined))
    expect(await screen.findByText('Aguardando aprovação')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Editar rascunho/ })).not.toBeInTheDocument()
  })

  it('rascunho de outra pessoa: o técnico não edita nem envia; o administrador sim', async () => {
    const rascunhoAlheio = { id: 'r-x', codigo: 'REQ-0009', situacao: 'rascunho', solicitanteId: 'outra-pessoa', solicitanteNome: 'Outra', criadoEm: '2026-12-01T10:00:00Z', atualizadoEm: '2026-12-01T10:00:00Z', itens: [], valorEstimado: null }
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => ({ data: url.endsWith('/historico') ? [] : url === '/hospitais' ? hospitais : url === '/users' ? usuarios : rascunhoAlheio, headers: {} })) as never)
    comoTecnico()
    const view = renderAt('/estoque/requisicoes/r-x')
    expect(await screen.findByRole('heading', { name: 'Requisição REQ-0009' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Editar rascunho/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Enviar para aprovação/ })).not.toBeInTheDocument()
    view.unmount()
    clearAuthSession()
    comoAdmin()
    renderAt('/estoque/requisicoes/r-x')
    expect(await screen.findByRole('button', { name: /Editar rascunho/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Enviar para aprovação/ })).toBeInTheDocument()
  })

  it('administrador aprova a requisição aguardando aprovação (sem cotação)', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes/req-demo-1')
    expect(await screen.findByRole('heading', { name: 'Requisição REQ-0001' })).toBeInTheDocument()
    expect(screen.getAllByText(/R\$\s*2\.980,00/).length).toBeGreaterThan(0)
    expect(screen.getByText('Sensores acabando; há dois monitores com leitura oscilante.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Aprovar/ }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-1/aprovar', undefined))
    expect(await screen.findByText('Aprovada')).toBeInTheDocument()
    expect(await screen.findByText(/Aguardando aprovação → Aprovada/)).toBeInTheDocument()
  })

  it('administrador cancela só com motivo, que fica visível', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/requisicoes/req-demo-3')
    await screen.findByRole('heading', { name: 'Requisição REQ-0003' })
    await user.click(screen.getByRole('button', { name: 'Cancelar requisição' }))
    const dialog = await screen.findByRole('dialog', { name: 'Cancelar requisição' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar requisição' }))
    expect(await within(dialog).findByText('Informe o motivo do cancelamento.')).toBeInTheDocument()
    expect(apiClient.post).not.toHaveBeenCalled()
    await user.type(within(dialog).getByLabelText('Motivo do cancelamento'), 'Compra feita por outro contrato')
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar requisição' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/compras/requisicoes/req-demo-3/cancelar', { motivo: 'Compra feita por outro contrato' }))
    expect(await screen.findByText(/Cancelada: Compra feita por outro contrato/)).toBeInTheDocument()
  })

  it.each([
    ['administrador', comoAdmin, true],
    ['técnico', comoTecnico, false],
  ])('histórico: o motivo da escolha da cotação só aparece para o administrador (%s)', async (_papel, entrar, ve) => {
    entrar()
    const aprovada = { id: 'req-x', codigo: 'REQ-0009', situacao: 'aprovada', solicitanteId: 'user-demo-tecnico', solicitanteNome: 'Rafael Costa', criadoEm: '2026-12-01T10:00:00Z', atualizadoEm: '2026-12-02T10:00:00Z', itens: [] }
    const historico = [
      { evento: 'situacao', situacaoAnterior: 'em_cotacao', situacaoNova: 'aprovada', detalhe: 'MedPeças entrega antes, apesar de R$ 90 a mais', autorId: 'user-demo-admin', em: '2026-12-02T10:00:00Z' },
      { evento: 'situacao', situacaoAnterior: 'rascunho', situacaoNova: 'cancelada', detalhe: 'Pedido repetido', autorId: 'user-demo-admin', em: '2026-12-02T11:00:00Z' },
      { evento: 'situacao', situacaoAnterior: 'em_cotacao', situacaoNova: 'aprovada', detalhe: null, autorId: null, em: '2026-12-02T12:00:00Z' },
    ]
    vi.mocked(apiClient.get).mockImplementation((async (url: string) => ({ data: url.endsWith('/historico') ? historico : url.endsWith('/cotacoes') ? { requisicaoId: 'req-x', situacaoRequisicao: 'aprovada', cotacoes: [], valoresTravados: true } : url === '/hospitais' ? hospitais : url === '/users' ? usuarios : aprovada, headers: {} })) as never)
    renderAt('/estoque/requisicoes/req-x')
    expect(await screen.findByText(/Pedido repetido/)).toBeInTheDocument()
    expect(screen.getAllByText(/Aprovada/).length).toBeGreaterThan(1)
    expect(Boolean(screen.queryByText(/MedPeças entrega antes/))).toBe(ve)
    if (!ve) {
      expect(screen.queryByText(/R$/)).not.toBeInTheDocument()
      expect(vi.mocked(apiClient.get).mock.calls.some(([url]) => String(url).includes('/cotacoes') || String(url).startsWith('/fornecedores'))).toBe(false)
    }
  })

  it('a aba Requisições aparece no menu do Estoque', () => {
    comoTecnico()
    render(<MemoryRouter><EstoqueNav /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Requisições' })).toHaveAttribute('href', '/estoque/requisicoes')
  })

  it('notificação de requisição: rótulo próprio e abre a requisição', () => {
    expect(apresentacaoNotificacao('requisicao_compra').label).toBe('Requisição de compra')
    expect(rotaDaNotificacao({ alvoTipo: 'requisicao', alvoId: 'req-1' })).toBe('/estoque/requisicoes/req-1')
    expect(rotaDaNotificacao({ alvoTipo: 'requisicao', alvoId: null })).toBe('/estoque/requisicoes')
  })
})
