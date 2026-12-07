import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { contratosKey } from './contratos'

/** Story 38.3: acionamento do contrato num chamado ou numa OT (Admin) e serviço externo coberto pelo contrato. */
export interface Acionamento {
  id: string
  contratoId: string
  identificacao: string
  chamadoId?: string | null
  ordemTrabalhoId?: string | null
  data: string
  protocolo?: string | null
  observacao?: string | null
  criadoPor?: string | null
  criadoEm: string
}
export interface AcionamentoAlvo { chamadoId?: string; ordemTrabalhoId?: string }
export interface AcionamentoInput extends AcionamentoAlvo { contratoId: string; data: string; protocolo: string | null; observacao: string | null }
export interface ServicoCoberto { orcamentoId: string; contratoId: string; identificacao: string; fornecedorId: string; fornecedorNome?: string | null }

const acionamentosKey = [...contratosKey, 'acionamentos'] as const

export function useAcionamentos(alvo: AcionamentoAlvo, enabled = true) {
  const params = alvo.chamadoId ? { chamadoId: alvo.chamadoId } : { ordemTrabalhoId: alvo.ordemTrabalhoId }
  return useQuery({
    queryKey: [...acionamentosKey, params],
    queryFn: async () => (await apiClient.get<Acionamento[]>('/contratos/acionamentos', { params })).data,
    enabled: enabled && Boolean(alvo.chamadoId || alvo.ordemTrabalhoId),
  })
}

export function useAcionarContrato() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: AcionamentoInput) => (await apiClient.post<Acionamento>('/contratos/acionamentos', input)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: acionamentosKey }),
  })
}

/** Orçamentos (de serviço externo) cobertos por contrato: não geram custo de orçamento. Só o Admin consulta. */
export function useServicosCobertos(orcamentoIds: string[], enabled = true) {
  const ids = [...orcamentoIds].sort().join(',')
  return useQuery({
    queryKey: [...contratosKey, 'servicos-cobertos', ids],
    queryFn: async () => (await apiClient.get<ServicoCoberto[]>('/contratos/servicos-cobertos', { params: { orcamentoIds: ids } })).data,
    enabled: enabled && ids !== '',
  })
}

const errorMessages: Record<string, string> = {
  ALVO_OBRIGATORIO: 'Informe o chamado ou a OT do acionamento.',
  CONTRATO_SEM_ACIONAMENTO: 'O contrato de prestação de serviço não tem acionamento: só o contrato terceirizado.',
  CONTRATO_ENCERRADO: 'O contrato está encerrado.',
  PROTOCOLO_INVALIDO: 'O protocolo do fornecedor tem até 60 caracteres.',
  OBSERVACAO_INVALIDA: 'A observação tem até 500 caracteres.',
  DATA_INVALIDA: 'Informe a data do acionamento.',
}

export function acionamentoErrorMessage(error: unknown, fallback = 'Não foi possível registrar o acionamento.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 404) return 'Chamado, OT ou contrato não encontrado.'
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}
