import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { chooseOption } from '@/test/select-helpers'
import { chooseRowAction } from '@/test/row-action-helpers'
import { VidaUtilPage } from '../pages/VidaUtilPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, children }: PropsWithChildren<{ title: string; action?: ReactNode }>) => <main><h1>{title}</h1>{action}{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const base = { criadoEm: '2026-11-01T10:00:00Z', atualizadoEm: '2026-11-01T10:00:00Z' }
const referencias = [
  { id: 'r-1', nivel: 'marca_modelo', marca: 'Philips', modelo: 'MX450', anos: 12, fonte: 'fim_suporte_fabricante', observacao: 'Fim de suporte', ativo: true, ...base },
  { id: 'r-2', nivel: 'categoria', categoriaId: 'c-1', categoriaNome: 'Monitor', anos: 20, fonte: 'receita_federal', ativo: true, ...base },
  { id: 'r-3', nivel: 'marca_categoria', marca: 'Mindray', categoriaId: 'c-1', categoriaNome: 'Monitor', anos: 9, fonte: 'manual', ativo: false, ...base },
]
const categorias = [{ id: 'c-1', nome: 'Monitor', ativa: true }, { id: 'c-2', nome: 'Bomba de infusão', ativa: true }]

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{children}</MemoryRouter></QueryClientProvider>
}

const problem = (code: string, status = 400) => Object.assign(new Error(code), { response: { status, data: { code } } })

function mockApi() {
  vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
    const params = (config?.params ?? {}) as { nivel?: string; ativo?: boolean; q?: string }
    if (url === '/vida-util-referencias') {
      const filtradas = referencias.filter((r) => (!params.nivel || r.nivel === params.nivel) && (params.ativo === undefined || r.ativo === params.ativo))
      return { data: filtradas, headers: { 'x-total-count': String(filtradas.length) } } as never
    }
    if (url === '/vida-util-referencias/r-1/historico') return { data: [{ campo: 'anos', valorAntigo: '10', valorNovo: '12', alteradoPor: 'u-1', alteradoEm: '2026-11-15T12:00:00Z' }, { campo: 'fonte', valorAntigo: 'manual', valorNovo: 'fim_suporte_fabricante', alteradoPor: 'u-1', alteradoEm: '2026-11-15T12:00:00Z' }] } as never
    if (url === '/categorias-equipamento') return { data: categorias, headers: {} } as never
    if (url === '/users') return { data: [{ id: 'u-1', codigo: 'U1', nome: 'Clara Admin', email: 'c@x.com', role: 'admin_cliente', ativo: true }] } as never
    return { data: [] } as never
  })
}

describe('Vida útil por marca e modelo (Story 32.7)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'admin-1', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    mockApi()
  })

  it('lista as ativas por padrão, com o rótulo, os anos e a fonte, e filtra por situação e tipo', async () => {
    const user = userEvent.setup()
    render(<VidaUtilPage />, { wrapper: Providers })
    const row = await screen.findByRole('row', { name: /Philips MX450/ })
    expect(within(row).getByText('Marca e modelo')).toBeInTheDocument()
    expect(within(row).getByText('12 anos')).toBeInTheDocument()
    expect(within(row).getByText('Fim de suporte do fabricante')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Categoria Monitor/ })).toBeInTheDocument()
    expect(screen.queryByText('Mindray em Monitor')).not.toBeInTheDocument()
    await chooseOption(user, 'Filtrar por situação', 'Desativadas')
    expect(await screen.findByText('Mindray em Monitor')).toBeInTheDocument()
    await chooseOption(user, 'Filtrar por tipo', 'Categoria')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/vida-util-referencias', { params: { nivel: 'categoria', ativo: false, pagina: 0, tamanho: 25 } }))
  })

  it('cadastra marca e modelo: valida os anos antes de enviar e mostra a duplicada do servidor', async () => {
    const user = userEvent.setup()
    render(<VidaUtilPage />, { wrapper: Providers })
    await screen.findByText('Philips MX450')
    await user.click(screen.getAllByRole('button', { name: /Nova referência/ })[0])
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Marca'), 'Dixtal')
    await user.type(within(dialog).getByLabelText('Modelo'), 'DX 2010')
    await user.type(within(dialog).getByLabelText('Vida útil (anos)'), '51')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar referência' }))
    expect(await within(dialog).findByText('Informe um número inteiro de 1 a 50 anos.')).toBeInTheDocument()
    expect(apiClient.post).not.toHaveBeenCalled()

    // com o erro, o texto do aviso entra no rótulo do campo: busca pelo começo
    await user.clear(within(dialog).getByLabelText(/^Vida útil \(anos\)/))
    await user.type(within(dialog).getByLabelText(/^Vida útil \(anos\)/), '8')
    vi.mocked(apiClient.post).mockRejectedValueOnce(problem('REFERENCIA_DUPLICADA', 409))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar referência' }))
    expect(await within(dialog).findByText('Já existe uma referência para essa marca, modelo e categoria.')).toBeInTheDocument()

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { ...referencias[0], id: 'r-9' } } as never)
    await user.click(within(dialog).getByRole('button', { name: 'Salvar referência' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenLastCalledWith('/vida-util-referencias', { marca: 'Dixtal', modelo: 'DX 2010', categoriaId: null, anos: 8, fonte: 'manual', observacao: null }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('cadastra por categoria exigindo a escolha da categoria', async () => {
    const user = userEvent.setup()
    render(<VidaUtilPage />, { wrapper: Providers })
    await screen.findByText('Philips MX450')
    await user.click(screen.getAllByRole('button', { name: /Nova referência/ })[0])
    const dialog = await screen.findByRole('dialog')
    await chooseOption(user, 'Vale para', 'Categoria')
    expect(within(dialog).queryByLabelText('Marca')).not.toBeInTheDocument()
    await user.type(within(dialog).getByLabelText('Vida útil (anos)'), '10')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar referência' }))
    expect(await within(dialog).findByText('Escolha a categoria.')).toBeInTheDocument()
    await chooseOption(user, 'Categoria', 'Bomba de infusão')
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { ...referencias[1], id: 'r-9' } } as never)
    await user.click(within(dialog).getByRole('button', { name: 'Salvar referência' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenLastCalledWith('/vida-util-referencias', { marca: null, modelo: null, categoriaId: 'c-2', anos: 10, fonte: 'manual', observacao: null }))
  })

  it('edita só anos, fonte e observação (a chave não aparece para mudar)', async () => {
    const user = userEvent.setup()
    render(<VidaUtilPage />, { wrapper: Providers })
    await screen.findByText('Philips MX450')
    await chooseRowAction(user, /Ações de Philips MX450/, 'Editar')
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByLabelText('Marca')).not.toBeInTheDocument()
    expect(within(dialog).getByLabelText('Vida útil (anos)')).toHaveValue(12)
    await user.clear(within(dialog).getByLabelText('Vida útil (anos)'))
    await user.type(within(dialog).getByLabelText('Vida útil (anos)'), '14')
    vi.mocked(apiClient.put).mockResolvedValueOnce({ data: { ...referencias[0], anos: 14 } } as never)
    await user.click(within(dialog).getByRole('button', { name: 'Salvar referência' }))
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/vida-util-referencias/r-1', { anos: 14, fonte: 'fim_suporte_fabricante', observacao: 'Fim de suporte' }))
  })

  it('desativa com confirmação, reativa direto e mostra o histórico com quem alterou', async () => {
    const user = userEvent.setup()
    render(<VidaUtilPage />, { wrapper: Providers })
    await screen.findByText('Philips MX450')
    vi.mocked(apiClient.post).mockResolvedValue({ data: { ...referencias[0], ativo: false } } as never)
    await chooseRowAction(user, /Ações de Philips MX450/, 'Desativar')
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desativar referência' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/vida-util-referencias/r-1/desativar', {}))

    await chooseRowAction(user, /Ações de Categoria Monitor/, 'Histórico').catch(() => undefined)
    await chooseRowAction(user, /Ações de Philips MX450/, 'Histórico')
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/Vida útil \(anos\):/)).toBeInTheDocument()
    expect(within(dialog).getAllByText(/Clara Admin/).length).toBeGreaterThan(0)
  })

  it('importa a planilha: manda só as linhas válidas e relata os problemas com a linha da planilha', async () => {
    const user = userEvent.setup()
    render(<VidaUtilPage />, { wrapper: Providers })
    await screen.findByText('Philips MX450')
    await user.click(screen.getByRole('button', { name: /Importar planilha/ }))
    const dialog = await screen.findByRole('dialog')
    const csv = ['marca;modelo;categoria;vida_util_anos;fonte;observacao', 'Dixtal;DX;;8;manual;', 'Dixtal;ZZ;;0;manual;', ';;Bomba de infusão;7;receita_federal;', 'Philips;MX450;;99;manual;'].join('\n')
    const file = new File([csv], 'vida-util.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', { value: async () => csv })
    await waitFor(() => expect(within(dialog).getByRole('button', { name: /Escolher arquivo/ })).toBeEnabled())
    await user.upload(within(dialog).getByLabelText('Arquivo da planilha'), file)
    expect(await within(dialog).findByText(/2 linha\(s\) pronta\(s\) para importar, 2 com problema/)).toBeInTheDocument()
    expect(within(dialog).getByText(/Linha 3: Vida útil deve ser um número inteiro de 1 a 50 anos/)).toBeInTheDocument()
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { criadas: 1, atualizadas: 0, erros: [{ linha: 2, codigo: 'CATEGORIA_INVALIDA', mensagem: 'x' }] } } as never)
    await user.click(within(dialog).getByRole('button', { name: /Importar 2 linha/ }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/vida-util-referencias/lote', { linhas: [
      { marca: 'Dixtal', modelo: 'DX', categoriaId: null, anos: 8, fonte: 'manual', observacao: null },
      { marca: null, modelo: null, categoriaId: 'c-2', anos: 7, fonte: 'receita_federal', observacao: null },
    ] }))
    const relatorio = await within(dialog).findByRole('status')
    expect(within(relatorio).getByText('1 criada(s), 0 atualizada(s), 3 com problema.')).toBeInTheDocument()
    // o erro do servidor (2ª linha enviada) volta como a linha 5 da planilha, não como a 2
    expect(within(relatorio).getByText(/Linha 4: Categoria não encontrada\./)).toBeInTheDocument()
    expect(within(relatorio).getByText(/Linha 5: Vida útil deve ser/)).toBeInTheDocument()
  })

  it('mostra o erro e deixa tentar de novo quando a lista falha', async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error('falhou'))
    render(<VidaUtilPage />, { wrapper: Providers })
    expect(await screen.findByText('Não foi possível carregar as referências.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tentar novamente/ })).toBeInTheDocument()
  })
})
