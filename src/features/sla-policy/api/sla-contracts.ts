import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'

/** Story 35.1: contrato de SLA de cada hospital (só o Admin do Cliente). Sem contrato vigente, vale a política do cliente. */
export const SEVERIDADES_CONTRATO = ['critica', 'alta', 'media', 'baixa'] as const
export type SeveridadeContrato = (typeof SEVERIDADES_CONTRATO)[number]
export const severidadeContratoLabels: Record<string, string> = { critica: 'Crítica', alta: 'Alta', media: 'Média', baixa: 'Baixa' }

export interface PrazoContrato { severidade: string; atendimentoMin: number; resolucaoMin: number }
export interface ContratoSla {
  id: string
  hospitalId: string
  identificacao: string
  vigenciaInicio: string
  vigenciaFim: string
  ativo: boolean
  vigenteHoje: boolean
  prazos: PrazoContrato[]
  atualizadoEm?: string | null
}
export interface ContratoSlaInput {
  identificacao: string
  vigenciaInicio: string
  vigenciaFim: string
  ativo?: boolean
  prazos: PrazoContrato[]
}

const key = (hospitalId: string) => ['sla-contratos', hospitalId] as const

export function useContratosSla(hospitalId: string, enabled = true) {
  return useQuery({ queryKey: key(hospitalId), enabled: Boolean(hospitalId) && enabled, queryFn: async () => (await apiClient.get<ContratoSla[]>(`/hospitais/${hospitalId}/contratos-sla`)).data })
}

/** Cria (sem id) ou altera (com id); alterar vale para os chamados abertos daqui em diante. */
export function useSalvarContratoSla(hospitalId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: ContratoSlaInput & { id?: string }) => (id
      ? (await apiClient.put<ContratoSla>(`/contratos-sla/${id}`, input)).data
      : (await apiClient.post<ContratoSla>(`/hospitais/${hospitalId}/contratos-sla`, input)).data),
    onSuccess: () => client.invalidateQueries({ queryKey: key(hospitalId) }),
  })
}

const errorMessages: Record<string, string> = {
  CONTRATO_SOBREPOSTO: 'Já existe outro contrato ativo nessa vigência. Ajuste as datas ou desative o outro.',
  IDENTIFICACAO_INVALIDA: 'Informe a identificação do contrato (até 100 caracteres).',
  VIGENCIA_INVALIDA: 'Informe o início e o fim da vigência (fim igual ou depois do início).',
  PRAZOS_OBRIGATORIOS: 'Informe os prazos das quatro severidades.',
  PRAZOS_INVALIDOS: 'Prazos inválidos: maiores que zero e a resolução igual ou maior que o atendimento.',
}

export function contratoSlaErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.data?.detail) return response.data.detail
  }
  return 'Não foi possível salvar o contrato. Tente novamente.'
}

/** 90 -> "1 h 30 min"; 1440 -> "24 h"; 45 -> "45 min". */
export function formatPrazo(minutos: number) {
  if (minutos < 60) return `${minutos} min`
  const h = Math.floor(minutos / 60)
  return `${h} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`
}
