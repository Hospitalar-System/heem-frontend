import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { ReportsPage } from '../pages/ReportsPage'
import { RelatoriosPage } from '../pages/RelatoriosPage'
import { chooseOption } from '@/test/select-helpers'
import { chooseDate } from '@/test/date-helpers'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname}{location.search}</output>
}

function TestProviders({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={[`/reports/indicadores${aba ? `/${aba}` : ''}`]}><Routes><Route path="/reports/indicadores/:tema?" element={children} /></Routes><LocationProbe /></MemoryRouter></QueryClientProvider>
}

/** Slug da aba aberta no próximo render; vazio é a Visão geral. */
let aba = ''

const preventiva = { atrasadas: 2, concluidasNoPrazo: 19, concluidasForaDoPrazo: 3, percentualNoPrazo: 86.4, canceladas: 1 }
const indicatorsFixture = {
  mtbfHoras: 286, mttaHoras: 2.4, triagemHoras: 3.7, mttrHoras: 8.1, esperaPecaHoras: 12.5, slaAtendimentoPct: 91.3, slaResolucaoPct: 84.7,
  disponibilidadePercentual: 97.4, qtdOtsPreventivas: 23, qtdOtsCorretivas: 8, severidadesConsideradas: ['ALTA', 'CRITICA'], preventiva,
  grupos: [
    { grupoId: 'hospital-1', grupoNome: 'Santa Casa', mtbfHoras: 300, mttaHoras: 1.1, triagemHoras: null, mttrHoras: 6.6, esperaPecaHoras: null, slaAtendimentoPct: 95, slaResolucaoPct: 90, disponibilidadePercentual: 99, qtdOtsPreventivas: 15, qtdOtsCorretivas: 5, preventiva },
    { grupoId: 'hospital-2', grupoNome: 'Clínica Norte', mtbfHoras: null, mttaHoras: null, triagemHoras: null, mttrHoras: null, esperaPecaHoras: null, slaAtendimentoPct: null, slaResolucaoPct: null, disponibilidadePercentual: 100, qtdOtsPreventivas: 0, qtdOtsCorretivas: 0, preventiva },
  ],
}
const backlogFixture = {
  porSeveridade: [
    { severidade: 'BAIXA', ate24h: 1, de1a3Dias: 0, maisDe3Dias: 0, total: 1 },
    { severidade: 'MEDIA', ate24h: 0, de1a3Dias: 0, maisDe3Dias: 0, total: 0 },
    { severidade: 'ALTA', ate24h: 2, de1a3Dias: 3, maisDe3Dias: 4, total: 9 },
    { severidade: 'CRITICA', ate24h: 0, de1a3Dias: 1, maisDe3Dias: 0, total: 1 },
  ],
  total: 11,
}
const topFixture = [
  { equipamentoId: 'eq-1', codigo: 'EQ-1', nome: 'Ventilador', qtdChamados: 3, mtbfHoras: 120.5 },
  { equipamentoId: 'eq-2', codigo: 'EQ-2', nome: 'Monitor', qtdChamados: 7, mtbfHoras: null },
  { equipamentoId: 'eq-3', codigo: null, nome: null, qtdChamados: 5, mtbfHoras: 48 },
]

const qualityFixture = {
  janelaDias: 45, aptos: 10, comChamado: 2, percentual: 20,
  tecnicos: [
    { tecnicoId: 't-1', nome: 'Rafael Costa', aptos: 6, comChamado: 2, percentual: 33.3 },
    { tecnicoId: 't-2', nome: 'Juliana Prado', aptos: 4, comChamado: 0, percentual: 0 },
  ],
  casos: [{ tecnicoId: 't-1', tecnicoNome: 'Rafael Costa', equipamentoCodigo: 'EQ-9', equipamentoNome: 'Bomba de infusão', aptoEm: '2026-11-03T13:00:00Z', chamadoCodigo: 'CH-2026-0042', chamadoAbertoEm: '2026-11-04T13:00:00Z', diasDepois: 1 }],
  casosTruncados: true,
}

function rowNames(table: HTMLElement) {
  return within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('rowheader')[0].textContent)
}

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    aba = ''
    clearAuthSession()
    setAuthSession('token', { id: 'user-1', name: 'Ana', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/hospitais') return { data: [{ id: 'hospital-1', nome: 'Santa Casa', cnpj: '' }] } as never
      if (url === '/hospitais/hospital-1/setores') return { data: [{ id: 'sector-1', hospitalId: 'hospital-1', codigo: 'ST-1', nome: 'UTI Adulto' }] } as never
      if (url === '/relatorios/indicadores') return { data: indicatorsFixture } as never
      if (url === '/relatorios/backlog') return { data: backlogFixture } as never
      if (url === '/relatorios/qualidade-analise') return { data: qualityFixture } as never
      if (url === '/relatorios/top-equipamentos') return { data: topFixture } as never
      if (url === '/relatorios/conformidade') return { data: [{ nivelRisco: 'CRITICO', percentualConforme: 94, totalMedicoes: 16 }] } as never
      if (url === '/relatorios/exportacoes/export-1') return { data: { id: 'export-1', status: 'concluido', urlDownload: 'https://storage.test/export.pdf' } } as never
      if (url === '/relatorios/exportacoes/export-xlsx') return { data: { id: 'export-xlsx', status: 'concluido', urlDownload: 'https://storage.test/export.xlsx' } } as never
      return { data: [] } as never
    })
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'export-1', status: 'pendente', urlDownload: null } } as never)
  })

  it('nenhum indicador some (39.3): cada valor das leituras aparece na aba do seu tema', async () => {
    const cartao = (nome: string) => within(screen.getByRole('region', { name: 'Indicadores do período' })).getByRole('article', { name: nome })
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    const temas = within(screen.getByRole('navigation', { name: 'Temas dos indicadores' }))
    expect(temas.getAllByRole('link').map((link) => link.textContent)).toEqual(['Visão geral', 'Chamados', 'Preventivas e OTs', 'Equipamentos', 'Estoque e compras', 'Custos e contratos', 'Equipe'])
    expect(await screen.findByRole('link', { name: 'Ver Chamados' })).toHaveAttribute('href', '/reports/indicadores/chamados')

    await user.click(temas.getByRole('link', { name: 'Chamados' }))
    expect(cartao('MTTA — tempo médio de atendimento')).toHaveTextContent('2,4 h')
    expect(cartao('MTTR — tempo médio de resolução')).toHaveTextContent('8,1 h')
    expect(cartao('Tempo de triagem')).toHaveTextContent('3,7 h')
    expect(cartao('Espera de peça')).toHaveTextContent('12,5 h')
    expect(cartao('SLA de atendimento cumprido')).toHaveTextContent('91,3%')
    expect(cartao('SLA de resolução cumprido')).toHaveTextContent('84,7%')
    expect(await screen.findByLabelText('Total do backlog')).toHaveTextContent('11')

    await user.click(temas.getByRole('link', { name: 'Equipamentos' }))
    expect(cartao('MTBF médio')).toHaveTextContent('286 h')
    expect(cartao('Disponibilidade média')).toHaveTextContent('97,4%')
    expect(await screen.findByText('94%')).toBeInTheDocument()

    await user.click(temas.getByRole('link', { name: 'Preventivas e OTs' }))
    expect(screen.getByRole('region', { name: 'Ordens de trabalho no período' })).toHaveTextContent('23')
    expect(screen.queryByRole('table', { name: 'Indicadores por hospital' })).not.toBeInTheDocument()

    await user.click(temas.getByRole('link', { name: 'Visão geral' }))
    expect(screen.getByRole('table', { name: 'Indicadores por hospital' })).toHaveTextContent('Santa Casa')

    await user.click(temas.getByRole('link', { name: 'Equipe' }))
    expect(await screen.findByRole('region', { name: 'Qualidade da análise' })).toBeInTheDocument()
  })

  it('filtro que não se aplica à aba não aparece, e o setor volta ao retornar (39.3)', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    await chooseOption(user, 'Hospital', 'Santa Casa')
    await chooseOption(user, 'Setor', 'UTI Adulto')
    expect(screen.queryByRole('combobox', { name: 'Agrupar por' })).not.toBeInTheDocument()
    const temas = within(screen.getByRole('navigation', { name: 'Temas dos indicadores' }))
    await user.click(temas.getByRole('link', { name: 'Custos e contratos' }))
    expect(screen.queryByRole('combobox', { name: 'Setor' })).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Hospital' })).toHaveTextContent('Santa Casa')
    await user.click(temas.getByRole('link', { name: 'Chamados' }))
    expect(screen.getByRole('combobox', { name: 'Setor' })).toHaveTextContent('UTI Adulto')
  })

  it.each([
    ['preventivas-ots', { tema: 'preventivas_ots' }],
    ['custos-contratos', { tema: 'custos_contratos' }],
    ['', { tema: 'visao_geral', agrupar: 'hospital' }],
  ])('Exportar da aba "%s" pede o relatório de indicadores do tema (39.3)', async (slug, esperado) => {
    aba = slug
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    await user.click(screen.getByRole('button', { name: 'Exportar Excel' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/relatorios/exportacoes', expect.objectContaining({ conteudo: 'indicadores', formato: 'xlsx', ...esperado })))
    const body = vi.mocked(apiClient.post).mock.calls[0][1] as Record<string, unknown>
    expect('agrupar' in body).toBe('agrupar' in esperado)
    expect(body).not.toHaveProperty('setorId')
  })

  it('pede o período do relatório em limites de dia do fuso do sistema (início 03:00 UTC, fim 02:59:59.999 UTC do dia seguinte)', async () => {
    aba = 'chamados'
    render(<ReportsPage />, { wrapper: TestProviders })
    await screen.findByText('2,4 h')
    const params = vi.mocked(apiClient.get).mock.calls.find(([url]) => url === '/relatorios/top-equipamentos')?.[1]?.params as { desde: string; ate: string }
    expect(params.desde).toMatch(/^\d{4}-\d{2}-01T03:00:00\.000Z$/)
    expect(params.ate).toMatch(/^\d{4}-\d{2}-\d{2}T02:59:59\.999Z$/)
  })

  it('pede os indicadores com agrupar=hospital e não usa campos deprecated', async () => {
    render(<ReportsPage />, { wrapper: TestProviders })
    await screen.findByText('2,4 h')
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/indicadores', { params: expect.objectContaining({ agrupar: 'hospital', desde: expect.any(String), ate: expect.any(String) }) })
    expect(screen.queryByText('Tempo médio de atendimento')).not.toBeInTheDocument()
  })

  it('duas abas (39.1): os indicadores não têm gerador e a aba Relatórios é o catálogo', async () => {
    const view = render(<ReportsPage />, { wrapper: TestProviders })
    await screen.findByText('2,4 h')
    expect(within(screen.getByRole('navigation', { name: 'Relatórios e indicadores' })).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/reports/relatorios', '/reports/indicadores'])
    expect(screen.queryByRole('combobox', { name: 'Conteúdo da exportação' })).not.toBeInTheDocument()
    view.unmount()
    render(<RelatoriosPage />, { wrapper: TestProviders })
    expect(screen.getByRole('link', { name: /Ordens de trabalho/ })).toHaveAttribute('href', '/reports/relatorios/ordens_trabalho')
  })

  it('explica MTTA, MTTR e MTBF e mostra as severidades da disponibilidade', async () => {
    aba = ''
    render(<ReportsPage />, { wrapper: TestProviders })
    const legend = within(await screen.findByRole('region', { name: 'Legenda dos indicadores' }))
    expect(legend.getByText(/da abertura do chamado até a primeira resposta/)).toBeInTheDocument()
    expect(legend.getByText(/até o chamado ser resolvido/)).toBeInTheDocument()
    expect(legend.getByText(/intervalo médio entre aberturas de chamados do mesmo equipamento/)).toBeInTheDocument()
    expect(legend.getByText(/Severidades consideradas na disponibilidade: Alta e Crítica/)).toBeInTheDocument()
  })

  it('conformidade mostra os níveis de risco com rótulo e acento (Alto, Médio, Baixo)', async () => {
    aba = 'equipamentos'
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/relatorios/conformidade') return { data: [{ nivelRisco: 'ALTO', percentualConforme: 90, totalMedicoes: 5 }, { nivelRisco: 'MEDIO', percentualConforme: null, totalMedicoes: 0 }, { nivelRisco: 'BAIXO', percentualConforme: null, totalMedicoes: 0 }] } as never
      if (url === '/relatorios/indicadores') return { data: indicatorsFixture } as never
      if (url === '/relatorios/backlog') return { data: backlogFixture } as never
      if (url === '/relatorios/qualidade-analise') return { data: qualityFixture } as never
      if (url === '/relatorios/top-equipamentos') return { data: topFixture } as never
      return { data: [] } as never
    })
    render(<ReportsPage />, { wrapper: TestProviders })
    expect(await screen.findByText('Médio')).toBeInTheDocument()
    expect(screen.getByText('Alto')).toBeInTheDocument()
    expect(screen.getByText('Baixo')).toBeInTheDocument()
    expect(screen.queryByText('MEDIO')).not.toBeInTheDocument()
  })

  it('mostra os KPIs de preventiva', async () => {
    aba = 'preventivas-ots'
    render(<ReportsPage />, { wrapper: TestProviders })
    const section = within(await screen.findByRole('region', { name: 'Ordens de trabalho no período' }))
    expect(section.getByRole('group', { name: 'Preventivas atrasadas' })).toHaveTextContent('2')
    expect(section.getByRole('group', { name: 'Concluídas no prazo' })).toHaveTextContent('19')
    expect(section.getByRole('group', { name: 'Preventivas no prazo' })).toHaveTextContent('86,4%')
  })

  it('mostra a tabela agrupada com traços para valores sem dado e troca para setor', async () => {
    aba = ''
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    const table = await screen.findByRole('table', { name: 'Indicadores por hospital' })
    const north = within(table).getByRole('row', { name: /Clínica Norte/ })
    expect(within(north).getAllByText('—').length).toBeGreaterThanOrEqual(5)
    expect(within(within(table).getByRole('row', { name: /Santa Casa/ })).getByText('6,6 h')).toBeInTheDocument()
    await chooseOption(user, 'Agrupar por', 'Setor')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/relatorios/indicadores', { params: expect.objectContaining({ agrupar: 'setor' }) }))
  })

  it('renderiza o backlog por severidade e faixa de idade e ordena pelas colunas', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    const table = await screen.findByRole('table', { name: /Backlog de chamados/ })
    expect(screen.getByLabelText('Total do backlog')).toHaveTextContent('11')
    expect(rowNames(table)).toEqual(['Crítica', 'Alta', 'Média', 'Baixa'])
    await user.click(within(table).getByRole('button', { name: 'Mais de 3 dias' }))
    expect(rowNames(table)[0]).toBe('Alta')
    expect(within(table).getByRole('columnheader', { name: 'Mais de 3 dias' })).toHaveAttribute('aria-sort', 'descending')
  })

  it('cada linha e célula do backlog é um link para a lista de chamados já filtrada, mantendo hospital e setor', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    const table = await screen.findByRole('table', { name: /Backlog de chamados/ })
    const critical = within(table).getByRole('row', { name: /Crítica/ })
    const links = within(critical).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/tickets?situacao=pendentes&severidade=CRITICA',
      '/tickets?situacao=pendentes&severidade=CRITICA&idade=de1a3dias',
      '/tickets?situacao=pendentes&severidade=CRITICA',
    ])
    // células com 0 não são links
    expect(within(critical).getAllByText('0', { selector: 'span' })).toHaveLength(2)
    await chooseOption(user, 'Hospital', 'Santa Casa')
    await chooseOption(user, 'Setor', 'UTI Adulto')
    await waitFor(() => expect(within(screen.getByRole('table', { name: /Backlog de chamados/ })).getAllByRole('link')[0].getAttribute('href'))
      .toContain('hospitalId=hospital-1&setorId=sector-1'))
  })

  it('backlog: só células com chamados ganham cor por faixa (verde, amarelo, vermelho) e o rótulo da faixa fica acessível', async () => {
    aba = 'chamados'
    render(<ReportsPage />, { wrapper: TestProviders })
    const table = await screen.findByRole('table', { name: /Backlog de chamados/ })
    const alta = within(table).getByRole('row', { name: /Alta/ })
    const [ate24, de1a3, maisDe3] = within(alta).getAllByRole('cell')
    expect(ate24.className).toContain('text-primary')
    expect(de1a3.className).toContain('--warning')
    expect(maisDe3.className).toContain('--danger-text')
    expect(de1a3).toHaveAttribute('title', 'Faixa 1 a 3 dias')
    // zero fica neutro, sem título de faixa
    const critical = within(table).getByRole('row', { name: /Crítica/ })
    const [zero24] = within(critical).getAllByRole('cell')
    expect(zero24.className).toContain('text-text-secondary')
    expect(zero24).not.toHaveAttribute('title')
  })

  it('top de equipamentos: o nome é um link que leva aos chamados do equipamento no período do relatório', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    const table = await screen.findByRole('table', { name: 'Equipamentos com mais chamados no período' })
    const link = within(table).getByRole('link', { name: 'Ventilador, EQ-1, 3 chamados' })
    expect(within(table).getAllByRole('link')).toHaveLength(3)
    expect(link.getAttribute('href')).toMatch(/^\/tickets\?equipamentoId=eq-1&abertoDe=\d{4}-\d{2}-01&abertoAte=\d{4}-\d{2}-\d{2}$/)
    await user.click(link)
    expect(screen.getByTestId('location').textContent).toMatch(/^\/tickets\?equipamentoId=eq-1&abertoDe=\d{4}-\d{2}-01&abertoAte=/)
  })

  it('renderiza o top de equipamentos, ordena e trata equipamento excluído e MTBF nulo', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    const table = await screen.findByRole('table', { name: 'Equipamentos com mais chamados no período' })
    expect(rowNames(table).map((name) => name?.replace(/EQ-\d/, ''))).toEqual(['Monitor', 'Equipamento excluído', 'Ventilador'])
    expect(within(table).getByText('120,5 h')).toBeInTheDocument()
    await user.click(within(table).getByRole('button', { name: 'MTBF' }))
    // MTBF nulo (Monitor) fica no fim em qualquer direção.
    expect(rowNames(table)[2]).toMatch(/^Monitor/)
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/top-equipamentos', { params: expect.objectContaining({ n: 10, desde: expect.any(String) }) })
  })

  it('envia hospital e setor ao backlog (sem período) e ao top de equipamentos', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    await screen.findByText('2,4 h')
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/backlog', { params: {} })
    await chooseOption(user, 'Hospital', 'Santa Casa')
    await chooseOption(user, 'Setor', 'UTI Adulto')
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/relatorios/backlog', { params: { hospitalId: 'hospital-1', setorId: 'sector-1' } }))
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/relatorios/top-equipamentos', { params: expect.objectContaining({ hospitalId: 'hospital-1', setorId: 'sector-1', n: 10 }) }))
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/indicadores', { params: expect.objectContaining({ hospitalId: 'hospital-1', setorId: 'sector-1', agrupar: 'hospital' }) })
  })

  it('mostra estados vazios para backlog e top sem dados, sem erro', async () => {
    aba = 'chamados'
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/relatorios/indicadores') return { data: { ...indicatorsFixture, grupos: [] } } as never
      if (url === '/relatorios/backlog') return { data: { porSeveridade: [], total: 0 } } as never
      if (url === '/relatorios/top-equipamentos') return { data: [] } as never
      return { data: [] } as never
    })
    render(<ReportsPage />, { wrapper: TestProviders })
    expect(await screen.findByText('Nenhum chamado em aberto para os filtros selecionados.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum chamado aberto no período para os filtros selecionados.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('mostra skeletons enquanto backlog e top carregam', async () => {
    aba = 'chamados'
    vi.mocked(apiClient.get).mockImplementation((url) => {
      if (url === '/relatorios/backlog' || url === '/relatorios/top-equipamentos') return new Promise(() => {}) as never
      return Promise.resolve({ data: url === '/relatorios/indicadores' ? indicatorsFixture : [] }) as never
    })
    render(<ReportsPage />, { wrapper: TestProviders })
    expect(await screen.findByLabelText('Carregando backlog')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByLabelText('Carregando equipamentos com mais chamados')).toBeInTheDocument()
  })

  it('mostra o ProblemDetail de 403 em backlog e top sem derrubar os indicadores e permite tentar de novo', async () => {
    aba = 'chamados'
    const user = userEvent.setup()
    const forbidden = { response: { status: 403, data: { detail: 'Acesso negado ao relatório.' } } }
    let denied = true
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/relatorios/backlog' && denied) throw forbidden
      if (url === '/relatorios/top-equipamentos') throw forbidden
      if (url === '/relatorios/indicadores') return { data: indicatorsFixture } as never
      if (url === '/relatorios/backlog') return { data: backlogFixture } as never
      if (url === '/relatorios/qualidade-analise') return { data: qualityFixture } as never
      return { data: [] } as never
    })
    render(<ReportsPage />, { wrapper: TestProviders })
    expect(await screen.findByText('2,4 h')).toBeInTheDocument()
    expect((await screen.findAllByText('Acesso negado ao relatório.')).length).toBe(2)
    denied = false
    await user.click(screen.getAllByRole('button', { name: 'Tentar novamente' })[0])
    expect(await screen.findByLabelText('Total do backlog')).toHaveTextContent('11')
  })

  it('mostra a mensagem padrão quando o erro não traz ProblemDetail', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/relatorios/indicadores') throw { response: { status: 403, data: {} } }
      if (url === '/relatorios/backlog') return { data: backlogFixture } as never
      if (url === '/relatorios/qualidade-analise') return { data: qualityFixture } as never
      return { data: [] } as never
    })
    render(<ReportsPage />, { wrapper: TestProviders })
    expect(await screen.findByText('Não foi possível carregar os indicadores.')).toBeInTheDocument()
  })

  it('qualidade da análise (Story 23.4): janela, totais, técnicos ordenados pelo percentual e casos com aviso de truncamento', async () => {
    aba = 'equipe'
    render(<ReportsPage />, { wrapper: TestProviders })
    const section = await screen.findByRole('region', { name: 'Qualidade da análise' })
    expect(within(section).getByText(/em até 45 dias/)).toBeInTheDocument()
    expect(within(section).getByText(/Chamados de instalação não contam/)).toBeInTheDocument()
    expect(rowNames(within(section).getByRole('table'))).toEqual(['Rafael Costa', 'Juliana Prado'])
    expect(within(section).getByText('33,3%')).toBeInTheDocument()
    expect(within(section).getByText(/Os 1 casos mais recentes; há outros no período/)).toBeInTheDocument()
    const codigo = within(section).getByText('CH-2026-0042')
    expect(codigo).toHaveClass('whitespace-nowrap') // código nunca quebra no hífen
    expect(within(section).getByText((_, el) => el?.tagName === 'P' && /chamado CH-2026-0042 em .*1 dia depois/.test(el.textContent ?? ''))).toBeInTheDocument()
    expect(within(section).getByText('EQ-9')).toHaveClass('whitespace-nowrap')
  })

  it('qualidade da análise usa o período e o hospital, sem o setor', async () => {
    aba = 'equipe'
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    await screen.findByRole('region', { name: 'Qualidade da análise' })
    await chooseOption(user, 'Hospital', 'Santa Casa')
    expect(screen.queryByRole('combobox', { name: 'Setor' })).not.toBeInTheDocument()
    await waitFor(() => {
      const calls = vi.mocked(apiClient.get).mock.calls.filter(([url]) => url === '/relatorios/qualidade-analise')
      const last = calls.at(-1)?.[1] as { params: Record<string, string> }
      expect(last.params.hospitalId).toBe('hospital-1')
      expect(last.params).not.toHaveProperty('setorId')
      expect(last.params.desde).toBeTruthy()
    })
  })


  it('impede um período invertido: dias anteriores ao início ficam desabilitados', async () => {
    const user = userEvent.setup()
    render(<ReportsPage />, { wrapper: TestProviders })
    await screen.findByText('2,4 h')
    await chooseDate(user, 'Data inicial', '2026-07-31')
    await user.click(screen.getByRole('button', { name: 'Data final' }))
    while (screen.getByTestId('datepicker-title').textContent !== 'julho de 2026') await user.click(screen.getByRole('button', { name: 'Mês anterior' }))
    expect(screen.getByRole('button', { name: '1 de julho de 2026' })).toHaveAttribute('aria-disabled', 'true')
    await user.click(screen.getByRole('button', { name: '1 de julho de 2026' }))
    expect(screen.getByRole('button', { name: 'Data final' })).not.toHaveTextContent('01/07/2026')
    expect(apiClient.post).not.toHaveBeenCalled()
  })
})
