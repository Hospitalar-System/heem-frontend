import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { handleEstoque } from '@/lib/demo-estoque'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { chooseOption } from '@/test/select-helpers'
import { chooseRowAction } from '@/test/row-action-helpers'
import { buildExportBody, defaultExportValues } from '@/features/dashboard/components/export-builder-model'
import { ReportStockIndicators } from '@/features/dashboard/components/ReportStockIndicators'
import { EstoqueRetiradasPage } from '../pages/EstoqueRetiradasPage'
import { EstoqueAlertasPage } from '../pages/EstoqueAlertasPage'
import { EstoqueContagemDetailPage } from '../pages/EstoqueContagemDetailPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, tabs, children }: PropsWithChildren<{ title: string; action?: React.ReactNode; tabs?: React.ReactNode }>) => <main><h1>{title}</h1>{action}{tabs}{children}</main>,
}))

const usuarios = [{ id: 'user-demo-2', nome: 'Rafael Costa', role: 'tecnico', ativo: true }]

// Mesmo estoque do modo demonstração: saldo, retiradas, alertas e contagens derivados das movimentações.
function responder(method: string) {
  return async (url: string, bodyOrConfig?: unknown, config?: { params?: Record<string, unknown> }) => {
    const params = method === 'get' ? (bodyOrConfig as { params?: Record<string, unknown> } | undefined)?.params : config?.params
    const body = method === 'get' ? {} : (bodyOrConfig as Record<string, unknown>) ?? {}
    if (url === '/users') return { data: usuarios }
    if (url === '/hospitais') return { data: [] }
    return { data: handleEstoque(method, url, body, params) }
  }
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function renderAt(path: string) {
  return render(<Providers><MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/estoque/retiradas" element={<EstoqueRetiradasPage />} />
    <Route path="/estoque/alertas" element={<EstoqueAlertasPage />} />
    <Route path="/estoque/contagens/:id" element={<EstoqueContagemDetailPage />} />
  </Routes></MemoryRouter></Providers>)
}

describe('Epic 30 web: retirada, alertas, contagem e relatório (30.4 a 30.8)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'user-demo-admin', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    vi.mocked(apiClient.get).mockImplementation(responder('get') as never)
    vi.mocked(apiClient.post).mockImplementation(responder('post') as never)
    vi.mocked(apiClient.put).mockImplementation(responder('put') as never)
  })
  afterEach(() => clearAuthSession())

  it('30.4: lista o que está com o técnico; devolver menos do que falta exige o motivo e vai no POST', async () => {
    const user = userEvent.setup()
    renderAt('/estoque/retiradas')
    const tabela = await screen.findByRole('table', { name: 'Retiradas do estoque' })
    const bomba = await within(tabela).findByRole('row', { name: /Bomba de infusão reserva/ })
    expect(bomba).toHaveTextContent('Rafael Costa')
    expect(bomba).toHaveTextContent('1 un')
    // o consumível (luva) não fica pendente de devolução
    expect(within(tabela).queryByRole('row', { name: /Luva de procedimento/ })).not.toBeInTheDocument()

    await chooseRowAction(user, /Ações de Bomba de infusão reserva/, 'Devolver')
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText(/Quantidade que volta/))
    await user.type(within(dialog).getByLabelText(/Quantidade que volta/), '0')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar devolução' }))
    expect(await within(dialog).findByText('Informe o motivo do que não volta.')).toBeInTheDocument()
    await chooseOption(user, 'Motivo do que não volta', 'Dano')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar devolução' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/estoque/retiradas/ret-demo-bomba/devolucao', expect.objectContaining({ quantidade: 0, localDestinoId: null, motivoNaoDevolvido: 'dano', clientId: expect.any(String) })))
    expect(await screen.findByText('Nada pendente de devolução')).toBeInTheDocument()
  })

  it('30.6 e 30.5: alertas de mínimo e de vencimento e o saldo divergente da baixa offline', async () => {
    renderAt('/estoque/alertas')
    const minimo = await screen.findByRole('table', { name: 'Itens abaixo do mínimo' })
    expect(await within(minimo).findByRole('row', { name: /Bateria do monitor/ })).toHaveTextContent('−1 un')
    const vencendo = screen.getByRole('table', { name: 'Lotes vencendo' })
    expect(within(vencendo).getByRole('row', { name: /Luva de procedimento/ })).toHaveTextContent(/Vence em \d+ dias/)
    const divergente = screen.getByRole('table', { name: 'Saldos divergentes' })
    expect(await within(divergente).findByRole('row', { name: /Bateria do monitor/ })).toHaveTextContent('Almoxarifado São Lucas › Carrinho da UTI')
  })

  it('30.7: comparação esperado x contado; registrar a contagem de um item e fechar a contagem', async () => {
    const user = userEvent.setup()
    renderAt('/estoque/contagens/cont-demo-1')
    const tabela = await screen.findByRole('table', { name: 'Comparação por item' })
    const luva = await within(tabela).findByRole('row', { name: /Luva de procedimento/ })
    expect(luva).toHaveTextContent('−2 cx')
    expect(luva).toHaveTextContent('Rafael Costa')

    await chooseRowAction(user, /Ações de Bateria do monitor/, 'Registrar contagem')
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Quantidade contada/), '1')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar contagem' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/estoque/contagens/cont-demo-1/itens', expect.objectContaining({ itemId: 'item-demo-bateria', quantidade: 1, unidadeIds: null })))
    expect(await within(screen.getByRole('table', { name: 'Comparação por item' })).findByRole('row', { name: /Bateria do monitor/ })).toHaveTextContent('Confere')

    await user.click(screen.getByRole('button', { name: 'Fechar contagem' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/estoque/contagens/cont-demo-1/fechar', undefined))
    expect(await screen.findByRole('button', { name: /Aprovar e ajustar/ })).toBeInTheDocument()
  })

  it('30.8: o relatório de movimentação vai com local e categoria e sem setor; os indicadores levam aos alertas', () => {
    const body = buildExportBody({ ...defaultExportValues(new Date('2026-11-28T12:00:00Z')), conteudo: 'movimentacao_estoque', hospitalId: 'h1', setorId: 's1', localEstoqueId: 'local-1', categoriaEstoque: 'insumo' })
    expect(body).toMatchObject({ conteudo: 'movimentacao_estoque', hospitalId: 'h1', localEstoqueId: 'local-1', categoriaEstoque: 'insumo' })
    expect(body).not.toHaveProperty('setorId')

    render(<MemoryRouter><ReportStockIndicators data={{ itensAbaixoDoMinimo: 1, lotesVencendo: 2, retiradasPendentes: 1, valorParado: 1500, maisUsados: [{ itemId: 'i', nome: 'Bateria', unidade: 'un', quantidade: 3 }], ultimaContagem: { contagemId: 'c', localId: 'l', localNome: 'Almoxarifado central', aprovadaEm: '2026-11-15T10:00:00Z', itensContados: 1, itensComDiferenca: 1, ajustes: 1 } }} /></MemoryRouter>)
    expect(screen.getByRole('group', { name: 'Abaixo do mínimo' })).toHaveTextContent('1')
    expect(within(screen.getByRole('group', { name: 'Lotes vencendo' })).getByRole('link')).toHaveAttribute('href', '/estoque/alertas')
    expect(screen.getByRole('group', { name: 'Valor parado' })).toHaveTextContent('R$')
    expect(screen.getByRole('list', { name: 'Itens mais usados no período' })).toHaveTextContent('Bateria')
    expect(screen.getByText(/1 item contado, 1 com diferença, 1 ajuste/)).toBeInTheDocument()
  })
})
