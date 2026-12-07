import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { StaticRouter } from 'react-router-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ComprasCard } from '@/features/dashboard/panel/ExtraCards'
import { buildExportBody, defaultExportValues, usesSector } from '@/features/dashboard/components/export-builder-model'
import { apiClient } from '@/lib/axios'
import { chooseOption } from '@/test/select-helpers'
import { ConferenciaTabela, NotaFiscalDetailPage } from '@/features/custos/pages/NotaFiscalDetailPage'
import { Route, Routes } from 'react-router-dom'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

const nota = { id: 'n-1', chaveAcesso: '3'.repeat(44), cnpjEmitente: '12345678000195', nomeEmitente: 'Respira', numero: '1234', serie: '1', dataEmissao: '2026-11-20', valorTotal: 640.5, itens: [{ indice: 1, codigo: 'VLV', descricao: 'Válvula', quantidade: 4, unidade: 'un', valorUnitario: 160, valorTotal: 640 }], entradaEstoqueEm: null, criadoEm: '2026-11-20T10:00:00Z' }
const conferencia = {
  requisicaoId: 'req-1', codigo: 'REQ-0001', situacao: 'parcialmente_atendida',
  linhas: [{ itemId: 'item-1', nome: 'Válvula exalatória', unidade: 'un', quantidadePedida: 6, recebidaAgora: 4, recebidaTotal: 4, diferenca: 2 }],
  foraDaRequisicao: [{ itemId: null, nome: 'Gaze', quantidade: 2 }],
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={['/custos/notas/n-1']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{children}</MemoryRouter></QueryClientProvider>
}

describe('Atendimento da requisição pela nota e compras nos indicadores (Story 37.4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
      if (url === '/notas-fiscais/n-1') return { data: nota } as never
      if (url === '/notas-fiscais/n-1/entrada-estoque/sugestoes') return { data: [{ ...nota.itens[0], itemSugeridoId: 'item-1', itemSugeridoNome: 'Válvula exalatória', motivo: 'codigo' }] } as never
      if (url === '/estoque/locais') return { data: [{ id: 'loc-1', nome: 'Almoxarifado', paiId: null, tipo: 'almoxarifado', ativo: true }] } as never
      if (url === '/estoque/itens') return { data: [{ id: 'item-1', nome: 'Válvula exalatória', categoria: 'peca', unidade: 'un', modoControle: 'quantidade', ativo: true }] } as never
      if (url === '/compras/requisicoes') {
        const situacao = (config as { params?: { situacao?: string } } | undefined)?.params?.situacao
        const lista = situacao === 'aprovada' ? [{ id: 'req-1', codigo: 'REQ-0001', situacao: 'aprovada', solicitanteNome: 'Clara', itens: [] }] : []
        return { data: lista, headers: { 'x-total-count': String(lista.length) } } as never
      }
      return { data: [], headers: {} } as never
    })
  })

  it('entrada pela nota escolhendo a requisição mostra a conferência (pedido, nesta nota, diferença e fora da requisição)', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { entradas: 1, conferencia } } as never)
    const user = userEvent.setup()
    render(<Routes><Route path="/custos/notas/:id" element={<NotaFiscalDetailPage />} /></Routes>, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: 'Dar entrada no estoque' }))
    const dialog = screen.getByRole('dialog', { name: 'Dar entrada no estoque' })
    await within(dialog).findByText(/sugerido pelo código/)
    await chooseOption(user, 'Atende a requisição (opcional)', 'REQ-0001 · Clara')
    await chooseOption(user, 'Local da entrada', 'Almoxarifado')
    await user.click(within(dialog).getByRole('button', { name: 'Dar entrada' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notas-fiscais/n-1/entrada-estoque', { localId: 'loc-1', itens: [{ indice: 1, itemId: 'item-1' }], requisicaoId: 'req-1' }))
    const resultado = await screen.findByRole('dialog', { name: 'Conferência da REQ-0001' })
    expect(within(resultado).getByRole('status')).toHaveTextContent('parcialmente atendida')
    expect(within(resultado).getByText('Falta 2')).toBeInTheDocument()
    expect(within(resultado).getByText(/Gaze/)).toBeInTheDocument()
    expect(within(resultado).getByRole('link', { name: 'Abrir a requisição' })).toHaveAttribute('href', '/estoque/requisicoes/req-1')
  })

  it('sem escolher requisição, o pedido não leva requisicaoId e o modal fecha', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { entradas: 1 } } as never)
    const user = userEvent.setup()
    render(<Routes><Route path="/custos/notas/:id" element={<NotaFiscalDetailPage />} /></Routes>, { wrapper: Providers })
    await user.click(await screen.findByRole('button', { name: 'Dar entrada no estoque' }))
    const dialog = screen.getByRole('dialog', { name: 'Dar entrada no estoque' })
    await within(dialog).findByText(/sugerido pelo código/)
    await chooseOption(user, 'Local da entrada', 'Almoxarifado')
    await user.click(within(dialog).getByRole('button', { name: 'Dar entrada' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notas-fiscais/n-1/entrada-estoque', { localId: 'loc-1', itens: [{ indice: 1, itemId: 'item-1' }] }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('conferência completa: requisição atendida, sem diferença', () => {
    render(<StaticRouter location="/"><ConferenciaTabela conferencia={{ ...conferencia, situacao: 'atendida', linhas: [{ ...conferencia.linhas[0], recebidaTotal: 6, diferenca: 0 }], foraDaRequisicao: [] }} /></StaticRouter>)
    expect(screen.getByRole('status')).toHaveTextContent('atendida por completo')
    expect(screen.getByText('Completo')).toBeInTheDocument()
  })

  it('cartão de compras mostra o bloco e some quando o bloco não vem', () => {
    const bloco = { requisicoesAbertas: 3, tempoMedioAteEntradaHoras: 52.5, economia: 186.4, requisicoesComEconomia: 2, gastoPorFornecedor: [{ fornecedorId: 'f1', nome: 'MedTech', valor: 4820.9, notas: 3 }] }
    const query = { data: { compras: bloco }, isPending: false, isError: false, refetch: vi.fn() } as never
    const { container, rerender } = render(<MemoryRouter><ComprasCard query={query} /></MemoryRouter>)
    expect(screen.getByText('Requisições abertas')).toBeInTheDocument()
    expect(screen.getByText(/MedTech/)).toBeInTheDocument()
    expect(screen.getByText('Economia nas cotações')).toBeInTheDocument()
    rerender(<MemoryRouter><ComprasCard query={{ data: {}, isPending: false, isError: false, refetch: vi.fn() } as never} /></MemoryRouter>)
    expect(container).toBeEmptyDOMElement()
  })

  it('exportação de compras leva hospital e situação (no campo situacaoOrcamento), nunca setor', () => {
    const base = { ...defaultExportValues(new Date(2026, 10, 12)), hospitalId: 'hospital-1', setorId: 'sector-1', formato: 'xlsx' as const }
    const body = buildExportBody({ ...base, conteudo: 'compras', situacaoCompra: 'aprovada' })
    expect(body).toMatchObject({ conteudo: 'compras', formato: 'xlsx', hospitalId: 'hospital-1', situacaoOrcamento: 'aprovada' })
    expect(body).not.toHaveProperty('setorId')
    expect(buildExportBody({ ...base, conteudo: 'compras' })).not.toHaveProperty('situacaoOrcamento')
    expect(usesSector('compras')).toBe(false)
  })
})
