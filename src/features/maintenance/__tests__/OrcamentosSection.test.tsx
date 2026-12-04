import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { OrcamentosSection } from '../components/OrcamentosSection'
import { chooseDate } from '@/test/date-helpers'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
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
      if (url === '/fornecedores') return { data: [{ id: 'f-1', razaoSocial: 'Biotec Assistência Ltda.', nomeFantasia: 'Biotec', cnpj: '11222333000181', ativo: true }], headers: { 'x-total-count': '1' } } as never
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
    await user.click(within(dialog).getByRole('combobox', { name: 'Fornecedor' }))
    await user.click(await screen.findByRole('option', { name: /Biotec/ }))
    await user.type(within(dialog).getByLabelText('Descrição'), 'Troca do sensor')
    await user.type(within(dialog).getByLabelText('Valor (R$)'), '1.250,50')
    await chooseDate(user, 'Válido até', '2026-12-20')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/orcamentos', expect.objectContaining({ chamadoId: 'ticket-1', tipo: 'servico_externo', fornecedor: 'Biotec', fornecedorId: 'f-1', valor: 1250.5, validade: '2026-12-20', anexoChave: null })))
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

  it('técnico edita o pendente que registrou sem o campo valor (PUT sem valor)', async () => {
    login('tech-1', 'tecnico')
    vi.mocked(apiClient.put).mockResolvedValue({ data: pendente } as never)
    const user = userEvent.setup()
    renderSection()
    await user.click(await screen.findByRole('button', { name: 'Editar orçamento de Biotec' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar orçamento' })
    expect(within(dialog).queryByLabelText('Valor (R$)')).not.toBeInTheDocument()
    expect(within(dialog).getByLabelText('Fornecedor')).toHaveValue('Biotec')
    await user.clear(within(dialog).getByLabelText('Descrição'))
    await user.type(within(dialog).getByLabelText('Descrição'), 'Troca do sensor e cabo')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/orcamentos/orc-1', { tipo: 'servico_externo', fornecedor: 'Biotec', descricao: 'Troca do sensor e cabo', validade: '2026-12-20' }))
  })

  it('detalhe: anexos com categoria e selo após a decisão, adicionar, remover no pendente e histórico com antes e depois', async () => {
    login('admin-1', 'admin_cliente')
    const anexos = [
      { id: 'a-1', categoria: 'cotacao', nome: 'cotacao.pdf', url: 'https://x/c.pdf', adicionadoPor: 'tech-1', adicionadoPorNome: 'Rafael', adicionadoEm: '2026-11-29T10:00:00Z', aposDecisao: false },
      { id: 'a-2', categoria: 'novo_tipo', nome: 'extra.pdf', url: 'https://x/e.pdf', adicionadoPor: 'admin-1', adicionadoPorNome: 'Ana', adicionadoEm: '2026-11-30T10:00:00Z', aposDecisao: true },
    ]
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/chamados/ticket-1/orcamentos') return { data: { aguardandoAprovacao: true, segundosPausado: 0, orcamentos: [pendente] } } as never
      if (url === '/orcamentos/orc-1') return { data: { ...pendente, anexos, qtdAnexos: 2 } } as never
      if (url === '/orcamentos/orc-1/historico') return { data: [
        { tipo: 'situacao', de: null, para: 'pendente', ocorridoEm: '2026-11-29T10:00:00Z' },
        { tipo: 'edicao', atorNome: 'Rafael Costa', alteracoes: [{ campo: 'valor', antes: '1850.00', depois: '1700.00' }], ocorridoEm: '2026-11-29T11:00:00Z' },
        { tipo: 'anexo_adicionado', anexoNome: 'extra.pdf', ocorridoEm: '2026-11-30T10:00:00Z' },
        { tipo: 'tipo_novo', ocorridoEm: '2026-11-30T11:00:00Z' },
      ] } as never
      throw new Error('GET inesperado ' + String(url))
    })
    vi.mocked(apiClient.post).mockImplementation(async (url) => {
      if (url === '/orcamentos/upload-url') return { data: { url: 'demo://x', chave: 'k/nova.pdf' } } as never
      return { data: { id: 'a-3' } } as never
    })
    vi.mocked(apiClient.delete).mockResolvedValue({ data: undefined } as never)
    const user = userEvent.setup()
    renderSection()
    await user.click(await screen.findByRole('button', { name: 'Ver orçamento de Biotec' }))
    const dialog = await screen.findByRole('dialog', { name: 'Orçamento' })
    const lista = await within(dialog).findByRole('list', { name: 'Anexos do orçamento' })
    expect(within(lista).getByText('Cotação')).toBeInTheDocument()
    expect(within(lista).getByText('novo tipo')).toBeInTheDocument()
    expect(within(lista).getByText('Após a decisão')).toBeInTheDocument()
    expect(within(dialog).getByText('Orçamento editado')).toBeInTheDocument()
    expect(within(dialog).getByText(/1\.700,00/)).toBeInTheDocument()
    expect(within(dialog).getByText('Anexo adicionado')).toBeInTheDocument()
    // #314: "Nome · data"; sem ator = Sistema
    expect(within(dialog).getByText(/^Rafael Costa · /)).toBeInTheDocument()
    expect(within(dialog).getAllByText(/^Sistema · /).length).toBeGreaterThan(0)
    expect(within(dialog).getByText('Tipo novo')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Remover anexo cotacao.pdf' }))
    await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith('/orcamentos/orc-1/anexos/a-1'))
    await user.upload(within(dialog).getByLabelText('Arquivo do anexo'), new File(['x'], 'nova.pdf', { type: 'application/pdf' }))
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar anexo' }))
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/orcamentos/orc-1/anexos', { chave: 'k/nova.pdf', nome: 'nova.pdf', categoria: 'cotacao' }))
  })
})
