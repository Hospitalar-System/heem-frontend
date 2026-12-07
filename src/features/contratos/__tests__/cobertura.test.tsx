import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PropsWithChildren, ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { chooseOption } from '@/test/select-helpers'
import { CoberturaSelo } from '../components/CoberturaSelo'
import { EquipamentosPorContrato } from '../components/EquipamentosPorContrato'
import { ContratoDetailPage } from '../pages/ContratoDetailPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, children }: PropsWithChildren<{ title: string; action?: ReactNode }>) => <main><h1>{title}</h1>{action}{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const contrato = { id: 'c-1', tipo: 'terceirizado', identificacao: 'Ventiladores 2026', hospitalId: 'h-1', hospitalNome: 'Hospital São Lucas', fornecedorId: 'f-1', fornecedorNome: 'Biotec', vigenciaInicio: '2026-01-01', vigenciaFim: '2027-01-31', renovacaoAutomatica: false, situacao: 'vigente', geridoPeloSla: false, criadoEm: '2026-11-01T10:00:00Z', atualizadoEm: '2026-11-01T10:00:00Z' }

function Providers({ children, path = '/' }: PropsWithChildren<{ path?: string }>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Routes><Route path="/settings/cadastros/contratos/:id" element={<ContratoDetailPage />} /><Route path="*" element={children} /></Routes></MemoryRouter></QueryClientProvider>
}

beforeEach(() => {
  vi.clearAllMocks()
  clearAuthSession()
  setAuthSession('token', { id: 'u-1', name: 'Ana Admin', roles: ['admin_cliente'], tenantId: 'ten-1' })
  vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
    if (url === '/contratos/c-1') return { data: contrato } as never
    if (url === '/contratos/c-1/cobertura') return { data: [{ tipo: 'setor', alvoId: 's-1', nome: 'UTI Adulto' }] } as never
    if (url === '/contratos/c-1/cobertura/equipamentos') return { data: [{ id: 'e-1', codigo: 'EQ-1', nome: 'Ventilador', setorNome: 'UTI Adulto' }], headers: { 'x-total-count': '1' } } as never
    if (url === '/hospitais/h-1/setores') return { data: [{ id: 's-1', nome: 'UTI Adulto' }, { id: 's-2', nome: 'Centro Cirúrgico' }], headers: {} } as never
    if (url === '/contratos/c-1/historico') return { data: [] } as never
    if (url === '/users') return { data: [] } as never
    return { data: [], headers: {} } as never
  })
})

describe('Cobertura do contrato (Story 38.2)', () => {
  it('mostra os itens e os equipamentos cobertos; trocar a cobertura envia a lista inteira', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({ data: [] } as never)
    const user = userEvent.setup()
    render(<Providers path="/settings/cadastros/contratos/c-1"><div /></Providers>)
    expect(await screen.findByRole('list', { name: 'Itens da cobertura' })).toHaveTextContent('UTI Adulto')
    expect(await screen.findByText('EQ-1')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/contratos/c-1/cobertura/equipamentos', { params: { pagina: 0, tamanho: 10 } })
    await user.click(screen.getByRole('button', { name: /editar cobertura/i }))
    const dialog = await screen.findByRole('dialog')
    await chooseOption(user, 'Setor', 'Centro Cirúrgico')
    expect(within(dialog).getByRole('list', { name: 'Itens escolhidos' })).toHaveTextContent('Centro Cirúrgico')
    await user.click(within(dialog).getByRole('button', { name: /salvar cobertura/i }))
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/contratos/c-1/cobertura', { itens: [{ tipo: 'setor', alvoId: 's-1' }, { tipo: 'setor', alvoId: 's-2' }] }))
  })

  it('EQUIPAMENTO_JA_COBERTO aparece como mensagem no modal', async () => {
    vi.mocked(apiClient.put).mockRejectedValue({ response: { status: 409, data: { code: 'EQUIPAMENTO_JA_COBERTO' } } })
    const user = userEvent.setup()
    render(<Providers path="/settings/cadastros/contratos/c-1"><div /></Providers>)
    await user.click(await screen.findByRole('button', { name: /editar cobertura/i }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /salvar cobertura/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/outro contrato terceirizado vigente/i)
  })

  it('importa os códigos colados e mostra adicionados, já cobertos e não encontrados', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { adicionados: 2, jaCobertos: 1, naoEncontrados: ['EQ-9'] } } as never)
    const user = userEvent.setup()
    render(<Providers path="/settings/cadastros/contratos/c-1"><div /></Providers>)
    await user.click(await screen.findByRole('button', { name: /importar por códigos/i }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Códigos dos equipamentos'), 'EQ-1, EQ-2{enter}EQ-9')
    await user.click(within(dialog).getByRole('button', { name: 'Importar' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/contratos/c-1/cobertura/importar', { codigos: ['EQ-1', 'EQ-2', 'EQ-9'] }))
    expect(await within(dialog).findByRole('status')).toHaveTextContent(/não encontrados \(1\): EQ-9/i)
  })

  it('o selo mostra "Coberto por <fornecedor> até dd/mm/aaaa" e some sem contrato', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => (url === '/contratos/equipamentos/e-1/cobertura'
      ? { data: { coberto: true, contratoId: 'c-1', identificacao: 'Ventiladores 2026', fornecedorNome: 'Biotec', contatoNome: 'Ana', contatoTelefone: '(51) 3000-1000', vigenciaFim: '2027-01-31' } }
      : { data: { coberto: false } }) as never)
    const { unmount } = render(<Providers><CoberturaSelo equipamentoId="e-1" comContato /></Providers>)
    expect(await screen.findByText('Coberto por Biotec até 31/01/2027')).toBeInTheDocument()
    expect(screen.getByText(/Contato: Ana · \(51\) 3000-1000/)).toBeInTheDocument()
    unmount()
    render(<Providers><CoberturaSelo equipamentoId="e-2" /></Providers>)
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/contratos/equipamentos/e-2/cobertura'))
    expect(screen.queryByTestId('selo-contrato')).not.toBeInTheDocument()
  })

  it('a lista por contrato pede /contratos/equipamentos com a situação e mostra "Sem contrato"', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [{ id: 'e-3', codigo: 'EQ-3', nome: 'Desfibrilador', setorNome: 'Emergência', hospitalId: 'h-2', contratoId: null }], headers: { 'x-total-count': '1' } } as never)
    render(<Providers><EquipamentosPorContrato situacao="sem" hospitalId="h-2" page={1} size={10} onPageChange={() => {}} onSizeChange={() => {}} onClear={() => {}} /></Providers>)
    expect(await screen.findByText('Desfibrilador')).toBeInTheDocument()
    expect(screen.getByText('Sem contrato')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/contratos/equipamentos', { params: { hospitalId: 'h-2', situacao: 'sem', pagina: 0, tamanho: 10 } })
  })

  it('a segunda página da tela é a página 1 do servidor', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [], headers: { 'x-total-count': '25' } } as never)
    render(<Providers><EquipamentosPorContrato situacao="com" page={2} size={10} onPageChange={() => {}} onSizeChange={() => {}} onClear={() => {}} /></Providers>)
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/contratos/equipamentos', { params: { situacao: 'com', pagina: 1, tamanho: 10 } }))
  })
})
