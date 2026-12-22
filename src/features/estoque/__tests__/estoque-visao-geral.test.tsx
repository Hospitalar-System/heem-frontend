import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { handleEstoque } from '@/lib/demo-estoque'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { EstoqueAlertasPage } from '../pages/EstoqueAlertasPage'
import { EstoqueItensPage } from '../pages/EstoqueItensPage'
import { EstoqueRetiradasPage } from '../pages/EstoqueRetiradasPage'
import { EstoqueVisaoGeralPage } from '../pages/EstoqueVisaoGeralPage'
import type { VisaoGeralEstoque } from '../types'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, action, tabs, children }: PropsWithChildren<{ title: string; action?: React.ReactNode; tabs?: React.ReactNode }>) => <main><h1>{title}</h1>{action}{tabs}{children}</main>,
}))

type Params = Record<string, unknown> | undefined

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function renderAt(path: string) {
  return render(<Providers><MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/estoque" element={<EstoqueVisaoGeralPage />} />
    <Route path="/estoque/itens" element={<EstoqueItensPage />} />
    <Route path="/estoque/alertas" element={<EstoqueAlertasPage />} />
    <Route path="/estoque/retiradas" element={<EstoqueRetiradasPage />} />
  </Routes></MemoryRouter></Providers>)
}

const comoAdmin = () => setAuthSession('token', { id: 'user-demo-admin', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
const comoTecnico = () => setAuthSession('token', { id: 'user-demo-tecnico', name: 'Bruno', roles: ['tecnico'], tenantId: 'tenant-1' })

/** A leitura como o técnico a recebe: nenhum valor em reais (o servidor os manda nulos e `comValores: false`). */
function semValores(v: VisaoGeralEstoque): VisaoGeralEstoque {
  return {
    ...v, comValores: false,
    resumo: { ...v.resumo, valorParado: null, itensSemCusto: null },
    saldoPorLocal: v.saldoPorLocal.map((l) => ({ ...l, valor: null })),
    consumo: { ...v.consumo, maisUsados: v.consumo.maisUsados.map((i) => ({ ...i, valor: null })), porSetor: v.consumo.porSetor.map((s) => ({ ...s, valor: null })), porEquipamento: v.consumo.porEquipamento.map((e) => ({ ...e, valor: null })), serieMensal: v.consumo.serieMensal.map((m) => ({ ...m, valor: null })) },
    parados: { ...v.parados, itens: v.parados.itens.map((i) => ({ ...i, valor: null })) },
  }
}

function vazia(): VisaoGeralEstoque {
  const hoje = new Date()
  return {
    desde: hoje.toISOString(), ate: hoje.toISOString(), dias: 30, hospitalId: null, localId: null, comValores: true,
    resumo: { valorParado: null, itensSemCusto: 0, itensAbaixoDoMinimo: 0, lotesVencendo: 0, retiradasPendentes: 0, ultimaContagem: null, saldosNegativos: 0 },
    saldoPorLocal: [],
    consumo: { maisUsados: [], porSetor: [], porEquipamento: [], serieMensal: Array.from({ length: 12 }, (_, n) => ({ mes: new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - (11 - n), 1)).toISOString().slice(0, 10), usos: 0, quantidade: 0, valor: null })) },
    parados: { dias: 90, total: 0, itens: [] },
  }
}

function responder(transformar: (v: VisaoGeralEstoque) => VisaoGeralEstoque | Promise<never> = (v) => v) {
  return async (url: string, config?: { params?: Params }) => {
    if (url === '/estoque/visao-geral') {
      const base = handleEstoque('get', url, {}, config?.params) as VisaoGeralEstoque
      const saida = transformar(base)
      if (saida instanceof Promise) return saida
      return { data: saida }
    }
    return { data: handleEstoque('get', url, {}, config?.params) }
  }
}

describe('Epic 36 web: visão geral do estoque (Story 36.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    vi.mocked(apiClient.get).mockImplementation(responder() as never)
  })
  afterEach(() => { clearAuthSession(); vi.unstubAllGlobals() })

  it('o administrador vê os números, o valor em estoque, as ações rápidas e a sub-navegação com a Visão geral primeiro', async () => {
    comoAdmin()
    renderAt('/estoque')
    expect(await screen.findByRole('link', { name: /Abaixo do mínimo: \d+\. Ver/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Valor em estoque: .*Ver$/ })).toHaveAttribute('href', '/estoque/itens')
    const nav = screen.getByRole('navigation', { name: 'Estoque' })
    expect(within(nav).getAllByRole('link')[0]).toHaveTextContent('Visão geral')
    expect(within(nav).getByRole('link', { name: 'Itens' })).toHaveAttribute('href', '/estoque/itens')
    const acoes = screen.getByRole('group', { name: 'Ações rápidas' })
    expect(within(acoes).getByRole('button', { name: 'Nova entrada' })).toBeInTheDocument()
    expect(within(acoes).getByRole('button', { name: 'Nova retirada' })).toBeInTheDocument()
    expect(within(acoes).getByRole('link', { name: 'Nova contagem' })).toHaveAttribute('href', '/estoque/contagens?nova=1')
    expect(within(acoes).getByRole('link', { name: 'Ir para os alertas' })).toHaveAttribute('href', '/estoque/alertas')
    expect(apiClient.get).toHaveBeenCalledWith('/estoque/visao-geral', { params: { dias: 30 } })
  })

  it('cada número, barra e item leva à tela de origem já filtrada', async () => {
    comoAdmin()
    renderAt('/estoque')
    const abaixo = await screen.findByRole('link', { name: /Abaixo do mínimo: \d+\. Ver/ })
    expect(abaixo).toHaveAttribute('href', '/estoque/itens?abaixoDoMinimo=true')
    expect(screen.getByRole('link', { name: /Lotes vencendo: \d+\. Ver/ })).toHaveAttribute('href', '/estoque/alertas')
    expect(screen.getByRole('link', { name: /Pendentes de devolução: \d+\. Ver/ })).toHaveAttribute('href', '/estoque/retiradas')
    const barras = screen.getByRole('list', { name: 'Saldo por local' })
    const central = within(barras).getByRole('link', { name: /Almoxarifado central/ })
    expect(central.getAttribute('href')).toMatch(/^\/estoque\/itens\?localId=local-demo-central$/)
    const usados = screen.getByRole('list', { name: 'Itens mais usados no período' })
    expect(within(usados).getAllByRole('link')[0].getAttribute('href')).toMatch(/^\/estoque\/itens\/item-demo-/)
  })

  it('o filtro de período e de local vai para a API', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque')
    await screen.findByRole('link', { name: /Abaixo do mínimo/ })
    await user.click(screen.getByRole('combobox', { name: 'Período do consumo' }))
    await user.click(await screen.findByRole('option', { name: 'Últimos 90 dias' }))
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/visao-geral', { params: { dias: 90 } }))
  })

  it('com um local filtrado, os atalhos dos números levam o local junto', async () => {
    comoAdmin()
    const user = userEvent.setup()
    renderAt('/estoque')
    await screen.findByRole('link', { name: /Abaixo do mínimo/ })
    await user.click(screen.getByRole('combobox', { name: 'Filtrar por local' }))
    await user.click(await screen.findByRole('option', { name: 'Almoxarifado central' }))
    expect(await screen.findByRole('link', { name: /Abaixo do mínimo: [0-9]+. Ver/ })).toHaveAttribute('href', '/estoque/itens?abaixoDoMinimo=true&localId=local-demo-central')
    expect(screen.getByRole('link', { name: /^Valor em estoque:/ })).toHaveAttribute('href', '/estoque/itens?localId=local-demo-central')
    expect(screen.getByRole('link', { name: /Lotes vencendo: [0-9]+. Ver/ })).toHaveAttribute('href', '/estoque/alertas?localId=local-demo-central')
    expect(screen.getByRole('link', { name: /Pendentes de devolução: [0-9]+. Ver/ })).toHaveAttribute('href', '/estoque/retiradas?localId=local-demo-central')
    expect(screen.getByRole('link', { name: 'Ir para os alertas' })).toHaveAttribute('href', '/estoque/alertas?localId=local-demo-central')
  })

  it('o técnico vê a mesma tela sem valores em reais e sem as ações de administrador', async () => {
    comoTecnico()
    vi.mocked(apiClient.get).mockImplementation(responder(semValores) as never)
    renderAt('/estoque')
    await screen.findByRole('link', { name: /Abaixo do mínimo/ })
    expect(screen.queryByRole('link', { name: /Valor em estoque/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'Valor em estoque' })).not.toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Itens parados' })).toBeInTheDocument()
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nova entrada' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ir para os alertas' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Nova contagem' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nova retirada' })).toBeInTheDocument()
    // lotes vencendo não é link para o técnico (os alertas são só do administrador)
    expect(screen.getByRole('article', { name: 'Lotes vencendo' })).toBeInTheDocument()
  })

  it('sem dados, cada bloco mostra o seu estado vazio e o valor nunca vira zero', async () => {
    comoAdmin()
    vi.mocked(apiClient.get).mockImplementation(responder(() => vazia()) as never)
    renderAt('/estoque')
    expect(await screen.findByText('Nenhum local com saldo ainda.')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma retirada ou baixa no período.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum setor com uso no período.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum equipamento com uso no período.')).toBeInTheDocument()
    expect(screen.getByText(/Nenhum item parado/)).toBeInTheDocument()
    const valor = screen.getByRole('link', { name: /^Valor em estoque:/ })
    expect(within(valor).getByText('—')).toBeInTheDocument()
    expect(within(valor).queryByText(/R\$\s*0/)).not.toBeInTheDocument()
  })

  it('no celular cada item parado vira um bloco, sem tabela, com saldo, valor e última movimentação', async () => {
    comoAdmin()
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 639px)', media: query, addEventListener: () => {}, removeEventListener: () => {} }))
    renderAt('/estoque')
    const lista = await screen.findByRole('list', { name: 'Itens parados no estoque' })
    expect(screen.queryByRole('table', { name: 'Itens parados no estoque' })).not.toBeInTheDocument()
    expect(within(lista).getByText(/30 un · R\$\s*114,00/)).toBeInTheDocument()
    expect(within(lista).getByText(/3 un · sem custo/)).toBeInTheDocument()
    expect(within(lista).getByText('Nunca movimentado')).toBeInTheDocument()
  })

  it('alertas e retiradas abertos pelo atalho consultam o local e dizem o que está filtrado', async () => {
    comoAdmin()
    const view = renderAt('/estoque/alertas?localId=local-demo-central')
    expect(await screen.findByRole('link', { name: 'Ver todos os locais' })).toHaveAttribute('href', '/estoque/alertas')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/alertas', { params: { localId: 'local-demo-central' } }))
    view.unmount()
    renderAt('/estoque/retiradas?localId=local-demo-central')
    expect(await screen.findByRole('link', { name: 'Ver todos os locais' })).toHaveAttribute('href', '/estoque/retiradas')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/retiradas', { params: { localId: 'local-demo-central', pendentes: true, pagina: 0, tamanho: 25 } }))
  })

  it('demonstração: alertas, retiradas, itens abaixo do mínimo e saldos negativos seguem o local; o item da carga abre', () => {
    const ler = <T,>(path: string, params: Record<string, unknown> = {}) => handleEstoque('get', path, {}, params) as T
    const central = { localId: 'local-demo-central' }
    expect(ler<VisaoGeralEstoque>('/estoque/visao-geral', central).resumo.saldosNegativos).toBe(0)
    expect(ler<VisaoGeralEstoque>('/estoque/visao-geral', { localId: 'local-demo-sl' }).resumo.saldosNegativos).toBeGreaterThan(0)
    for (const local of ['local-demo-central', 'local-demo-sl', 'local-demo-van']) {
      const resumo = ler<VisaoGeralEstoque>('/estoque/visao-geral', { localId: local }).resumo
      const alertas = ler<{ tipo: string }[]>('/estoque/alertas', { localId: local })
      expect(alertas.filter((a) => a.tipo === 'vencimento')).toHaveLength(resumo.lotesVencendo)
      expect(alertas.filter((a) => a.tipo === 'minimo')).toHaveLength(resumo.itensAbaixoDoMinimo)
      expect(ler<unknown[]>('/estoque/itens', { localId: local, abaixoDoMinimo: true, ativo: true })).toHaveLength(resumo.itensAbaixoDoMinimo)
      const pendentes = ler<{ localOrigemId: string }[]>('/estoque/retiradas', { localId: local, pendentes: true })
      expect(pendentes).toHaveLength(resumo.retiradasPendentes)
    }
    expect(ler<{ nome: string }>('/estoque/itens/item-demo-carga').nome).toBe('Manguito de pressão infantil')
    expect(ler<{ quantidade: number }[]>('/estoque/saldos', { itemId: 'item-demo-carga' }).map((s) => s.quantidade)).toEqual([4])
  })

  it('demonstração: o filtro de local vale para a série, o consumo por equipamento e os parados', () => {
    const ler = (localId?: string) => handleEstoque('get', '/estoque/visao-geral', {}, { dias: 30, ...(localId ? { localId } : {}) }) as VisaoGeralEstoque
    const usosNaSerie = (v: VisaoGeralEstoque) => v.consumo.serieMensal.reduce((t, m) => t + m.usos, 0)
    const central = ler('local-demo-central')
    expect(central.consumo.maisUsados).toEqual([])
    expect(usosNaSerie(central)).toBe(0)
    expect(central.consumo.porSetor).toEqual([])
    expect(central.consumo.porEquipamento).toEqual([])
    expect(central.parados.total).toBe(3)
    expect(ler('local-demo-van').parados.total).toBe(0)
    expect(usosNaSerie(ler())).toBeGreaterThan(0)
  })

  it('com a leitura fora do ar, os blocos mostram o erro e tentam de novo', async () => {
    comoAdmin()
    const user = userEvent.setup()
    vi.mocked(apiClient.get).mockImplementation((async (url: string, config?: { params?: Params }) => {
      if (url === '/estoque/visao-geral') throw new Error('falhou')
      return { data: handleEstoque('get', url, {}, config?.params) }
    }) as never)
    renderAt('/estoque')
    const alertas = await screen.findAllByRole('alert')
    expect(alertas.length).toBeGreaterThanOrEqual(4)
    // sem resposta, o administrador continua com o cartão dele, não com o do técnico
    expect(screen.getByRole('article', { name: 'Valor em estoque' })).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'Itens parados' })).not.toBeInTheDocument()
    expect(screen.getAllByText('Não foi possível carregar este bloco.').length).toBeGreaterThanOrEqual(4)
    vi.mocked(apiClient.get).mockImplementation(responder() as never)
    await user.click(screen.getAllByRole('button', { name: 'Tentar novamente' })[0])
    expect(await screen.findByRole('link', { name: /Abaixo do mínimo: \d+\. Ver/ })).toBeInTheDocument()
  })

  it('a lista de itens abre já filtrada pelo local e pelo "abaixo do mínimo" vindos da visão geral', async () => {
    comoAdmin()
    renderAt('/estoque/itens?localId=local-demo-sl&abaixoDoMinimo=true')
    await screen.findByRole('table', { name: 'Itens do estoque' })
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/estoque/itens', { params: { ativo: true, localId: 'local-demo-sl', abaixoDoMinimo: true, pagina: 0, tamanho: 25 } }))
    expect(screen.getByRole('checkbox', { name: 'Abaixo do mínimo' })).toBeChecked()
  })
})
