import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'

/** Story 37.2: requisição de compra. Admin e técnico (o técnico só vê as próprias e nunca vê valores). */
export const requisicoesKey = ['compras', 'requisicoes'] as const

export type SituacaoRequisicao = 'rascunho' | 'em_cotacao' | 'aguardando_aprovacao' | 'aprovada' | 'parcialmente_atendida' | 'atendida' | 'cancelada'

export interface ItemRequisicao {
  id: string
  itemId: string
  nome?: string | null
  codigoInterno?: string | null
  unidade?: string | null
  quantidadePedida: number
  quantidadeSugerida?: number | null
  quantidadeRecebida: number
  observacao?: string | null
  /** Só o administrador. */
  custoMedio?: number | null
  valorEstimado?: number | null
}

export interface Requisicao {
  id: string
  /** REQ-0001, sequência por cliente. */
  codigo: string
  situacao: SituacaoRequisicao | string
  hospitalId?: string | null
  solicitanteId: string
  solicitanteNome?: string | null
  justificativa?: string | null
  motivoCancelamento?: string | null
  enviadaEm?: string | null
  aprovadaEm?: string | null
  aprovadaPor?: string | null
  canceladaEm?: string | null
  criadoEm: string
  atualizadoEm: string
  itens: ItemRequisicao[]
  /** Só o administrador. */
  valorEstimado?: number | null
}

export interface RequisicaoHistorico {
  evento: string
  situacaoAnterior?: string | null
  situacaoNova?: string | null
  detalhe?: string | null
  autorId?: string | null
  em: string
}

export interface SugestaoItem {
  itemId: string
  nome: string
  unidade: string
  /** Mínimo menos saldo; nulo se o item não está abaixo do mínimo. */
  quantidadeSugerida?: number | null
  estoqueMinimo?: number | null
  saldoTotal?: number | null
}

export interface RequisicaoInput {
  hospitalId: string | null
  justificativa: string | null
  itens: { itemId: string; quantidade: number | null; observacao: string | null }[]
}

export interface RequisicaoFilters { situacao?: string; solicitanteId?: string; hospitalId?: string }

const filtros = (f: RequisicaoFilters) => ({ ...(f.situacao ? { situacao: f.situacao } : {}), ...(f.solicitanteId ? { solicitanteId: f.solicitanteId } : {}), ...(f.hospitalId ? { hospitalId: f.hospitalId } : {}) })

export function useRequisicoesPage(f: RequisicaoFilters, page: { pagina: number; tamanho: number }) {
  return usePagedQuery<Requisicao>([...requisicoesKey, 'page'], '/compras/requisicoes', { ...filtros(f), ...page })
}

/** Story 37.4: requisições que uma nota fiscal ainda pode atender (aprovadas e parcialmente atendidas). */
export function useRequisicoesParaNota(enabled: boolean) {
  const aprovadas = usePagedQuery<Requisicao>([...requisicoesKey, 'para-nota'], '/compras/requisicoes', { situacao: 'aprovada', pagina: 0, tamanho: 100 }, enabled)
  const parciais = usePagedQuery<Requisicao>([...requisicoesKey, 'para-nota'], '/compras/requisicoes', { situacao: 'parcialmente_atendida', pagina: 0, tamanho: 100 }, enabled)
  return {
    isLoading: aprovadas.isLoading || parciais.isLoading,
    isError: aprovadas.isError || parciais.isError,
    data: [...(parciais.data?.items ?? []), ...(aprovadas.data?.items ?? [])],
  }
}

export function useRequisicao(id: string) {
  return useQuery({ queryKey: [...requisicoesKey, id], queryFn: async () => (await apiClient.get<Requisicao>(`/compras/requisicoes/${id}`)).data, enabled: Boolean(id) })
}

export function useRequisicaoHistorico(id: string) {
  return useQuery({ queryKey: [...requisicoesKey, id, 'historico'], queryFn: async () => (await apiClient.get<RequisicaoHistorico[]>(`/compras/requisicoes/${id}/historico`)).data, enabled: Boolean(id) })
}

/** Quantidade sugerida (mínimo menos saldo) dos itens, para abrir o pedido já preenchido. */
export function useSugestaoRequisicao(itemIds: string[]) {
  return useQuery({
    queryKey: [...requisicoesKey, 'sugestao', itemIds],
    queryFn: async () => (await apiClient.get<SugestaoItem[]>('/compras/requisicoes/sugestao', { params: { itemIds: itemIds.join(',') } })).data,
    enabled: itemIds.length > 0,
  })
}

export function useSalvarRequisicao() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: RequisicaoInput }) => id
      ? (await apiClient.put<Requisicao>(`/compras/requisicoes/${id}`, data)).data
      : (await apiClient.post<Requisicao>('/compras/requisicoes', data)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: requisicoesKey }),
  })
}

export type AcaoRequisicao = 'enviar' | 'aprovar' | 'cancelar'

export function useAcaoRequisicao() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, acao, motivo }: { id: string; acao: AcaoRequisicao; motivo?: string }) =>
      (await apiClient.post<Requisicao>(`/compras/requisicoes/${id}/${acao}`, acao === 'cancelar' ? { motivo } : undefined)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: requisicoesKey }),
  })
}

const errorMessages: Record<string, string> = {
  SEM_ITENS: 'Escolha pelo menos um item.',
  ITENS_DEMAIS: 'Uma requisição tem até 100 itens.',
  ITEM_REPETIDO: 'Há um item repetido na lista.',
  ITEM_INVALIDO: 'Um dos itens não está disponível.',
  HOSPITAL_INVALIDO: 'O hospital escolhido não está disponível.',
  QUANTIDADE_INVALIDA: 'Informe uma quantidade maior que zero.',
  QUANTIDADE_OBRIGATORIA: 'Informe a quantidade: o item não está abaixo do mínimo.',
  JUSTIFICATIVA_INVALIDA: 'A justificativa tem até 500 caracteres.',
  OBSERVACAO_INVALIDA: 'A observação do item tem até 300 caracteres.',
  MOTIVO_OBRIGATORIO: 'Informe o motivo do cancelamento.',
  MOTIVO_INVALIDO: 'O motivo tem até 300 caracteres.',
  REQUISICAO_NAO_EDITAVEL: 'Só o rascunho pode ser editado.',
  TRANSICAO_INVALIDA: 'Esta ação não vale para a situação atual da requisição.',
  COTACAO_OBRIGATORIA: 'Escolha a cotação vencedora para aprovar.',
  JUSTIFICATIVA_OBRIGATORIA: 'Justifique a escolha de uma cotação que não é a mais barata.',
  COTACAO_DUPLICADA: 'Este fornecedor já tem cotação nesta requisição. Edite a existente.',
  COTACAO_TRAVADA: 'A requisição já foi aprovada: os valores da cotação não mudam mais.',
  ITENS_INCOMPLETOS: 'Informe o valor de todos os itens.',
  VALORES_OBRIGATORIOS: 'Informe o valor unitário de cada item.',
  REQUISICAO_FORA_DE_COTACAO: 'A requisição não está em cotação.',
  FORNECEDOR_OBRIGATORIO: 'Escolha o fornecedor da cotação.',
  PRAZO_INVALIDO: 'O prazo de entrega vai de 0 a 3650 dias.',
}

export function requisicaoErrorMessage(error: unknown, fallback = 'Não foi possível concluir. Tente novamente.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 403) return 'Você não tem permissão para esta ação.'
    if (response?.status === 404) return 'Requisição não encontrada.'
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}

export const SITUACAO_REQUISICAO: Record<string, { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }> = {
  rascunho: { label: 'Rascunho', tone: 'neutral' },
  em_cotacao: { label: 'Em cotação', tone: 'info' },
  aguardando_aprovacao: { label: 'Aguardando aprovação', tone: 'warning' },
  aprovada: { label: 'Aprovada', tone: 'success' },
  parcialmente_atendida: { label: 'Parcialmente atendida', tone: 'info' },
  atendida: { label: 'Atendida', tone: 'success' },
  cancelada: { label: 'Cancelada', tone: 'danger' },
}

export const situacaoDaRequisicao = (s: string) => SITUACAO_REQUISICAO[s] ?? { label: s.replaceAll('_', ' '), tone: 'neutral' as const }
