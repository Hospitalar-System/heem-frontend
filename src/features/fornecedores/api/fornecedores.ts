import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'

/** Story 37.1: cadastro de fornecedores. Só o Admin do Cliente acessa a API. */
export const fornecedoresKey = ['fornecedores'] as const

export interface Fornecedor {
  id: string
  razaoSocial: string
  nomeFantasia?: string | null
  /** 14 dígitos, sem máscara. */
  cnpj: string
  categoria?: string | null
  contatoNome?: string | null
  contatoEmail?: string | null
  contatoTelefone?: string | null
  observacao?: string | null
  ativo: boolean
  criadoEm: string
  atualizadoEm: string
}

export interface FornecedorInput {
  razaoSocial: string
  nomeFantasia: string | null
  cnpj: string
  categoria: string | null
  contatoNome: string | null
  contatoEmail: string | null
  contatoTelefone: string | null
  observacao: string | null
  /** Só na edição: false desativa, true reativa. */
  ativo?: boolean
}

export interface FornecedorHistorico { campo: string; valorAntigo?: string | null; valorNovo?: string | null; alteradoPor?: string | null; alteradoEm: string }
export interface VinculoFornecedor { id: string; rotulo?: string | null; data?: string | null; valor?: number | null; situacao?: string | null }
export interface FichaFornecedor { orcamentos: number; notasFiscais: number; gastoTotal: number; ultimosOrcamentos: VinculoFornecedor[]; ultimasNotas: VinculoFornecedor[]; cotacoes?: number; ultimasCotacoes?: VinculoFornecedor[] }

/** O que um campo de fornecedor guarda: o cadastrado (com id) ou o texto livre antigo (sem id). */
export interface FornecedorEscolhido { id: string | null; nome: string }

/** Nome para exibir: o fantasia, quando há, senão a razão social (mesma regra do backend). */
export const nomeDoFornecedor = (f: Pick<Fornecedor, 'razaoSocial' | 'nomeFantasia'>) => f.nomeFantasia?.trim() || f.razaoSocial

export interface FornecedorFilters { busca?: string; ativo?: boolean }

const filtros = (f: FornecedorFilters) => ({ ...(f.busca ? { busca: f.busca } : {}), ...(f.ativo === undefined ? {} : { ativo: f.ativo }) })

/** Lista paginada no servidor (`pagina` 0-based, total em X-Total-Count). */
export function useFornecedoresPage(f: FornecedorFilters, page: { pagina: number; tamanho: number }) {
  return usePagedQuery<Fornecedor>([...fornecedoresKey, 'page'], '/fornecedores', { ...filtros(f), ...page })
}

/** Sugestões enquanto digita: só ativos, até 8. */
export function useFornecedoresBusca(busca: string, enabled = true) {
  const params = { ...(busca ? { busca } : {}), ativo: true, tamanho: 8 }
  return useQuery({
    queryKey: [...fornecedoresKey, 'busca', params],
    queryFn: async () => (await apiClient.get<Fornecedor[]>('/fornecedores', { params })).data,
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useFornecedor(id: string) {
  return useQuery({ queryKey: [...fornecedoresKey, 'um', id], queryFn: async () => (await apiClient.get<Fornecedor>(`/fornecedores/${id}`)).data, enabled: Boolean(id) })
}

export function useFornecedorHistorico(id: string, enabled = true) {
  return useQuery({ queryKey: [...fornecedoresKey, 'historico', id], queryFn: async () => (await apiClient.get<FornecedorHistorico[]>(`/fornecedores/${id}/historico`)).data, enabled: enabled && Boolean(id) })
}

export function useFornecedorFicha(id: string) {
  return useQuery({ queryKey: [...fornecedoresKey, 'ficha', id], queryFn: async () => (await apiClient.get<FichaFornecedor>(`/fornecedores/${id}/ficha`)).data, enabled: Boolean(id) })
}

export function useSalvarFornecedor() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: FornecedorInput }) => id
      ? (await apiClient.put<Fornecedor>(`/fornecedores/${id}`, data)).data
      : (await apiClient.post<Fornecedor>('/fornecedores', data)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: fornecedoresKey }),
  })
}

export function useDesativarFornecedor() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.post<Fornecedor>(`/fornecedores/${id}/desativar`)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: fornecedoresKey }),
  })
}

const errorMessages: Record<string, string> = {
  CNPJ_INVALIDO: 'CNPJ inválido: confira os dígitos.',
  FORNECEDOR_DUPLICADO: 'Já existe um fornecedor com esse CNPJ.',
  RAZAO_SOCIAL_INVALIDA: 'Informe a razão social (até 150 caracteres).',
  EMAIL_INVALIDO: 'E-mail de contato inválido.',
  NOME_FANTASIA_INVALIDO: 'O nome fantasia tem até 150 caracteres.',
  CATEGORIA_INVALIDA: 'A categoria tem até 60 caracteres.',
  CONTATO_INVALIDO: 'O nome do contato tem até 120 caracteres.',
  TELEFONE_INVALIDO: 'O telefone tem até 30 caracteres.',
  OBSERVACAO_INVALIDA: 'A observação tem até 500 caracteres.',
  FORNECEDOR_INVALIDO: 'Fornecedor não encontrado ou desativado.',
}

export function fornecedorErrorMessage(error: unknown, fallback = 'Não foi possível concluir. Tente novamente.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 403) return 'Só o administrador do cliente acessa os fornecedores.'
    if (response?.status === 404) return 'Fornecedor não encontrado.'
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}

export const CAMPO_FORNECEDOR_LABEL: Record<string, string> = {
  razaoSocial: 'Razão social', nomeFantasia: 'Nome fantasia', cnpj: 'CNPJ', categoria: 'Categoria', contatoNome: 'Contato',
  contatoEmail: 'E-mail', contatoTelefone: 'Telefone', observacao: 'Observação', ativo: 'Situação',
}
