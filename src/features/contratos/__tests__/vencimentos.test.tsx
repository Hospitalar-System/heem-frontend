import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { apresentacaoNotificacao } from '@/features/dashboard/components/notification-presentation'
import { buildExportBody, defaultExportValues, usesSector, exportContentLabels } from '@/features/dashboard/components/export-builder-model'
import { ContratosCard } from '@/features/dashboard/panel/ExtraCards'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/axios', () => ({ apiClient: { get } }))

const q = (data: unknown, extra: object = {}) => ({ data, isPending: false, isError: false, refetch: () => undefined, ...extra }) as never

describe('Vencimentos, indicadores e exportação de contratos (Story 38.4)', () => {
  it('o cartão mostra vigentes, vencendo, sem cobertura, custo anual e o custo por hospital, com links filtrados', () => {
    get.mockResolvedValue({ data: [] })
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ContratosCard query={q({ contratos: { vigentes: 4, vencendo: 1, equipamentosSemCobertura: 37, custoAnual: 128400, custoAnualPorHospital: [{ hospitalId: 'h1', hospitalNome: 'Hospital Norte', custoAnual: 44400 }] } })} /></MemoryRouter></QueryClientProvider>)
    expect(screen.getByText('Contratos de manutenção')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Vencendo em 30 dias/ })).toHaveAttribute('href', '/settings/cadastros/contratos?situacao=vencendo')
    expect(screen.getByRole('link', { name: /Equipamentos sem cobertura/ })).toHaveAttribute('href', '/assets?contrato=sem')
    expect(screen.getByText(/128\.400,00/)).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Custo anual por hospital' })).getByText(/Hospital Norte/)).toBeInTheDocument()
  })

  it('mostra os vigentes por tipo pelo total da lista filtrada', async () => {
    get.mockImplementation(async (_path: string, config: { params: { tipo: string } }) => ({ data: [], headers: { 'x-total-count': config.params.tipo === 'terceirizado' ? '5' : '2' } }))
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ContratosCard query={q({ contratos: { vigentes: 7, vencendo: 0, equipamentosSemCobertura: 0, custoAnual: null, custoAnualPorHospital: [] } })} /></MemoryRouter></QueryClientProvider>)
    const lista = await screen.findByRole('list', { name: 'Contratos vigentes por tipo' })
    expect(within(lista).getByRole('listitem', { name: 'Terceirizado: 5' })).toBeInTheDocument()
    expect(within(lista).getByRole('listitem', { name: 'Prestação de serviço: 2' })).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith('/contratos', { params: { tipo: 'terceirizado', situacao: 'vigente', pagina: 0, tamanho: 1 } })
  })

  it('sem o bloco contratos (papel que não é admin), o cartão não aparece', () => {
    const { container } = render(<MemoryRouter><ContratosCard query={q({})} /></MemoryRouter>)
    expect(container).toBeEmptyDOMElement()
  })

  it('exportação: contratos leva período, hospital e a situação do contrato como situacaoOrcamento, sem setor', () => {
    const base = { ...defaultExportValues(new Date(2026, 11, 7)), conteudo: 'contratos' as const, hospitalId: 'h1', setorId: 'setor-1', situacaoContrato: 'vencendo' as const }
    const body = buildExportBody(base) as Record<string, unknown>
    expect(body).toMatchObject({ conteudo: 'contratos', hospitalId: 'h1', situacaoOrcamento: 'vencendo' })
    expect(body.setorId).toBeUndefined()
    expect(body.desde).toBeDefined()
    expect(usesSector('contratos')).toBe(false)
    expect(exportContentLabels.contratos).toBe('Contratos de manutenção')
    expect((buildExportBody({ ...base, situacaoContrato: '' }) as Record<string, unknown>).situacaoOrcamento).toBeUndefined()
  })

  it('a notificação contrato_vencendo tem rótulo próprio', () => {
    expect(apresentacaoNotificacao('contrato_vencendo').label).toBe('Contrato vencendo')
  })
})
