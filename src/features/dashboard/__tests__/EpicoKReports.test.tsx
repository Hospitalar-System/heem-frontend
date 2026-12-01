import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { chooseOption } from '@/test/select-helpers'
import { ExportBuilder, type ExportFiltersSummary } from '../components/ExportBuilder'
import { buildExportBody, defaultExportValues } from '../components/export-builder-model'
import { ReportBudgetIndicators } from '../components/ReportBudgetIndicators'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))

function TestProviders({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
const filters: ExportFiltersSummary = { desde: '2026-10-14', ate: '2026-11-12', hospitalId: 'hospital-1', setorId: 'sector-1', invalidRange: false }

describe('Épico K em Relatórios', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockResolvedValue({ data: [], headers: {} } as never)
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'export-1', status: 'pendente', urlDownload: null } } as never)
  })
  afterEach(() => vi.useRealTimers())

  it('modelo: orçamentos levam hospital e situação, nunca setor (Story 28.3)', () => {
    const base = { ...defaultExportValues(new Date(2026, 10, 12)), hospitalId: 'hospital-1', setorId: 'sector-1', formato: 'xlsx' as const }
    const body = buildExportBody({ ...base, conteudo: 'orcamentos', situacaoOrcamento: 'aprovado' })
    expect(body).toMatchObject({ conteudo: 'orcamentos', hospitalId: 'hospital-1', situacaoOrcamento: 'aprovado' })
    expect(body).not.toHaveProperty('setorId')
    expect(body.desde).toBeTruthy()
    expect(buildExportBody({ ...base, conteudo: 'orcamentos' })).not.toHaveProperty('situacaoOrcamento')
  })

  it('modelo: custos levam hospital, setor e categoria do equipamento (Story 32.6)', () => {
    const base = { ...defaultExportValues(new Date(2026, 10, 12)), hospitalId: 'hospital-1', setorId: 'sector-1', formato: 'pdf' as const }
    expect(buildExportBody({ ...base, conteudo: 'custos', categoriaEquipamentoId: 'cat-1' })).toMatchObject({ conteudo: 'custos', hospitalId: 'hospital-1', setorId: 'sector-1', categoriaEquipamentoId: 'cat-1' })
    expect(buildExportBody({ ...base, conteudo: 'custos' })).not.toHaveProperty('categoriaEquipamentoId')
    expect(defaultExportValues(new Date(2026, 10, 12), 'custos').conteudo).toBe('custos')
  })

  it('orçamentos: escolhe a situação e envia sem setor', async () => {
    const user = userEvent.setup()
    render(<ExportBuilder filters={filters} />, { wrapper: TestProviders })
    await chooseOption(user, 'Conteúdo da exportação', 'Orçamentos')
    await chooseOption(user, 'Situação do orçamento', 'Reprovado')
    await user.click(screen.getByRole('button', { name: /CSV/ }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/relatorios/exportacoes', expect.objectContaining({ conteudo: 'orcamentos', formato: 'csv', situacaoOrcamento: 'reprovado', hospitalId: 'hospital-1' })))
    expect(vi.mocked(apiClient.post).mock.calls[0][1]).not.toHaveProperty('setorId')
  })

  it('indicadores de orçamentos: valores e "—" sem dado', () => {
    render(<ReportBudgetIndicators data={{ aguardandoAprovacao: 3, decididosNoPeriodo: 8, horasMediaAteDecisao: 26.5, taxaAprovacaoPercentual: null, valorAprovadoNoPeriodo: 12500 }} />)
    expect(screen.getByRole('group', { name: 'Aguardando aprovação' })).toHaveTextContent('3')
    expect(screen.getByRole('group', { name: 'Tempo médio até a decisão' })).toHaveTextContent('26,5 h')
    expect(screen.getByRole('group', { name: 'Taxa de aprovação' })).toHaveTextContent('—')
    expect(screen.getByRole('group', { name: 'Valor aprovado no período' })).toHaveTextContent(/12\.500,00/)
  })
})
