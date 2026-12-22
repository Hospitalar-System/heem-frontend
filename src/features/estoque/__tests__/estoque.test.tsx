import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { handleEstoque } from '@/lib/demo-estoque'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar'
import { chooseOption } from '@/test/select-helpers'
import { caminhoDoLocal, getEstoqueErrorMessage, locaisEmArvore, saldoTotalPorItem } from '../api/estoque'
import { EstoqueItensPage } from '../pages/EstoqueItensPage'
import { EstoqueItemDetailPage } from '../pages/EstoqueItemDetailPage'
import { EstoqueLocaisPage } from '../pages/EstoqueLocaisPage'
import type { LocalEstoque } from '../types'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, tabs, children }: PropsWithChildren<{ title: string; action?: React.ReactNode; tabs?: React.ReactNode }>) => <main><h1>{title}</h1>{action}{tabs}{children}</main>,
}))

const hospitais = [{ id: 'hospital-demo-1', nome: 'Hospital São Lucas', cnpj: '00000000000191' }, { id: 'hospital-demo-2', nome: 'Clínica Vital Norte', cnpj: '00000000000272' }]

// O mock de rede usa o mesmo estoque do modo demonstração (saldo derivado das movimentações, 409 de saldo).
function responder(method: string) {
  return async (url: string, bodyOrConfig?: unknown, config?: { params?: Record<string, unknown> }) => {
    const params = method === 'get' ? (bodyOrConfig as { params?: Record<string, unknown> } | undefined)?.params : config?.params
    const body = method === 'get' ? {} : (bodyOrConfig as Record<string, unknown>) ?? {}
    if (url === '/hospitais') return { data: hospitais }
    if (/^\/hospitais\/[^/]+\/setores$/.test(url)) return { data: [{ id: 'sector-demo-1', hospitalId: 'hospital-demo-1', nome: 'UTI Adulto', ativo: true }] }
    return { data: handleEstoque(method, url, body, params) }
  }
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function renderAt(path: string) {
  return render(<Providers><MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/estoque" element={<EstoqueItensPage />} />
    <Route path="/estoque/itens/:id" element={<EstoqueItemDetailPage />} />
    <Route path="/estoque/locais" element={<EstoqueLocaisPage />} />
  </Routes></MemoryRouter></Providers>)
}

const comoAdmin = () => setAuthSession('token', { id: 'user-demo-admin', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
const comoTecnico = () => setAuthSession('token', { id: 'user-demo-tecnico', name: 'Bruno', roles: ['tecnico'], tenantId: 'tenant-1' })

describe('Epic 30 web: estoque', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    vi.mocked(apiClient.get).mockImplementation(responder('get') as never)
    vi.mocked(apiClient.post).mockImplementation(responder('post') as never)
    vi.mocked(apiClient.put).mockImplementation(responder('put') as never)
  })
  afterEach(() => clearAuthSession())

  it('30.2: lista os itens com o saldo total derivado das movimentações e destaca o que está abaixo do mínimo', async () => {
    comoAdmin()
    renderAt('/estoque')
    const tabela = await screen.findByRole('table', { name: 'Itens do estoque' })
    const bateria = await within(tabela).findByRole('row', { name: /Bateria do monitor/ })
    expect(within(bateria).getByText('−1 un')).toBeInTheDocument() // baixa offline maior que o saldo (30.5)
    expect(within(bateria).getByText('2 un')).toBeInTheDocument() // mínimo
    // ajuste do Pedro: um ícone de aviso ao lado do saldo, com o detalhe no tooltip e no nome acessível
    expect(within(bateria).getByRole('button', { name: /Abaixo do mínimo: −1 de 2 un/ })).toBeInTheDocument()
    const sensor = within(tabela).getByRole('row', { name: /Sensor de SpO2/ })
    expect(within(sensor).getByText('12 un')).toBeInTheDocument()
    expect(within(sensor).queryByRole('button', { name: /Abaixo do mínimo/ })).not.toBeInTheDocument()
    const luva = within(tabela).getByRole('row', { name: /Luva de procedimento/ })
    expect(within(luva).getByRole('button', { name: /Lote L2611-B vence em \d+ dias/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Novo item' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nova entrada' })).toBeInTheDocument()
  })

  it('30.2: o filtro "Abaixo do mínimo" vai para a API', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque')
    await screen.findByRole('table', { name: 'Itens do estoque' })
    await user.click(screen.getByRole('checkbox', { name: 'Abaixo do mínimo' }))
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/itens', { params: { ativo: true, abaixoDoMinimo: true, pagina: 0, tamanho: 25 } }))
    await waitFor(() => expect(screen.queryByRole('row', { name: /Sensor de SpO2/ })).not.toBeInTheDocument())
    expect(screen.getByRole('row', { name: /Bateria do monitor/ })).toBeInTheDocument()
  })

  it('o técnico vê e transfere, mas não cadastra nem dá entrada; o menu mostra o Estoque só para Admin e Técnico', async () => {
    comoTecnico()
    renderAt('/estoque')
    await screen.findByRole('table', { name: 'Itens do estoque' })
    expect(screen.queryByRole('button', { name: 'Novo item' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nova entrada' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Transferir' })).toBeInTheDocument()

    const { unmount } = render(<MemoryRouter><DashboardSidebar /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Estoque' })).toHaveAttribute('href', '/estoque')
    unmount()
    clearAuthSession()
    setAuthSession('token', { id: 'interno-1', name: 'Ana', roles: ['interno_hospital'], tenantId: 'tenant-1' })
    render(<MemoryRouter><DashboardSidebar /></MemoryRouter>)
    expect(screen.queryByRole('link', { name: 'Estoque' })).not.toBeInTheDocument()
  })

  it('30.3: a transferência maior que o saldo da origem é barrada antes do envio; a válida vai com clientId e muda os saldos', async () => {
    comoTecnico()
    const user = userEvent.setup()
    renderAt('/estoque/itens/item-demo-spo2')
    await screen.findByRole('heading', { name: 'Sensor de SpO2 adulto', level: 2 })
    await user.click(screen.getByRole('button', { name: 'Transferir' }))
    const dialog = await screen.findByRole('dialog')
    await chooseOption(user, 'Origem', /Prateleira A · 8/)
    await chooseOption(user, 'Destino', 'Van da equipe técnica')
    await user.type(within(dialog).getByLabelText(/Quantidade/), '9')
    await user.click(within(dialog).getByRole('button', { name: 'Transferir' }))
    expect(await within(dialog).findByText('A origem tem só 8 un.')).toBeInTheDocument()
    expect(apiClient.post).not.toHaveBeenCalled()

    await user.clear(within(dialog).getByLabelText(/Quantidade/))
    await user.type(within(dialog).getByLabelText(/Quantidade/), '3')
    await user.type(within(dialog).getByLabelText('Motivo (opcional)'), 'Kit da van')
    await user.click(within(dialog).getByRole('button', { name: 'Transferir' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/estoque/transferencias', expect.objectContaining({ itemId: 'item-demo-spo2', localOrigemId: 'local-demo-prateleira', localDestinoId: 'local-demo-van', quantidade: 3, unidadeIds: null, motivo: 'Kit da van', clientId: expect.any(String) })))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const saldos = await screen.findByRole('table', { name: 'Saldo por local' })
    expect(await within(saldos).findByRole('row', { name: /Van da equipe técnica/ })).toHaveTextContent('3 un')
    expect(within(saldos).getByRole('row', { name: /Prateleira A/ })).toHaveTextContent('5 un')
  })

  it('30.2/30.3: item por unidade mostra onde cada unidade está; a entrada só oferece as que estão fora do estoque', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/itens/item-demo-bomba')
    const unidades = await screen.findByRole('table', { name: 'Unidades do item' })
    expect(await within(unidades).findByRole('row', { name: /BB-77124/ })).toHaveTextContent('Almoxarifado São Lucas › Carrinho da UTI')
    expect(within(unidades).getByRole('row', { name: /BB-77131/ })).toHaveTextContent('Fora do estoque')

    await user.click(screen.getByRole('button', { name: 'Nova entrada' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('checkbox', { name: /BB-77131/ })).toBeInTheDocument()
    expect(within(dialog).queryByRole('checkbox', { name: /BB-77120/ })).not.toBeInTheDocument()
    await chooseOption(user, 'Local de destino', 'Almoxarifado central')
    await user.click(within(dialog).getByRole('checkbox', { name: /BB-77131/ }))
    await user.type(within(dialog).getByLabelText('Nota fiscal (opcional)'), '000.099.001')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar entrada' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/estoque/entradas', expect.objectContaining({ itemId: 'item-demo-bomba', localDestinoId: 'local-demo-central', quantidade: null, unidadeIds: ['un-demo-bomba-3'], notaFiscal: '000.099.001', clientId: expect.any(String) })))
    await waitFor(() => expect(within(screen.getByRole('table', { name: 'Unidades do item' })).getByRole('row', { name: /BB-77131/ })).toHaveTextContent('Almoxarifado central'))
  })

  it('30.1: locais em árvore, local do cliente sem hospital e cadastro de um local filho', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque/locais')
    const tabela = await screen.findByRole('table', { name: 'Locais de estoque' })
    const nomes = within(tabela).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[0]?.textContent?.replace('└', '').trim())
    expect(nomes.indexOf('Prateleira A')).toBe(nomes.indexOf('Almoxarifado central') + 1)
    expect(within(tabela).queryByText('Depósito antigo')).not.toBeInTheDocument()
    expect(within(within(tabela).getByRole('row', { name: /Almoxarifado central/ })).getByText('Do cliente')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Novo local' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nome'), 'Gaveta 2')
    await chooseOption(user, 'Tipo', 'Outro')
    await chooseOption(user, 'Local pai', 'Almoxarifado central')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar local' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/estoque/locais', { nome: 'Gaveta 2', tipo: 'outro', hospitalId: null, setorId: null, paiId: 'local-demo-central' }))
  })

  it('mensagens dos códigos do backend e utilitários de hierarquia e saldo', () => {
    expect(getEstoqueErrorMessage({ response: { status: 409, data: { code: 'SALDO_INSUFICIENTE' } } }, 'x')).toBe('A origem não tem saldo suficiente para esta transferência.')
    expect(getEstoqueErrorMessage({ response: { status: 404, data: {} } }, 'x')).toMatch(/fora do seu escopo/)
    expect(getEstoqueErrorMessage(new Error('rede'), 'Falhou.')).toBe('Falhou.')
    const l = (id: string, nome: string, paiId: string | null): LocalEstoque => ({ id, nome, paiId, tipo: 'outro', hospitalId: null, setorId: null, ativo: true })
    const locais = [l('b', 'B', 'a'), l('a', 'A', null), l('c', 'C', 'b'), l('x', 'Órfão', 'sumiu')]
    expect(caminhoDoLocal('c', new Map(locais.map((x) => [x.id, x])))).toBe('A › B › C')
    expect(locaisEmArvore(locais).map(({ local, nivel }) => `${local.id}${nivel}`)).toEqual(['a0', 'b1', 'c2', 'x0'])
    expect(saldoTotalPorItem([{ itemId: 'i', localId: 'a', quantidade: 2 }, { itemId: 'i', localId: 'b', quantidade: 1.5 }]).get('i')).toBe(3.5)
  })
})
