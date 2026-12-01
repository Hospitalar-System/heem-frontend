import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { chooseDate } from '@/test/date-helpers'
import { EquipmentCostsSection } from '../components/EquipmentCostsSection'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const aquisicao = { equipamentoId: 'eq-1', valorAquisicao: 85000, dataAquisicao: '2021-03-15', fornecedor: 'Philips', vidaUtilInformadaAnos: null, vidaUtilAnos: 10, notaFiscalId: null, valorDepreciado: 32000, vidaUtilDecorridaPercentual: 37.6, vidaUtilEsgotada: false }
const manual = { id: 'c-1', equipamentoId: 'eq-1', hospitalId: 'h-1', tipo: 'mao_de_obra', valor: 450, data: '2026-11-20', fornecedor: 'Biotec', descricao: 'Calibração', origem: 'manual', cancelado: false, criadoEm: '2026-11-20T10:00:00Z', atualizadoEm: '2026-11-20T10:00:00Z', anexos: [{ id: 'a-1', nome: 'nota.pdf', url: 'https://x/nota.pdf', criadoEm: '2026-11-20T10:00:00Z' }] }
const automatico = { ...manual, id: 'c-2', tipo: 'peca', valor: 320, origem: 'baixa_estoque', descricao: 'Sensor', anexos: [] }
const cancelado = { ...manual, id: 'c-3', tipo: 'novo_tipo', valor: 90, descricao: 'Frete', cancelado: true, motivoCancelamento: 'Em dobro', anexos: [] }

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('EquipmentCostsSection (Stories 32.1 e 32.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/equipamentos/eq-1/aquisicao') return { data: aquisicao } as never
      if (url === '/equipamentos/eq-1/aquisicao/historico') return { data: [{ campo: 'valorAquisicao', valorAntigo: '80000.00', valorNovo: '85000.00', alteradoEm: '2026-11-01T10:00:00Z' }] } as never
      if (url === '/equipamentos/eq-1/custos') return { data: { custoAcumulado: 770, lancamentos: [cancelado, manual, automatico] } } as never
      if (url === '/custos/c-1/historico') return { data: [{ campo: 'valor', valorAntigo: '400.00', valorNovo: '450.00', alteradoEm: '2026-11-21T10:00:00Z' }] } as never
      throw new Error(`GET inesperado ${String(url)}`)
    })
  })

  it('mostra a aquisição com a vida útil padrão, a depreciação e o custo acumulado', async () => {
    render(<EquipmentCostsSection equipmentId="eq-1" />, { wrapper: Providers })
    expect(await screen.findByText('10 anos (padrão)')).toBeInTheDocument()
    expect(screen.getByText(/32\.000,00/)).toBeInTheDocument()
    expect(screen.getByText(/53\.000,00/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Vida útil decorrida' })).toHaveAttribute('aria-valuenow', '38')
    expect(await screen.findByText(/770,00/)).toBeInTheDocument()
  })

  it('lista manuais, automáticos e cancelados; tipo desconhecido aparece cru; cancelado não edita', async () => {
    render(<EquipmentCostsSection equipmentId="eq-1" />, { wrapper: Providers })
    await screen.findByText('Calibração · Biotec')
    expect(screen.getByText('Baixa do estoque')).toBeInTheDocument()
    expect(screen.getByText('novo tipo')).toBeInTheDocument()
    expect(screen.getByText('Motivo do cancelamento: Em dobro')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'nota.pdf' })).toHaveAttribute('href', 'https://x/nota.pdf')
    expect(screen.getAllByRole('button', { name: /^Editar custo/ })).toHaveLength(2)
    // cancelado vai para o fim, mesmo vindo primeiro do servidor
    const itens = screen.getAllByText(/^(Frete|Calibração|Sensor)/)
    expect(itens[itens.length - 1]).toHaveTextContent('Frete')
  })

  it('lança custo com valor em reais e mostra o histórico de edição', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { ...manual, id: 'c-9' } } as never)
    const user = userEvent.setup()
    render(<EquipmentCostsSection equipmentId="eq-1" />, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: 'Lançar custo' }))
    const dialog = screen.getByRole('dialog', { name: 'Lançar custo' })
    await user.type(within(dialog).getByLabelText('Valor (R$)'), '1.234,56')
    await chooseDate(user, 'Data', '2026-11-25')
    await user.click(within(dialog).getByRole('button', { name: 'Lançar' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/equipamentos/eq-1/custos', expect.objectContaining({ tipo: 'peca', valor: 1234.56, data: '2026-11-25' })))

    const historicos = screen.getAllByRole('button', { name: /^Histórico do custo/ })
    await user.click(historicos[0])
    const historico = await screen.findByRole('dialog', { name: 'Histórico do custo' })
    expect(await within(historico).findByText(/R\$\s400,00/)).toBeInTheDocument()
  })

  it('cancelar pede motivo; aquisição valida a vida útil (1 a 50)', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { ...manual, cancelado: true } } as never)
    const user = userEvent.setup()
    render(<EquipmentCostsSection equipmentId="eq-1" />, { wrapper: Providers })
    await user.click((await screen.findAllByRole('button', { name: /^Cancelar custo/ }))[0])
    const dialog = screen.getByRole('dialog', { name: 'Cancelar custo' })
    expect(within(dialog).getByRole('button', { name: 'Cancelar custo' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Motivo do cancelamento'), 'Lançado errado')
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar custo' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/custos/c-1/cancelar', { motivo: 'Lançado errado' }))

    await user.click(screen.getByRole('button', { name: 'Editar' }))
    const aq = screen.getByRole('dialog', { name: 'Aquisição e vida útil' })
    await user.type(within(aq).getByLabelText('Vida útil (anos)'), '60')
    await user.click(within(aq).getByRole('button', { name: 'Salvar' }))
    expect(within(aq).getByRole('alert')).toHaveTextContent('A vida útil vai de 1 a 50 anos.')
    expect(apiClient.put).not.toHaveBeenCalled()
  })
})
