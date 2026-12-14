import { useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { fetchPaged, usePagedQuery } from '@/lib/pagination'
import { newClientId } from '@/lib/client-id'
import type { ChangeTicketStatusInput, CreateTicketInput, CorrectiveWorkOrder, CorrectiveWorkOrderInput, EquipmentPart, SuggestedTicket, Ticket, TicketHistoryEvent, TicketPart, TicketPartInput, TicketType } from '../types'

export const ticketsKey = ['tickets'] as const

export interface TicketListFilters {
  /** Busca no servidor, em todas as páginas. */
  q?: string
  status?: string
  /** Filtros do backlog (servidor): severidade, local, datas de abertura, pendentes e faixa de idade. */
  severidade?: string
  hospitalId?: string
  setorId?: string
  equipamentoId?: string
  abertoDe?: string
  abertoAte?: string
  situacao?: 'pendentes'
  idade?: 'ate24h' | 'de1a3dias' | 'maisde3dias'
  /** Story 25.1: `falha | peca_reposicao | instalacao | outro | nao_informado`. */
  tipo?: string
  /** Ordenação no servidor: `severidade`, `abertoEm` ou `slaResolucaoAte` (nulos por último). */
  ordenar?: string
  direcao?: 'asc' | 'desc'
  pagina: number
  tamanho: number
}

/** Chamados paginados no servidor (`pagina` 0-based, total em X-Total-Count); status também filtra no servidor. */
export function useTicketsPage(filters: TicketListFilters) {
  return usePagedQuery<Ticket>([...ticketsKey, 'list'], '/chamados', { ...filters })
}

/** Quantos chamados críticos/altos aguardam atendimento, independente da página e do filtro da lista. */
export function useUrgentTicketCount() {
  return useQuery({
    queryKey: [...ticketsKey, 'urgent'],
    queryFn: async () => {
      const [open, waiting] = await Promise.all(['ABERTO', 'AGUARDANDO_PECA'].map((status) => fetchPaged<Ticket>('/chamados', { status, pagina: 0, tamanho: 200 })))
      const unique = new Map([...open.items, ...waiting.items].map((ticket) => [ticket.id, ticket]))
      return [...unique.values()].filter((ticket) =>
        (ticket.severidade === 'CRITICA' || ticket.severidade === 'ALTA')
        && ['ABERTO', 'AGUARDANDO_PECA'].includes(ticket.status.toLocaleUpperCase('pt-BR').replace('Ç', 'C'))).length
    },
  })
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: [...ticketsKey, id],
    queryFn: async () => (await apiClient.get<Ticket>(`/chamados/${id}`)).data,
    enabled: Boolean(id),
  })
}

export function useTicketHistory(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...ticketsKey, id, 'history'],
    queryFn: async () => (await apiClient.get<TicketHistoryEvent[]>(`/chamados/${id}/historico`)).data,
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateCorrectiveWorkOrder() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: CorrectiveWorkOrderInput) =>
      (await apiClient.post<CorrectiveWorkOrder>('/ordens-de-trabalho/corretivas', input)).data,
    onSuccess: async (_data, input) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ticketsKey }),
        client.invalidateQueries({ queryKey: [...ticketsKey, input.chamadoId] }),
        client.invalidateQueries({ queryKey: ['work-orders'] }),
      ])
    },
  })
}

function useInvalidateTicket() {
  const client = useQueryClient()
  return async (id: string) => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ticketsKey }),
      client.invalidateQueries({ queryKey: [...ticketsKey, id] }),
      client.invalidateQueries({ queryKey: [...ticketsKey, id, 'history'] }),
      client.invalidateQueries({ queryKey: ['work-orders'] }),
      // Story 25.2: peças registradas (inclusive na resolução) mudam a ficha do equipamento e o indicador de trocas.
      client.invalidateQueries({ queryKey: ['equipment-parts'] }),
      client.invalidateQueries({ queryKey: ['report-part-replacements'] }),
    ])
  }
}

/**
 * Admin do cliente registra um chamado; com `tecnicoResponsavelId` o chamado já nasce atribuído.
 * Idempotência (como o app, M1.4): um id gerado quando o formulário monta vai no corpo (`id`) e no header
 * `Idempotency-Key`; as novas tentativas do mesmo formulário reusam o id (um 500 depois do commit seguido de "tentar de
 * novo" devolve o mesmo chamado, sem duplicar). Depois do sucesso, o próximo envio ganha um id novo.
 */
export function useCreateTicket() {
  const client = useQueryClient()
  const idRef = useRef<string | null>(null)
  if (idRef.current === null) idRef.current = newClientId()
  return useMutation({
    mutationFn: async (input: CreateTicketInput) => {
      const id = idRef.current as string
      // o id do hook vale sempre: mesmo id nas tentativas do mesmo formulário
      return (await apiClient.post<Ticket>('/chamados', { ...input, id }, { headers: { 'Idempotency-Key': id } })).data
    },
    onSuccess: () => {
      idRef.current = newClientId()
      return client.invalidateQueries({ queryKey: ticketsKey })
    },
  })
}

export function useAssumeTicket() {
  const invalidate = useInvalidateTicket()
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.put<Ticket>(`/chamados/${id}/assumir`)).data,
    onSuccess: (_data, id) => invalidate(id),
  })
}

export function useAssignTicketResponsible() {
  const invalidate = useInvalidateTicket()
  return useMutation({
    mutationFn: async ({ id, tecnicoId }: { id: string; tecnicoId: string }) =>
      (await apiClient.put<Ticket>(`/chamados/${id}/responsavel`, { tecnicoId })).data,
    onSuccess: (_data, input) => invalidate(input.id),
  })
}

export function useChangeTicketStatus() {
  const invalidate = useInvalidateTicket()
  return useMutation({
    mutationFn: async ({ id, ...body }: ChangeTicketStatusInput) => (await apiClient.put<Ticket>(`/chamados/${id}/status`, body)).data,
    onSuccess: (_data, input) => invalidate(input.id),
  })
}

/** Story 25.1: define ou limpa (null) o tipo de um chamado ainda não encerrado; o status não muda. */
export function useSetTicketType() {
  const invalidate = useInvalidateTicket()
  return useMutation({
    mutationFn: async ({ id, tipo }: { id: string; tipo: TicketType | null }) =>
      (await apiClient.put<Ticket>(`/chamados/${id}/tipo`, { tipo })).data,
    onSuccess: (_data, input) => invalidate(input.id),
  })
}

/** Story 25.2: peças trocadas no chamado, na ordem do registro. */
export function useTicketParts(id: string, enabled = true) {
  return useQuery({
    queryKey: [...ticketsKey, id, 'parts'],
    queryFn: async () => (await apiClient.get<TicketPart[]>(`/chamados/${id}/pecas`)).data,
    enabled: Boolean(id) && enabled,
  })
}

/** Story 25.2: registra peças (append-only); a resposta traz todas as peças do chamado. */
export function useAddTicketParts() {
  const client = useQueryClient()
  const invalidate = useInvalidateTicket()
  return useMutation({
    mutationFn: async ({ id, pecas }: { id: string; pecas: TicketPartInput[] }) =>
      (await apiClient.post<TicketPart[]>(`/chamados/${id}/pecas`, { pecas })).data,
    onSuccess: async (data, input) => {
      client.setQueryData([...ticketsKey, input.id, 'parts'], data)
      await invalidate(input.id)
    },
  })
}

/** Story 25.2: peças trocadas no equipamento (ficha), mais recentes primeiro. */
export function useEquipmentParts(equipamentoId: string, enabled = true) {
  return useQuery({
    queryKey: ['equipment-parts', equipamentoId],
    queryFn: async () => (await apiClient.get<EquipmentPart[]>(`/equipamentos/${equipamentoId}/pecas-trocadas`)).data,
    enabled: Boolean(equipamentoId) && enabled,
  })
}

export function useReopenTicket() {
  const invalidate = useInvalidateTicket()
  return useMutation({
    mutationFn: async ({ id, motivo }: { id: string; motivo: string }) => (await apiClient.post<Ticket>(`/chamados/${id}/reabrir`, { motivo })).data,
    onSuccess: (_data, input) => invalidate(input.id),
  })
}

const ticketErrorMessages: Record<string, string> = {
  CHAMADO_NAO_ABERTO: 'Este chamado não está mais aberto.',
  CHAMADO_JA_ATRIBUIDO: 'Este chamado já possui um técnico responsável.',
  CHAMADO_ENCERRADO: 'Chamados resolvidos ou cancelados não podem ser alterados.',
  TIPO_INVALIDO: 'Tipo de chamado inválido.',
  PECA_OBRIGATORIA: 'Registre a peça trocada antes de resolver um chamado de peça de reposição.',
  PECA_INVALIDA: 'Revise a peça: descrição de até 200 caracteres, quantidade maior que zero e código de até 60.',
  PAPEL_INVALIDO: 'O usuário escolhido não é técnico.',
  TECNICO_FORA_DO_HOSPITAL: 'O técnico escolhido não está vinculado ao hospital deste chamado.',
  TRANSICAO_INVALIDA: 'Esta mudança de status não é permitida para o estado atual do chamado.',
  MOTIVO_OBRIGATORIO: 'Informe o motivo.',
  SOLUCAO_OBRIGATORIA: 'Descreva a solução aplicada.',
  CAUSA_INVALIDA: 'Categoria de causa inválida.',
}

/** Mensagem pt-BR por code do ProblemDetail; OT_ABERTA e códigos desconhecidos usam o detail do servidor. */
export function ticketActionErrorMessage(error: unknown, fallback = 'Não foi possível concluir a ação. Tente novamente.') {
  const data = typeof error === 'object' && error !== null && 'response' in error
    ? (error as { response?: { data?: { detail?: string; code?: string } } }).response?.data
    : undefined
  if (data?.code && data.code !== 'OT_ABERTA' && ticketErrorMessages[data.code]) return ticketErrorMessages[data.code]
  return data?.detail ?? fallback
}

const createTicketErrorMessages: Record<string, string> = {
  PAPEL_INVALIDO: 'O usuário escolhido não é técnico.',
  TECNICO_FORA_DO_HOSPITAL: 'O técnico precisa estar ativo e vinculado ao hospital do equipamento.',
}

/** Mensagem pt-BR da abertura de chamado por status/code do ProblemDetail; a descrição digitada nunca entra na mensagem. */
export function createTicketErrorMessage(error: unknown) {
  const response = typeof error === 'object' && error !== null && 'response' in error
    ? (error as { response?: { status?: number; data?: { detail?: string; code?: string } } }).response
    : undefined
  if (!response) return 'Sem conexão com o servidor. Verifique a rede e tente novamente; os dados foram mantidos.'
  const { status, data } = response
  if (data?.code && createTicketErrorMessages[data.code]) return createTicketErrorMessages[data.code]
  if (status === 404) return 'Equipamento não encontrado. Escolha outro equipamento.'
  if (status === 403) return 'Você não tem permissão para abrir chamados.'
  if (status === 400) return data?.detail ?? 'Dados inválidos. Revise os campos e tente novamente.'
  if (status && status >= 500) return 'O servidor não conseguiu abrir o chamado. Tente novamente em instantes.'
  return data?.detail ?? 'Não foi possível abrir o chamado. Tente novamente.'
}

/** Story 29.6: rascunho do chamado da preventiva Não apto; 409 OT_SEM_CHAMADO_SUGERIDO quando não se aplica. */
export function useSuggestedTicket(workOrderId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['suggested-ticket', workOrderId],
    queryFn: async () => (await apiClient.get<SuggestedTicket>(`/ordens-de-trabalho/${workOrderId}/chamado-sugerido`)).data,
    enabled: Boolean(workOrderId) && enabled,
    retry: false,
  })
}
