import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { OrcamentosSection } from '../components/OrcamentosSection'
import { chooseDate } from '@/test/date-helpers'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const pendente = { id: 'orc-1', equipamentoId: 'eq-1', hospitalId: 'h-1', chamadoId: 'ticket-1', ordemTrabalhoId: null, tipo: 'servico_externo', fornecedor: 'Biotec', descricao: 'Troca do sensor', valor: 1850, validade: '2026-12-20', situacao: 'pendente', registradoPor: 'tech-1', registradoEm: '2026-11-29T10:00:00Z' }
const reprovado = { ...pendente, id: 'orc-2', fornecedor: 'MedServ', situacao: 'reprovado', motivo: 'Caro demais' }

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
const renderSection = (aberto = true) => render(<Providers><OrcamentosSection alvo={{ chamadoId: 'ticket-1' }} aberto={aberto} /></Providers>)
const login = (id: string, role: 'admin_cliente' | 'tecnico' | 'interno_hospital') => setAuthSession('token', { id, name: 'Pessoa', roles: [role], tenantId: 't-1' })

describe('OrcamentosSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/chamados/ticket-1/orcamentos') return { data: { aguardandoAprovacao: true, segundosPausado: 3 * 3600 + 20 * 60, orcamentos: [pendente, reprovado] } } as never
      throw new Error(`GET inesperado ${String(url)}`)
    })
  })
  afterEach(() => clearAuthSession())

  it('mostra o selo, o tempo parado fora do SLA e os orçamentos com valor para o administrador', async () => {
    login('admin-1', 'admin_cliente')
    renderSection()
    expect(await screen.findByText('Aguardando aprovação de orçamento')).toBeInTheDocument()
    expect(screen.getByText('3 h 20 min')).toBeInTheDocument()
    expect(screen.getAllByText(/1\.850,00/)).toHaveLength(2)
    expect(screen.getByText('Motivo: Caro demais')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aprovar orçamento de Biotec' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprovar orçamento de MedServ' })).not.toBeInTheDocument()
  })

  it('técnico registra, cancela o que registrou e não decide', async () => {
    login('tech-1', 'tecnico')
    renderSection()
    await screen.findByText('Biotec')
    expect(screen.getByRole('button', { name: 'Registrar orçamento' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancelar orçamento de Biotec' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprovar orçamento de Biotec' })).not.toBeInTheDocument()
  })

  it('chamado encerrado não aceita novo orçamento', async () => {
    login('admin-1', 'admin_cliente')
    renderSection(false)
    await screen.findByText('Biotec')
    expect(screen.queryByRole('button', { name: 'Registrar orçamento' })).not.toBeInTheDocument()
  })

  it('registro envia o valor em reais e a validade', async () => {
    login('admin-1', 'admin_cliente')
    vi.mocked(apiClient.post).mockResolvedValue({ data: pendente } as never)
    const user = userEvent.setup()
    renderSection()
    await user.click(await screen.findByRole('button', { name: 'Registrar orçamento' }))
    const dialog = screen.getByRole('dialog', { name: 'Registrar orçamento' })
    await user.type(within(dialog).getByLabelText('Fornecedor'), 'Biotec')
    await user.type(within(dialog).getByLabelText('Descrição'), 'Troca do sensor')
    await user.type(within(dialog).getByLabelText('Valor (R$)'), '1.250,50')
    await chooseDate(user, 'Válido até', '2026-12-20')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/orcamentos', expect.objectContaining({ chamadoId: 'ticket-1', tipo: 'servico_externo', fornecedor: 'Biotec', valor: 1250.5, validade: '2026-12-20', anexoChave: null })))
  })

  it('administrador só aprova com a evidência e reprova só com motivo', async () => {
    login('admin-1', 'admin_cliente')
    vi.mocked(apiClient.post).mockImplementation(async (url) => {
      if (url === '/orcamentos/upload-url') return { data: { url: 'demo://x', chave: 'k/evidencia.pdf' } } as never
      return { data: { ...pendente, situacao: 'aprovado' } } as never
    })
    const user = userEvent.setup()
    renderSection()
    await user.click(await screen.findByRole('button', { name: 'Aprovar orçamento de Biotec' }))
    let dialog = screen.getByRole('dialog', { name: 'Aprovar orçamento' })
    expect(within(dialog).getByRole('button', { name: 'Aprovar' })).toBeDisabled()
    await user.upload(within(dialog).getByLabelText('Evidência da decisão'), new File(['x'], 'evidencia.pdf', { type: 'application/pdf' }))
    await user.click(within(dialog).getByRole('button', { name: 'Aprovar' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/orcamentos/orc-1/aprovar', expect.objectContaining({ evidenciaChave: 'k/evidencia.pdf', assinaturaChave: null })))

    await user.click(screen.getByRole('button', { name: 'Reprovar orçamento de Biotec' }))
    dialog = screen.getByRole('dialog', { name: 'Reprovar orçamento' })
    await user.upload(within(dialog).getByLabelText('Evidência da decisão'), new File(['x'], 'evidencia.pdf', { type: 'application/pdf' }))
    expect(within(dialog).getByRole('button', { name: 'Reprovar' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Motivo da reprovação'), 'Fora do orçamento')
    expect(within(dialog).getByRole('button', { name: 'Reprovar' })).toBeEnabled()
  })

  it('situação desconhecida aparece crua, sem quebrar', async () => {
    login('admin-1', 'admin_cliente')
    vi.mocked(apiClient.get).mockResolvedValue({ data: { aguardandoAprovacao: false, segundosPausado: 0, orcamentos: [{ ...pendente, situacao: 'em_revisao' }] } } as never)
    renderSection()
    expect(await screen.findByText('em revisao')).toBeInTheDocument()
  })
})
