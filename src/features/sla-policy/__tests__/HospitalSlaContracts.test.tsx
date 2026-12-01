import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { chooseDate } from '@/test/date-helpers'
import { HospitalSlaContracts } from '../components/HospitalSlaContracts'
import { formatPrazo } from '../api/sla-contracts'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const prazos = [
  { severidade: 'critica', atendimentoMin: 30, resolucaoMin: 240 },
  { severidade: 'alta', atendimentoMin: 60, resolucaoMin: 480 },
  { severidade: 'media', atendimentoMin: 240, resolucaoMin: 1440 },
  { severidade: 'baixa', atendimentoMin: 480, resolucaoMin: 2880 },
]
const vigente = { id: 'c-1', hospitalId: 'h-1', identificacao: 'Contrato 045/2026', vigenciaInicio: '2026-10-01', vigenciaFim: '2027-09-30', ativo: true, vigenteHoje: true, prazos }
const politica = [
  { severidade: 'CRITICA', atendimentoMin: 60, resolucaoMin: 480, padrao: true },
  { severidade: 'ALTA', atendimentoMin: 120, resolucaoMin: 720, padrao: true },
  { severidade: 'MEDIA', atendimentoMin: 240, resolucaoMin: 1440, padrao: true },
  { severidade: 'BAIXA', atendimentoMin: 480, resolucaoMin: 2880, padrao: true },
]

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('Contrato de SLA por hospital (Story 35.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/hospitais/h-1/contratos-sla') return { data: [vigente] } as never
      if (url === '/sla/politica') return { data: politica } as never
      return { data: [] } as never
    })
  })

  it('mostra o contrato vigente com os prazos por severidade', async () => {
    render(<HospitalSlaContracts hospitalId="h-1" />, { wrapper: Providers })
    expect(await screen.findByText('Vigente')).toBeInTheDocument()
    expect(screen.getByText(/Hoje vale o contrato Contrato 045\/2026/)).toBeInTheDocument()
    expect(screen.getByText('30 min / 4 h')).toBeInTheDocument()
    expect(formatPrazo(90)).toBe('1 h 30 min')
  })

  it('novo contrato parte da política do cliente, converte horas em minutos e mostra CONTRATO_SOBREPOSTO', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(Object.assign(new Error('x'), { response: { status: 409, data: { code: 'CONTRATO_SOBREPOSTO' } } }))
    const user = userEvent.setup()
    render(<HospitalSlaContracts hospitalId="h-1" />, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: 'Novo contrato' }))
    const dialog = screen.getByRole('dialog', { name: 'Novo contrato de SLA' })
    await waitFor(() => expect(within(dialog).getByLabelText('Atendimento Crítica em horas')).toHaveValue('1'))
    await user.type(within(dialog).getByLabelText('Identificação'), 'Contrato 050/2027')
    await chooseDate(user, 'Início da vigência', '2027-10-01')
    await chooseDate(user, 'Fim da vigência', '2028-09-30')
    await user.clear(within(dialog).getByLabelText('Atendimento Crítica em horas'))
    await user.type(within(dialog).getByLabelText('Atendimento Crítica em horas'), '0,5')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Já existe outro contrato ativo nessa vigência')
    expect(apiClient.post).toHaveBeenCalledWith('/hospitais/h-1/contratos-sla', expect.objectContaining({
      identificacao: 'Contrato 050/2027', vigenciaInicio: '2027-10-01', vigenciaFim: '2028-09-30',
      prazos: expect.arrayContaining([{ severidade: 'critica', atendimentoMin: 30, resolucaoMin: 480 }]),
    }))
  })

  it('valida resolução menor que o atendimento antes de enviar', async () => {
    const user = userEvent.setup()
    render(<HospitalSlaContracts hospitalId="h-1" />, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: 'Editar contrato Contrato 045/2026' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar contrato de SLA' })
    await user.clear(within(dialog).getByLabelText('Resolução Baixa em horas'))
    await user.type(within(dialog).getByLabelText('Resolução Baixa em horas'), '2')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Baixa: a resolução deve ser igual ou maior que o atendimento.')
    expect(apiClient.put).not.toHaveBeenCalled()
  })
})
