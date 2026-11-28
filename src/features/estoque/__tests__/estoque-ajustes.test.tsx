import { QueryClient, QueryClientProvider, type UseQueryResult } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataTable } from '@/components/ui/DataTable'
import { apiClient } from '@/lib/axios'
import { formatDiferenca, formatQtd } from '../api/estoque'
import { MovimentacoesTabela } from '../components/MovimentacoesTabela'
import type { LocalEstoque, MovimentacaoEstoque } from '../types'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn() } }))

function comCelular(mobile: boolean) {
  Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: (q: string) => ({ matches: mobile && q.includes('max-width'), addEventListener: () => {}, removeEventListener: () => {} }) })
}

describe('ajustes do Epic 30 web (revisão da Gislene)', () => {
  afterEach(() => { Reflect.deleteProperty(window, 'matchMedia') })

  it('sinal de menos tipográfico (−) nos saldos e nas diferenças', () => {
    expect(formatQtd(-1)).toBe('−1')
    expect(formatDiferenca(-2)).toBe('−2')
    expect(formatDiferenca(3)).toBe('+3')
    expect(formatQtd(1.5)).toBe('1,5')
  })

  it('abaixo de sm a tabela vira cards empilhados, com o menu de ações; acima, a tabela', () => {
    const props = { label: 'Lista', columns: [{ key: 'n', header: 'Nome', cell: (r: { id: string }) => r.id }], rows: [{ id: 'a' }], getRowId: (r: { id: string }) => r.id, rowLabel: (r: { id: string }) => r.id, rowActions: () => [{ label: 'Editar', onSelect: () => {} }], mobileCard: (r: { id: string }) => <span>card {r.id}</span> }
    comCelular(true)
    const { unmount } = render(<MemoryRouter><DataTable {...props} /></MemoryRouter>)
    const lista = screen.getByRole('list', { name: 'Lista' })
    expect(within(lista).getByText('card a')).toBeInTheDocument()
    expect(within(lista).getByRole('button', { name: /Ações de a/ })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    unmount()
    comCelular(false)
    render(<MemoryRouter><DataTable {...props} /></MemoryRouter>)
    expect(screen.getByRole('table', { name: 'Lista' })).toBeInTheDocument()
  })

  it('"De / para" pelo tipo: entrada "Para X", retirada "X → quem retirou", só a transferência "origem → destino"; quantidade com a unidade abreviada', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [{ id: 'u1', nome: 'Rafael Costa', role: 'tecnico', ativo: true }] } as never)
    const locais = new Map<string, LocalEstoque>([['a', { id: 'a', nome: 'Almoxarifado', tipo: 'almoxarifado', hospitalId: null, setorId: null, paiId: null, ativo: true }], ['b', { id: 'b', nome: 'UTI', tipo: 'setor', hospitalId: null, setorId: null, paiId: null, ativo: true }]])
    const base = { itemId: 'i', unidadeId: null, quantidade: 2, localOrigemId: null, localDestinoId: null, valorUnitario: null, fornecedor: null, notaFiscal: null, lote: null, validade: null, motivo: null, autorId: 'u1', ocorridoEm: '2026-11-28T10:00:00Z' }
    const movs: MovimentacaoEstoque[] = [
      { ...base, id: '1', tipo: 'entrada', localDestinoId: 'a' },
      { ...base, id: '2', tipo: 'retirada', localOrigemId: 'a', chamadoId: 'c1', finalidade: 'chamado' },
      { ...base, id: '3', tipo: 'transferencia', localOrigemId: 'a', localDestinoId: 'b', unidadeId: 'x', quantidade: 1 },
    ]
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter><MovimentacoesTabela query={{ data: movs, isLoading: false, isError: false } as unknown as UseQueryResult<MovimentacaoEstoque[]>} itens={[{ id: 'i', nome: 'Luva', categoria: 'insumo', unidade: 'cx', modoControle: 'quantidade', codigoInterno: null, fabricante: null, modelo: null, fornecedorHabitual: null, estoqueMinimo: null, voltaAoEstoque: false, ativo: true }]} locais={locais} empty={{ icon: null, title: '', description: '' }} /></MemoryRouter></QueryClientProvider>)
    const linhas = screen.getAllByRole('row').slice(1)
    expect(linhas[0]).toHaveTextContent('Para Almoxarifado')
    expect(await within(linhas[1]).findByText('Almoxarifado → Rafael Costa')).toBeInTheDocument()
    expect(within(linhas[1]).getByRole('link', { name: 'Chamado' })).toHaveAttribute('href', '/tickets/c1')
    expect(linhas[2]).toHaveTextContent('Almoxarifado → UTI')
    expect(linhas[2]).toHaveTextContent('1 cx')
  })
})
