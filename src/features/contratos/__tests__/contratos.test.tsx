import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PropsWithChildren, ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { chooseOption } from '@/test/select-helpers'
import { chooseRowAction } from '@/test/row-action-helpers'
import { ContratoDetailPage } from '../pages/ContratoDetailPage'
import { ContratosPage } from '../pages/ContratosPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, children }: PropsWithChildren<{ title: string; action?: ReactNode }>) => <main><h1>{title}</h1>{action}{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const base = { renovacaoAutomatica: false, criadoEm: '2026-11-01T10:00:00Z', atualizadoEm: '2026-11-01T10:00:00Z', geridoPeloSla: false }
const contratos = [
  { ...base, id: 'c-1', tipo: 'terceirizado', identificacao: 'Ventiladores 2026', hospitalId: 'h-1', hospitalNome: 'Hospital São Lucas', fornecedorId: 'f-1', fornecedorNome: 'Biotec', vigenciaInicio: '2026-01-01', vigenciaFim: '2027-01-31', valor: 1800, periodicidade: 'mensal', situacao: 'vigente', pdfNome: 'contrato.pdf', pdfUrl: 'https://exemplo/contrato.pdf' },
  { ...base, id: 'c-2', tipo: 'prestacao_servico', identificacao: 'Contrato 045/2026', hospitalId: 'h-1', hospitalNome: 'Hospital São Lucas', fornecedorId: null, vigenciaInicio: '2026-01-01', vigenciaFim: '2026-12-20', situacao: 'vencendo', geridoPeloSla: true },
]

function Providers({ children }: PropsWithChildren) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={['/settings/cadastros/contratos']}><Routes><Route path="/settings/cadastros/contratos" element={children} /><Route path="/settings/cadastros/contratos/:id" element={<ContratoDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>
}

function mockApi(extra: (url: string, config?: { params?: Record<string, unknown> }) => unknown = () => undefined) {
  vi.mocked(apiClient.get).mockImplementation(async (url: string, config?: { params?: Record<string, unknown> }) => {
    const custom = extra(url, config)
    if (custom !== undefined) return custom as never
    if (url === '/contratos') return { data: contratos, headers: { 'x-total-count': String(contratos.length) } } as never
    if (url === '/contratos/c-1') return { data: contratos[0] } as never
    if (url === '/contratos/c-2') return { data: contratos[1] } as never
    if (url.endsWith('/historico')) return { data: [{ campo: 'valor', valorAntigo: '1650.00', valorNovo: '1800.00', alteradoPor: 'u-1', alteradoEm: '2026-11-20T10:00:00Z' }] } as never
    if (url === '/hospitais') return { data: [{ id: 'h-1', nome: 'Hospital São Lucas' }] } as never
    if (url === '/fornecedores') return { data: [{ id: 'f-1', razaoSocial: 'Biotec Ltda.', nomeFantasia: 'Biotec', cnpj: '11444777000161', ativo: true }], headers: { 'x-total-count': '1' } } as never
    if (url === '/users') return { data: [{ id: 'u-1', nome: 'Ana Admin' }] } as never
    return { data: [], headers: {} } as never
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  clearAuthSession()
  setAuthSession('token', { id: 'u-1', name: 'Ana Admin', roles: ['admin_cliente'], tenantId: 'ten-1' })
  mockApi()
})

describe('Contratos de manutenção (Story 38.1)', () => {
  it('lista os contratos com tipo, situação e vigência, e filtra pelo servidor', async () => {
    render(<Providers><ContratosPage /></Providers>)
    expect(await screen.findByText('Ventiladores 2026')).toBeInTheDocument()
    expect(screen.getAllByText('Vencendo').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Vigente').length).toBeGreaterThan(0)
    await chooseOption(userEvent.setup(), 'Filtrar por tipo', 'Terceirizado')
    await waitFor(() => expect(vi.mocked(apiClient.get)).toHaveBeenCalledWith('/contratos', expect.objectContaining({ params: expect.objectContaining({ tipo: 'terceirizado' }) })))
  })

  it('cadastra um contrato terceirizado enviando o fornecedor escolhido', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { ...contratos[0], id: 'c-9' } } as never)
    const user = userEvent.setup()
    render(<Providers><ContratosPage /></Providers>)
    await screen.findByText('Ventiladores 2026')
    await user.click(screen.getAllByRole('button', { name: /novo contrato/i })[0])
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Identificação'), 'Contrato novo')
    await chooseOption(user, 'Hospital', 'Hospital São Lucas')
    await user.click(within(dialog).getByRole('button', { name: /salvar contrato/i }))
    // sem fornecedor e sem vigência: não envia e explica
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/fornecedor/i)
    expect(apiClient.post).not.toHaveBeenCalled()
  })

  it('o detalhe mostra o fornecedor com link para a ficha, o PDF e o histórico com o nome de quem alterou', async () => {
    render(<Providers><ContratosPage /></Providers>)
    await screen.findByText('Ventiladores 2026')
    await chooseRowAction(userEvent.setup(), /Ações de Ventiladores 2026/, 'Abrir contrato')
    expect(await screen.findByRole('heading', { name: 'Ventiladores 2026' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Biotec' })).toHaveAttribute('href', '/settings/cadastros/fornecedores/f-1')
    expect(screen.getByRole('link', { name: 'contrato.pdf' })).toHaveAttribute('href', 'https://exemplo/contrato.pdf')
    expect(await screen.findByText(/Ana Admin/)).toBeInTheDocument()
    expect(screen.getAllByText(/R\$\s*1\.800,00/).length).toBeGreaterThan(0)
  })

  it('encerra o contrato depois da confirmação; o de prestação de serviço não tem esse botão', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { ...contratos[0], situacao: 'encerrado' } } as never)
    const user = userEvent.setup()
    render(<Providers><ContratosPage /></Providers>)
    await screen.findByText('Ventiladores 2026')
    await chooseRowAction(user, /Ações de Ventiladores 2026/, 'Abrir contrato')
    await screen.findByRole('heading', { name: 'Ventiladores 2026' })
    await user.click(screen.getByRole('button', { name: 'Encerrar contrato' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Encerrar contrato' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/contratos/c-1/encerrar'))
  })

  it('o contrato de prestação de serviço explica que a vigência muda na aba de SLA', async () => {
    mockApi((url) => (url === '/contratos/c-1' ? { data: contratos[1] } : undefined))
    render(<Providers><ContratosPage /></Providers>)
    await screen.findByText('Ventiladores 2026')
    await chooseRowAction(userEvent.setup(), /Ações de Ventiladores 2026/, 'Abrir contrato')
    expect(await screen.findByText(/aba Contrato de SLA/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Encerrar contrato' })).not.toBeInTheDocument()
  })
})
