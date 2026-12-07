import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { ContratoNoAtendimento } from '../components/ContratoNoAtendimento'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const selo = { coberto: true, contratoId: 'c-1', identificacao: 'Ventiladores 2026', fornecedorId: 'f-1', fornecedorNome: 'Biotec', contatoNome: 'Ana', contatoTelefone: '(51) 3000-1000', vigenciaFim: '2027-01-31' }
const acionamento = { id: 'a-1', contratoId: 'c-1', identificacao: 'Ventiladores 2026', chamadoId: 't-1', data: '2026-12-05', protocolo: 'BT-4521', observacao: 'Visita agendada', criadoPor: 'u-1', criadoEm: '2026-12-05T10:00:00Z' }

function Providers({ children }: PropsWithChildren) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
}

function login(role: string) {
  clearAuthSession()
  setAuthSession('token', { id: 'u-1', name: 'Ana Admin', roles: [role], tenantId: 'ten-1' } as never)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
    if (url === '/contratos/equipamentos/e-1/cobertura') return { data: selo } as never
    if (url === '/contratos/acionamentos') return { data: [acionamento] } as never
    if (url === '/users') return { data: [{ id: 'u-1', nome: 'Ana Admin' }] } as never
    return { data: [] } as never
  })
})

describe('Contrato no chamado e na OT (Story 38.3)', () => {
  it('o administrador vê o selo com o contato, o histórico e registra o acionamento', async () => {
    login('admin_cliente')
    vi.mocked(apiClient.post).mockResolvedValue({ data: acionamento } as never)
    const user = userEvent.setup()
    render(<Providers><ContratoNoAtendimento equipamentoId="e-1" alvo={{ chamadoId: 't-1' }} /></Providers>)
    expect(await screen.findByText('Coberto por Biotec até 31/01/2027')).toBeInTheDocument()
    expect(screen.getByText(/Contato: Ana · \(51\) 3000-1000/)).toBeInTheDocument()
    expect(await screen.findByRole('list', { name: 'Acionamentos do contrato' })).toHaveTextContent('BT-4521')
    await user.click(screen.getByRole('button', { name: 'Registrar acionamento' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Protocolo/), 'BT-9000')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar acionamento' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/contratos/acionamentos', expect.objectContaining({ contratoId: 'c-1', chamadoId: 't-1', protocolo: 'BT-9000', observacao: null })))
  })

  it('a OT envia ordemTrabalhoId e o erro do contrato encerrado aparece no modal', async () => {
    login('admin_cliente')
    vi.mocked(apiClient.post).mockRejectedValue({ response: { status: 409, data: { code: 'CONTRATO_ENCERRADO' } } })
    const user = userEvent.setup()
    render(<Providers><ContratoNoAtendimento equipamentoId="e-1" alvo={{ ordemTrabalhoId: 'ot-1' }} /></Providers>)
    await user.click(await screen.findByRole('button', { name: 'Registrar acionamento' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Registrar acionamento' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/encerrado/i)
    expect(apiClient.post).toHaveBeenCalledWith('/contratos/acionamentos', expect.objectContaining({ ordemTrabalhoId: 'ot-1' }))
  })

  it('o técnico vê o selo e o contato, sem botão nem histórico (a API de acionamentos é do administrador)', async () => {
    login('tecnico')
    render(<Providers><ContratoNoAtendimento equipamentoId="e-1" alvo={{ chamadoId: 't-1' }} /></Providers>)
    expect(await screen.findByText('Coberto por Biotec até 31/01/2027')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar acionamento' })).not.toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalledWith('/contratos/acionamentos', expect.anything())
  })

  it('sem contrato, e para o interno do hospital, a seção não aparece nem consulta a API', async () => {
    login('admin_cliente')
    vi.mocked(apiClient.get).mockResolvedValue({ data: { coberto: false } } as never)
    const { unmount } = render(<Providers><ContratoNoAtendimento equipamentoId="e-1" alvo={{ chamadoId: 't-1' }} /></Providers>)
    await waitFor(() => expect(apiClient.get).toHaveBeenCalled())
    expect(screen.queryByRole('region', { name: 'Contrato de manutenção' })).not.toBeInTheDocument()
    unmount()
    vi.clearAllMocks()
    login('interno_hospital')
    render(<Providers><ContratoNoAtendimento equipamentoId="e-1" alvo={{ chamadoId: 't-1' }} /></Providers>)
    expect(screen.queryByRole('region', { name: 'Contrato de manutenção' })).not.toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalled()
  })
})
