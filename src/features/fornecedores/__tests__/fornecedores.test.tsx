import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState as useStateAlias, useState, type PropsWithChildren, type ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { Modal } from '@/components/ui/Modal'
import { chooseOption } from '@/test/select-helpers'
import { chooseRowAction } from '@/test/row-action-helpers'
import { FornecedorSelect } from '../components/FornecedorSelect'
import { FornecedorDetailPage } from '../pages/FornecedorDetailPage'
import { FornecedoresPage } from '../pages/FornecedoresPage'
import type { FornecedorEscolhido } from '../api/fornecedores'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, children }: PropsWithChildren<{ title: string; action?: ReactNode }>) => <main><h1>{title}</h1>{action}{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const CNPJ_OK = '11222333000181'
const fornecedores = [
  { id: 'f-1', razaoSocial: 'MedPeças Comércio Ltda.', nomeFantasia: 'MedPeças', cnpj: CNPJ_OK, categoria: 'Peças', contatoNome: 'Ana', ativo: true, criadoEm: '2026-11-01T10:00:00Z', atualizadoEm: '2026-11-01T10:00:00Z' },
  { id: 'f-2', razaoSocial: 'Biotec Assistência Ltda.', cnpj: '11444777000161', ativo: true, criadoEm: '2026-11-01T10:00:00Z', atualizadoEm: '2026-11-01T10:00:00Z' },
  { id: 'f-3', razaoSocial: 'Respira Antiga Ltda.', cnpj: '45997418000153', ativo: false, criadoEm: '2026-11-01T10:00:00Z', atualizadoEm: '2026-11-01T10:00:00Z' },
]
const ficha = { orcamentos: 2, notasFiscais: 1, gastoTotal: 1520.9, ultimosOrcamentos: [{ id: 'o-1', rotulo: 'Válvula', data: '2026-11-20', valor: 1390, situacao: 'aprovado' }], ultimasNotas: [{ id: 'n-1', rotulo: '184552/1', data: '2026-11-10', valor: 1520.9, situacao: null }] }

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={['/settings/cadastros/fornecedores/f-1']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Routes>
    <Route path="/settings/cadastros/fornecedores/:id" element={children} />
    <Route path="*" element={children} />
  </Routes></MemoryRouter></QueryClientProvider>
}

function problem(code: string, status = 400) {
  return Object.assign(new Error(code), { response: { status, data: { code } } })
}

function mockApi() {
  vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
    const params = (config?.params ?? {}) as { busca?: string; ativo?: boolean; pagina?: number; tamanho?: number }
    if (url === '/fornecedores') {
      const termo = (params.busca ?? '').toLowerCase()
      const filtrados = fornecedores.filter((f) => (params.ativo === undefined || f.ativo === params.ativo) && (!termo || f.razaoSocial.toLowerCase().includes(termo) || (f.nomeFantasia ?? '').toLowerCase().includes(termo)))
      const size = params.tamanho ?? 50
      return { data: filtrados.slice((params.pagina ?? 0) * size, ((params.pagina ?? 0) + 1) * size), headers: { 'x-total-count': String(filtrados.length) } } as never
    }
    if (url === '/fornecedores/f-1') return { data: fornecedores[0] } as never
    if (url === '/fornecedores/f-1/ficha') return { data: ficha } as never
    if (url === '/fornecedores/f-1/historico') return { data: [{ campo: 'contatoNome', valorAntigo: 'Ana', valorNovo: 'Ana Souza', alteradoPor: 'u-1', alteradoEm: '2026-11-15T12:00:00Z' }, { campo: 'ativo', valorAntigo: 'false', valorNovo: 'true', alteradoPor: 'u-1', alteradoEm: '2026-11-14T12:00:00Z' }] } as never
    if (url === '/users') return { data: [{ id: 'u-1', codigo: 'U1', nome: 'Clara Admin', email: 'c@x.com', role: 'admin_cliente', ativo: true }] } as never
    return { data: [] } as never
  })
}

describe('Fornecedores (Story 37.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'admin-1', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    mockApi()
  })

  it('lista os ativos por padrão, com CNPJ mascarado, e filtra por situação', async () => {
    const user = userEvent.setup()
    render(<FornecedoresPage />, { wrapper: Providers })
    const row = await screen.findByRole('row', { name: /MedPeças/ })
    expect(within(row).getByText('11.222.333/0001-81')).toBeInTheDocument()
    expect(within(row).getByText('Peças')).toBeInTheDocument()
    expect(screen.queryByText('Respira Antiga Ltda.')).not.toBeInTheDocument()
    await chooseOption(user, 'Filtrar por situação', 'Inativos')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/fornecedores', { params: { ativo: false, pagina: 0, tamanho: 25 } }))
    expect(await screen.findByText('Respira Antiga Ltda.')).toBeInTheDocument()
  })

  it('envia a busca por nome ou CNPJ ao servidor com debounce', async () => {
    render(<FornecedoresPage />, { wrapper: Providers })
    await screen.findByText('Biotec Assistência Ltda.')
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar fornecedor' }), { target: { value: 'biotec' } })
      await act(async () => { await vi.advanceTimersByTimeAsync(300) })
      await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/fornecedores', { params: { busca: 'biotec', ativo: true, pagina: 0, tamanho: 25 } }))
      expect(await screen.findByText('Mostrando 1–1 de 1')).toBeInTheDocument()
    } finally { vi.useRealTimers() }
    expect(screen.queryByText('MedPeças Comércio Ltda.')).not.toBeInTheDocument()
  })

  it('cadastra: CNPJ inválido nem chega à API; duplicado mostra o aviso do servidor; válido salva só os dígitos', async () => {
    const user = userEvent.setup()
    render(<FornecedoresPage />, { wrapper: Providers })
    await screen.findByText('Biotec Assistência Ltda.')
    await user.click(screen.getAllByRole('button', { name: /Novo fornecedor/ })[0])
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Razão social'), 'Nova Peças Ltda.')
    await user.type(within(dialog).getByLabelText(/^CNPJ/), '11222333000182')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar fornecedor' }))
    expect(await within(dialog).findByText('CNPJ inválido: confira os dígitos.')).toBeInTheDocument()
    expect(apiClient.post).not.toHaveBeenCalled()

    vi.mocked(apiClient.post).mockRejectedValueOnce(problem('FORNECEDOR_DUPLICADO', 409))
    await user.clear(within(dialog).getByLabelText(/^CNPJ/))
    await user.type(within(dialog).getByLabelText(/^CNPJ/), CNPJ_OK)
    expect(within(dialog).getByLabelText(/^CNPJ/)).toHaveValue('11.222.333/0001-81')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar fornecedor' }))
    expect(await within(dialog).findByText('Já existe um fornecedor com esse CNPJ.')).toBeInTheDocument()

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { ...fornecedores[0], id: 'f-9' } } as never)
    await user.click(within(dialog).getByRole('button', { name: 'Salvar fornecedor' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenLastCalledWith('/fornecedores', expect.objectContaining({ razaoSocial: 'Nova Peças Ltda.', cnpj: CNPJ_OK })))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('mostra o erro CNPJ_INVALIDO do servidor junto do campo', async () => {
    const user = userEvent.setup()
    render(<FornecedoresPage />, { wrapper: Providers })
    await screen.findByText('Biotec Assistência Ltda.')
    await user.click(screen.getAllByRole('button', { name: /Novo fornecedor/ })[0])
    const dialog = await screen.findByRole('dialog')
    vi.mocked(apiClient.post).mockRejectedValueOnce(problem('CNPJ_INVALIDO'))
    await user.type(within(dialog).getByLabelText('Razão social'), 'X Ltda.')
    await user.type(within(dialog).getByLabelText(/^CNPJ/), CNPJ_OK)
    await user.click(within(dialog).getByRole('button', { name: 'Salvar fornecedor' }))
    expect(await within(dialog).findByText('CNPJ inválido: confira os dígitos.')).toBeInTheDocument()
  })

  it('desativa pela linha, com confirmação, sem apagar', async () => {
    const user = userEvent.setup()
    render(<FornecedoresPage />, { wrapper: Providers })
    await screen.findByText('Biotec Assistência Ltda.')
    vi.mocked(apiClient.post).mockResolvedValue({ data: { ...fornecedores[1], ativo: false } } as never)
    await chooseRowAction(user, /Ações de Biotec/, 'Desativar')
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desativar fornecedor' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/fornecedores/f-2/desativar'))
  })

  it('ficha: dados, abas de notas e orçamentos com o gasto total, e o histórico com quem alterou', async () => {
    const user = userEvent.setup()
    render(<FornecedorDetailPage />, { wrapper: Providers })
    expect(await screen.findByRole('heading', { name: 'MedPeças' })).toBeInTheDocument()
    expect(screen.getByText('11.222.333/0001-81')).toBeInTheDocument()
    expect((await screen.findAllByText('R$ 1.520,90')).length).toBeGreaterThan(0)
    expect(await screen.findByRole('tab', { name: 'Notas fiscais (1)' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('link', { name: 'Nota 184552/1' })).toHaveAttribute('href', '/custos/notas/n-1')
    await user.click(screen.getByRole('tab', { name: 'Orçamentos (2)' }))
    expect(await screen.findByText('Válvula')).toBeInTheDocument()
    expect(screen.getByText('Mostrando os 1 mais recentes de 2.')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Histórico' }))
    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()
    expect(screen.getAllByText(/Clara Admin/).length).toBeGreaterThan(0)
    expect(screen.getByText('Situação')).toBeInTheDocument()
  })
})

function Campo({ inicial = null }: { inicial?: FornecedorEscolhido | null }) {
  const [valor, setValor] = useStateAlias<FornecedorEscolhido | null>(inicial)
  return <><FornecedorSelect value={valor} onChange={setValor} /><output data-testid="escolhido">{valor ? `${valor.id ?? 'texto'}:${valor.nome}` : 'nenhum'}</output></>
}

describe('FornecedorSelect (Story 37.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'admin-1', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    mockApi()
  })

  it('sugere só ativos enquanto digita e escolhe por teclado', async () => {
    const user = userEvent.setup()
    render(<Campo />, { wrapper: Providers })
    const campo = screen.getByRole('combobox', { name: 'Fornecedor' })
    await user.click(campo)
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/fornecedores', { params: { ativo: true, tamanho: 8 } }))
    await user.type(campo, 'bio')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/fornecedores', { params: { busca: 'bio', ativo: true, tamanho: 8 } }))
    expect(await screen.findByRole('option', { name: /Biotec Assistência Ltda/ })).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('escolhido')).toHaveTextContent('f-2:Biotec Assistência Ltda.')
    expect(campo).toHaveValue('Biotec Assistência Ltda.')
  })

  it('usa o nome fantasia quando há, e limpa a escolha', async () => {
    const user = userEvent.setup()
    render(<Campo />, { wrapper: Providers })
    await user.click(screen.getByRole('combobox', { name: 'Fornecedor' }))
    await user.click(await screen.findByRole('option', { name: /MedPeças/ }))
    expect(screen.getByTestId('escolhido')).toHaveTextContent('f-1:MedPeças')
    await user.click(screen.getByRole('button', { name: 'Limpar fornecedor' }))
    expect(screen.getByTestId('escolhido')).toHaveTextContent('nenhum')
  })

  it('o texto livre antigo continua e avisa que não está vinculado', () => {
    render(<Campo inicial={{ id: null, nome: 'Oficina do Zé' }} />, { wrapper: Providers })
    expect(screen.getByRole('combobox', { name: 'Fornecedor' })).toHaveValue('Oficina do Zé')
    expect(screen.getByText(/Texto livre, sem cadastro/)).toBeInTheDocument()
  })

  it('"+ Novo fornecedor" cadastra ali mesmo e já escolhe o criado', async () => {
    const user = userEvent.setup()
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'f-new', razaoSocial: 'Nova Ltda.', nomeFantasia: null, cnpj: '45997418000153', ativo: true, criadoEm: '', atualizadoEm: '' } } as never)
    render(<Campo />, { wrapper: Providers })
    const campo = screen.getByRole('combobox', { name: 'Fornecedor' })
    await user.type(campo, 'Nova Ltda.')
    await user.click(await screen.findByRole('option', { name: /Novo fornecedor/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Razão social')).toHaveValue('Nova Ltda.')
    await user.type(within(dialog).getByLabelText(/^CNPJ/), '45997418000153')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar fornecedor' }))
    await waitFor(() => expect(screen.getByTestId('escolhido')).toHaveTextContent('f-new:Nova Ltda.'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('dentro de outro formulário e outro modal: salvar o fornecedor não envia o formulário de fora, e Esc fecha só o de cima', async () => {
    const user = userEvent.setup()
    const enviar = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const fechar = vi.fn()
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'f-new', razaoSocial: 'Nova Ltda.', nomeFantasia: null, cnpj: '45997418000153', ativo: true, criadoEm: '', atualizadoEm: '' } } as never)
    render(<Modal title="Registrar orçamento" onClose={fechar}><form onSubmit={enviar}><Campo /></form></Modal>, { wrapper: Providers })
    const abrirNovo = async () => {
      await user.type(screen.getByRole('combobox', { name: 'Fornecedor' }), 'Nova Ltda.')
      await user.click(await screen.findByRole('option', { name: /Novo fornecedor/ }))
      return screen.findByRole('dialog', { name: 'Novo fornecedor' })
    }

    await abrirNovo()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Novo fornecedor' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Registrar orçamento' })).toBeInTheDocument()
    expect(fechar).not.toHaveBeenCalled()

    await user.clear(screen.getByRole('combobox', { name: 'Fornecedor' }))
    const dialog = await abrirNovo()
    // eslint-disable-next-line testing-library/no-node-access -- o que se testa é justamente a posição no DOM
    expect(dialog.closest('form')).toBeNull()
    await user.type(within(dialog).getByLabelText(/^CNPJ/), '45997418000153')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar fornecedor' }))
    await waitFor(() => expect(screen.getByTestId('escolhido')).toHaveTextContent('f-new:Nova Ltda.'))
    expect(enviar).not.toHaveBeenCalled()
  })

  it('Esc fecha a lista e setas navegam', async () => {
    const user = userEvent.setup()
    render(<Campo />, { wrapper: Providers })
    const campo = screen.getByRole('combobox', { name: 'Fornecedor' })
    await user.click(campo)
    await screen.findByRole('listbox')
    await user.keyboard('{ArrowDown}')
    expect(campo).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-op-1$/))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
