import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { chooseOption } from '@/test/select-helpers'
import { CustosPage } from '../pages/CustosPage'
import { NotaFiscalDetailPage } from '../pages/NotaFiscalDetailPage'
import { NotasFiscaisPage } from '../pages/NotasFiscaisPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

const custos = {
  custoPeriodo: 1410.5, equipamentosComCusto: 2, custoMedioPorEquipamento: 705.25, acimaDoLimite: 1, razaoLimite: 0.5,
  maisCaros: [{ equipamentoId: 'eq-2', codigo: 'EQ-1002', nome: 'Ventilador', setorNome: 'CC', valor: 960.5, valorAquisicao: 1200, razao: 0.8 }, { equipamentoId: 'eq-1', codigo: 'EQ-1001', nome: 'Monitor', setorNome: 'UTI', valor: 450, valorAquisicao: null, razao: null }],
  acimaDoLimiteLista: [{ equipamentoId: 'eq-2', codigo: 'EQ-1002', nome: 'Ventilador', setorNome: 'CC', valor: 960.5, valorAquisicao: 1200, razao: 0.8 }],
}
const nota = { id: 'n-1', chaveAcesso: '3'.repeat(44), cnpjEmitente: '12345678000195', nomeEmitente: 'Respira', numero: '1234', serie: '1', dataEmissao: '2026-11-20', valorTotal: 1281, itens: [{ indice: 1, codigo: 'VLV', descricao: 'Válvula', quantidade: 2, unidade: 'un', valorUnitario: 320.25, valorTotal: 640.5 }, { indice: 2, codigo: 'FLT', descricao: 'Filtro', quantidade: 10, unidade: 'un', valorUnitario: 64.05, valorTotal: 640.5 }], entradaEstoqueEm: null, criadoEm: '2026-11-20T10:00:00Z' }

function renderAt(path: string) {
  function Providers({ children }: PropsWithChildren) {
    const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    return <QueryClientProvider client={client}><MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{children}</MemoryRouter></QueryClientProvider>
  }
  return render(<Routes>
    <Route path="/custos" element={<CustosPage />} />
    <Route path="/custos/notas" element={<NotasFiscaisPage />} />
    <Route path="/custos/notas/:id" element={<NotaFiscalDetailPage />} />
  </Routes>, { wrapper: Providers })
}

describe('menu Custos (Stories 32.4 a 32.6)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/relatorios/indicadores') return { data: { custos } } as never
      if (url === '/custos/configuracao') return { data: { razaoLimite: 0.5 } } as never
      if (url === '/notas-fiscais') return { data: [nota], headers: { 'x-total-count': '1' } } as never
      if (url === '/notas-fiscais/n-1') return { data: { ...nota, xmlUrl: 'https://x/nota.xml' } } as never
      if (url === '/notas-fiscais/n-1/entrada-estoque/sugestoes') return { data: [{ ...nota.itens[0], itemSugeridoId: 'item-1', itemSugeridoNome: 'Válvula exalatória', motivo: 'codigo' }, { ...nota.itens[1], itemSugeridoId: null }] } as never
      if (url === '/estoque/locais') return { data: [{ id: 'loc-1', nome: 'Almoxarifado', paiId: null, tipo: 'almoxarifado', ativo: true }] } as never
      if (url === '/estoque/itens') return { data: [{ id: 'item-1', nome: 'Válvula exalatória', categoria: 'peca', unidade: 'un', modoControle: 'quantidade', ativo: true }, { id: 'item-2', nome: 'Monitor reserva', categoria: 'equipamento_reserva', unidade: 'un', modoControle: 'identificado', ativo: true }] } as never
      return { data: [], headers: {} } as never
    })
  })

  it('visão geral: indicadores, links para a aba Custos do equipamento e o limite em percentual', async () => {
    vi.mocked(apiClient.put).mockResolvedValue({ data: { razaoLimite: 0.75 } } as never)
    const user = userEvent.setup()
    renderAt('/custos')
    expect(await screen.findByRole('group', { name: 'Custo no período' })).toHaveTextContent(/1\.410,50/)
    expect(screen.getByRole('group', { name: 'Acima do limite' })).toHaveTextContent('1')
    const acima = screen.getByRole('list', { name: /Acima do limite/ })
    expect(within(acima).getByRole('link')).toHaveAttribute('href', '/assets/eq-2?aba=custos')
    expect(within(acima).getByText('80% da aquisição')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Conteúdo da exportação' })).toHaveTextContent('Custos de manutenção')

    const limite = await screen.findByRole('textbox', { name: 'Limite em percentual' })
    await waitFor(() => expect(limite).toHaveValue('50'))
    await user.clear(limite)
    await user.type(limite, '75')
    await user.click(screen.getByRole('button', { name: 'Salvar limite' }))
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/custos/configuracao', { razaoLimite: 0.75 }))
  })

  it('registra a nota pelo XML: lê os campos e envia só dígitos', async () => {
    vi.mocked(apiClient.post).mockImplementation(async (url) => {
      if (url === '/notas-fiscais/upload-url') return { data: { url: 'demo://notas', chave: 'k/nota.xml' } } as never
      if (url === '/notas-fiscais/ler-xml') return { data: { chaveAcesso: nota.chaveAcesso, cnpjEmitente: nota.cnpjEmitente, nomeEmitente: 'Respira', numero: '1234', serie: '1', dataEmissao: '2026-11-20', valorTotal: 1281, itens: nota.itens } } as never
      return { data: nota } as never
    })
    const user = userEvent.setup()
    renderAt('/custos/notas')
    expect(await screen.findByText('NF-e 1234/1')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Registrar nota' }))
    const dialog = screen.getByRole('dialog', { name: 'Registrar nota fiscal' })
    await user.upload(within(dialog).getByLabelText('XML da NF-e'), new File(['<nfe/>'], 'nota.xml', { type: 'text/xml' }))
    expect(await within(dialog).findByText(/XML lido: 2 itens/)).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Valor total (R$)')).toHaveValue('1281,00')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notas-fiscais', expect.objectContaining({ chaveAcesso: nota.chaveAcesso, cnpjEmitente: '12345678000195', valorTotal: 1281, xmlChave: 'k/nota.xml', pdfChave: null })))
  })

  it('entrada no estoque: item sugerido, item novo e só itens por quantidade', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { entradas: 2 } } as never)
    const user = userEvent.setup()
    renderAt('/custos/notas/n-1')
    expect(await screen.findByRole('link', { name: 'Baixar XML' })).toHaveAttribute('href', 'https://x/nota.xml')
    await user.click(screen.getByRole('button', { name: 'Dar entrada no estoque' }))
    const dialog = screen.getByRole('dialog', { name: 'Dar entrada no estoque' })
    await within(dialog).findByText(/sugerido pelo código/)
    expect(within(dialog).getByRole('combobox', { name: 'Item do estoque para Válvula' })).toHaveTextContent('Válvula exalatória (sugerido)')
    expect(within(dialog).getByRole('combobox', { name: 'Item do estoque para Filtro' })).toHaveTextContent('Cadastrar item novo')
    expect(within(dialog).getByLabelText('Nome do item novo 2')).toHaveValue('Filtro')
    await chooseOption(user, 'Local da entrada', 'Almoxarifado')
    await user.click(within(dialog).getByRole('button', { name: 'Dar entrada' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/notas-fiscais/n-1/entrada-estoque', { localId: 'loc-1', itens: [{ indice: 1, itemId: 'item-1' }, { indice: 2, novoNome: 'Filtro', novaCategoria: 'peca', novaUnidade: 'un' }] }))
  })
})
