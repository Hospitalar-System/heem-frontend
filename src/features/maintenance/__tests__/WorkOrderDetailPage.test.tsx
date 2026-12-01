import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EXPORT_BACKEND_SUPPORT } from '@/features/dashboard/components/export-builder-model'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { WorkOrderDetailPage } from '../pages/WorkOrderDetailPage'
import { chooseOption, listOptions } from '@/test/select-helpers'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({
  AdminPageShell: ({ title, children }: PropsWithChildren<{ title: string }>) => <main><h1>{title}</h1>{children}</main>,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const order = {
  id: 'order-1', codigo: 'OT-2041', tipo: 'PREVENTIVA', status: 'EM_EXECUCAO', equipamentoId: 'equipment-1',
  checklistId: 'checklist-1', tecnicoId: 'tech-1', chamadoId: null, local: 'UTI Adulto',
  dataAgendada: '2026-10-12T13:00:00Z', iniciadaEm: '2026-10-12T13:15:00Z', concluidaEm: null,
}

function TestProviders({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter initialEntries={['/work-orders/order-1']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Routes><Route path="/work-orders/:id" element={children} /><Route path="/work-orders" element={<p>Lista de ordens</p>} /></Routes></MemoryRouter></QueryClientProvider>
}

describe('WorkOrderDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'admin-1', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/ordens-de-trabalho/order-1') return { data: order } as never
      if (url === '/checklists/checklist-1/itens') return { data: [
        { id: 'item-1', descricao: 'Conferir alimentação elétrica', obrigatorio: true, concluido: true, ordem: 1 },
        { id: 'item-2', descricao: 'Verificar alarmes', obrigatorio: true, concluido: false, ordem: 2 },
      ] } as never
      if (url === '/equipamentos/equipment-1') return { data: { id: 'equipment-1', setorId: 'sector-1', codigo: 'EQ-10', nome: 'Bomba de infusão' } } as never
      if (url === '/hospitais') return { data: [{ id: 'hospital-1', nome: 'Hospital Central', cnpj: '' }] } as never
      if (url === '/hospitais/hospital-1/setores') return { data: [{ id: 'sector-1', hospitalId: 'hospital-1', codigo: 'UTI', nome: 'UTI Adulto' }] } as never
      if (url === '/users') return { data: [
        { id: 'tech-1', nome: 'Rafael', role: 'tecnico', ativo: true },
        { id: 'tech-2', nome: 'Marina', role: 'tecnico', ativo: true },
        { id: 'tech-3', nome: 'Paulo', role: 'tecnico', ativo: true },
      ] } as never
      if (url === '/users/tech-1/hospitais') return { data: ['hospital-1'] } as never
      if (url === '/users/tech-2/hospitais') return { data: ['hospital-1'] } as never
      if (url === '/users/tech-3/hospitais') return { data: ['hospital-2'] } as never
      return { data: [] } as never
    })
    vi.mocked(apiClient.put).mockResolvedValue({ data: { ...order, tecnicoId: 'tech-2' } } as never)
  })

  it('shows API details, checklist progress when execution values exist, and unavailable areas without fabricated data', async () => {
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByRole('heading', { name: 'OT-2041' })).toBeInTheDocument()
    expect(screen.getByTitle('EQ-10 · Bomba de infusão')).toBeInTheDocument()
    expect(screen.getByText('Hospital Central · UTI Adulto')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Progresso do checklist' })).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByText('50% concluído')).toBeInTheDocument()
    expect(screen.getByText(/não disponibiliza uma consulta de medições/)).toBeInTheDocument()
    expect(screen.getByText(/não disponibiliza o histórico de transições/)).toBeInTheDocument()
  })

  it('mostra a finalidade da OT (ou traço quando a OT é antiga)', async () => {
    const { unmount } = render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByRole('heading', { name: 'OT-2041' })).toBeInTheDocument()
    expect(screen.getByText('Finalidade').nextElementSibling).toHaveTextContent('—') // eslint-disable-line testing-library/no-node-access
    unmount()
    vi.mocked(apiClient.get).mockImplementation(async (url) => (url === '/ordens-de-trabalho/order-1' ? { data: { ...order, finalidade: 'POS_REPARO' } } : { data: [] }) as never)
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByText('Pós-reparo')).toBeInTheDocument()
  })

  it('Story 23.7: OT não realizada mostra o selo e o encerramento (em uso, quem, quando e observação)', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url) => (url === '/ordens-de-trabalho/order-1'
      ? { data: { ...order, status: 'NAO_REALIZADA', naoRealizada: { em: '2026-11-20T13:00:00Z', por: 'tech-x', motivo: 'em_uso', observacao: 'Em uso na sala 2' } } }
      : url === '/users' ? { data: [{ id: 'tech-x', codigo: 'T', nome: 'Bruno Técnico', email: 'b@x', role: 'tecnico', ativo: true }] } : { data: [] }) as never)
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByText('Não realizada')).toBeInTheDocument()
    const note = screen.getByRole('note', { name: 'Visita não realizada' })
    expect(note).toHaveTextContent('Visita não realizada: equipamento em uso')
    expect(note).toHaveTextContent('Observação: Em uso na sala 2')
    expect(await within(note).findByText(/por Bruno Técnico/)).toBeInTheDocument()
  })

  it('reassigns to a technician linked to the equipment hospital and sends no status field', async () => {
    const user = userEvent.setup()
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    await user.click(await screen.findByRole('button', { name: 'Reatribuir técnico' }))
    const technician = screen.getByRole('combobox', { name: 'Técnico responsável' })
    await waitFor(async () => expect(await listOptions(user, technician)).toEqual(['Rafael', 'Marina']))
    await chooseOption(user, technician, 'Marina')
    await user.click(screen.getByRole('button', { name: 'Salvar responsável' }))
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/ordens-de-trabalho/order-1', { tecnicoId: 'tech-2' }))
    expect(screen.getByText('Em execução')).toBeInTheDocument()
  })

  it('does not invent an ad-hoc corrective checklist when the API has no checklist data', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/ordens-de-trabalho/order-1') return { data: { ...order, tipo: 'CORRETIVA', checklistId: null } } as never
      if (url === '/equipamentos/equipment-1') return { data: { id: 'equipment-1', setorId: 'sector-1', codigo: 'EQ-10', nome: 'Bomba de infusão' } } as never
      if (url === '/hospitais') return { data: [] } as never
      if (url === '/users') return { data: [] } as never
      return { data: [] } as never
    })
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByText(/checklist ad-hoc não foi retornado pela API/)).toBeInTheDocument()
    expect(screen.queryByText('Item de checklist corretivo')).not.toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalledWith('/checklists/null/itens')
  })

  it('shows the photos section only for preventive orders', async () => {
    const { unmount } = render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByRole('heading', { name: /Fotos/ })).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/ordens-de-trabalho/order-1/fotos')
    unmount()
    vi.mocked(apiClient.get).mockClear()
    vi.mocked(apiClient.get).mockImplementation(async (url) => (url === '/ordens-de-trabalho/order-1' ? { data: { ...order, tipo: 'CORRETIVA', checklistId: null } } : { data: [] }) as never)
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByRole('heading', { name: 'OT-2041' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Fotos/ })).not.toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalledWith('/ordens-de-trabalho/order-1/fotos')
  })

  describe('botão Gerar laudo da OT', () => {
    const flagsBefore = { ...EXPORT_BACKEND_SUPPORT }
    afterEach(() => Object.assign(EXPORT_BACKEND_SUPPORT, flagsBefore))
    const withStatus = (status: string) => {
      const base = vi.mocked(apiClient.get).getMockImplementation()!
      vi.mocked(apiClient.get).mockImplementation(async (url, config) => url === '/ordens-de-trabalho/order-1' ? { data: { ...order, status } } as never : base(url, config))
    }

    it('flag desligada: não aparece nem em OT concluída', async () => {
      EXPORT_BACKEND_SUPPORT.laudoOt = false
      withStatus('CONCLUIDA')
      render(<WorkOrderDetailPage />, { wrapper: TestProviders })
      expect(await screen.findByRole('heading', { name: 'OT-2041' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Gerar laudo da OT' })).not.toBeInTheDocument()
    })

    it('flag ligada: só em OT concluída', async () => {
      EXPORT_BACKEND_SUPPORT.laudoOt = true
      withStatus('CONCLUIDA')
      const view = render(<WorkOrderDetailPage />, { wrapper: TestProviders })
      expect(await screen.findByRole('button', { name: 'Gerar laudo da OT' })).toBeInTheDocument()
      view.unmount()
      withStatus('EM_EXECUCAO')
      render(<WorkOrderDetailPage />, { wrapper: TestProviders })
      expect(await screen.findByRole('heading', { name: 'OT-2041' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Gerar laudo da OT' })).not.toBeInTheDocument()
    })
  })
})

describe('WorkOrderDetailPage: chamado sugerido pela preventiva Não apto (Story 29.6)', () => {
  const done = { ...order, status: 'CONCLUIDA', concluidaEm: '2026-10-12T15:00:00Z' }
  const draft = { otOrigemId: 'order-1', otCodigo: 'OT-2041', equipamentoId: 'equipment-1', descricao: 'Itens não conformes: Alarme sem som.', severidade: 'ALTA', chamadoExistenteId: null }
  const mockGet = (overrides: Record<string, unknown>) => vi.mocked(apiClient.get).mockImplementation(async (url) => {
    if (url in overrides) { const value = overrides[url]; if (value instanceof Error) throw value; return { data: value } as never }
    return { data: [] } as never
  })
  beforeEach(() => {
    vi.clearAllMocks()
    clearAuthSession()
    setAuthSession('token', { id: 'admin-1', name: 'Clara', roles: ['admin_cliente'], tenantId: 'tenant-1' })
  })

  it('oferece "Abrir chamado" já preenchido e abre com a OT de origem', async () => {
    mockGet({ '/ordens-de-trabalho/order-1': done, '/ordens-de-trabalho/order-1/chamado-sugerido': draft })
    vi.mocked(apiClient.post).mockResolvedValue({ data: { id: 'ticket-9' } } as never)
    const user = userEvent.setup()
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    const card = await screen.findByRole('region', { name: 'Chamado sugerido' })
    await user.click(within(card).getByRole('button', { name: 'Abrir chamado' }))
    const dialog = await screen.findByRole('dialog', { name: 'Abrir chamado da preventiva' })
    expect(within(dialog).getByLabelText(/Descrição/)).toHaveValue('Itens não conformes: Alarme sem som.')
    expect(within(dialog).getByRole('combobox', { name: 'Severidade' })).toHaveTextContent('Alta')
    await user.click(within(dialog).getByRole('button', { name: 'Abrir chamado' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/chamados', expect.objectContaining({ equipamentoId: 'equipment-1', descricao: 'Itens não conformes: Alarme sem som.', severidade: 'ALTA', tipo: 'falha', otOrigemId: 'order-1' }), expect.objectContaining({ headers: expect.objectContaining({ 'Idempotency-Key': expect.any(String) }) })))
  })

  it('com chamado já aberto para a OT, mostra o link em vez de abrir outro', async () => {
    mockGet({ '/ordens-de-trabalho/order-1': done, '/ordens-de-trabalho/order-1/chamado-sugerido': { ...draft, chamadoExistenteId: 'ticket-5' } })
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    const card = await screen.findByRole('region', { name: 'Chamado sugerido' })
    expect(within(card).getByRole('link', { name: 'abrir chamado' })).toHaveAttribute('href', '/tickets/ticket-5')
    expect(within(card).queryByRole('button', { name: 'Abrir chamado' })).not.toBeInTheDocument()
  })

  it('OT com chamado gerado mostra o link; sem sugestão (409) não mostra nada', async () => {
    mockGet({ '/ordens-de-trabalho/order-1': { ...done, chamadoGeradoId: 'ticket-7' } })
    const { unmount } = render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByRole('link', { name: 'abrir chamado' })).toHaveAttribute('href', '/tickets/ticket-7')
    expect(vi.mocked(apiClient.get).mock.calls.some(([url]) => url === '/ordens-de-trabalho/order-1/chamado-sugerido')).toBe(false)
    unmount()
    mockGet({ '/ordens-de-trabalho/order-1': done, '/ordens-de-trabalho/order-1/chamado-sugerido': Object.assign(new Error('409'), { response: { status: 409, data: { code: 'OT_SEM_CHAMADO_SUGERIDO' } } }) })
    render(<WorkOrderDetailPage />, { wrapper: TestProviders })
    expect(await screen.findByRole('heading', { name: 'OT-2041' })).toBeInTheDocument()
    await waitFor(() => expect(vi.mocked(apiClient.get)).toHaveBeenCalledWith('/ordens-de-trabalho/order-1/chamado-sugerido'))
    expect(screen.queryByRole('region', { name: 'Chamado sugerido' })).not.toBeInTheDocument()
  })
})
