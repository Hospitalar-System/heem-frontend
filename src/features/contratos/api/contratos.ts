import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'

/** Epic 38: contratos de manutenção. Só o Admin do Cliente acessa a API (exceto o selo do equipamento, 38.2). */
export const contratosKey = ['contratos'] as const

export type TipoContrato = 'prestacao_servico' | 'terceirizado'
export type SituacaoContrato = 'vigente' | 'vencendo' | 'encerrado'
export type PeriodicidadeContrato = 'mensal' | 'trimestral' | 'semestral' | 'anual' | 'unico'

export const TIPOS_CONTRATO: { value: TipoContrato; label: string }[] = [
  { value: 'terceirizado', label: 'Terceirizado (fornecedor externo)' },
  { value: 'prestacao_servico', label: 'Prestação de serviço (SLA)' },
]
export const tipoContratoLabel = (tipo: string) => TIPOS_CONTRATO.find((t) => t.value === tipo)?.label.split(' (')[0] ?? tipo
export const SITUACOES_CONTRATO: { value: SituacaoContrato; label: string }[] = [
  { value: 'vigente', label: 'Vigente' }, { value: 'vencendo', label: 'Vencendo (30 dias)' }, { value: 'encerrado', label: 'Encerrado' },
]
export const situacaoContratoLabel = (s: string) => SITUACOES_CONTRATO.find((x) => x.value === s)?.label.split(' (')[0] ?? s
export const situacaoTone = (s: string) => (s === 'vigente' ? 'success' : s === 'vencendo' ? 'warning' : 'neutral') as 'success' | 'warning' | 'neutral'
export const PERIODICIDADES: { value: PeriodicidadeContrato; label: string }[] = [
  { value: 'mensal', label: 'Mensal' }, { value: 'trimestral', label: 'Trimestral' }, { value: 'semestral', label: 'Semestral' }, { value: 'anual', label: 'Anual' }, { value: 'unico', label: 'Pagamento único' },
]
export const periodicidadeLabel = (p?: string | null) => PERIODICIDADES.find((x) => x.value === p)?.label ?? '—'

export interface Contrato {
  id: string
  tipo: TipoContrato
  identificacao: string
  hospitalId: string
  hospitalNome?: string | null
  fornecedorId?: string | null
  fornecedorNome?: string | null
  vigenciaInicio: string
  vigenciaFim: string
  valor?: number | null
  periodicidade?: PeriodicidadeContrato | null
  renovacaoAutomatica: boolean
  avisoDias?: number | null
  observacoes?: string | null
  pdfNome?: string | null
  /** URL assinada de download; só no detalhe. */
  pdfUrl?: string | null
  situacao: SituacaoContrato
  /** true = identificação, vigência e encerramento mudam na aba de SLA do hospital. */
  geridoPeloSla: boolean
  encerradoEm?: string | null
  criadoEm: string
  atualizadoEm: string
}

export interface ContratoInput {
  tipo: TipoContrato
  identificacao: string
  hospitalId: string
  fornecedorId: string | null
  vigenciaInicio: string
  vigenciaFim: string
  valor: number | null
  periodicidade: PeriodicidadeContrato | null
  renovacaoAutomatica: boolean
  avisoDias: number | null
  observacoes: string | null
}

export interface ContratoHistorico { campo: string; valorAntigo?: string | null; valorNovo?: string | null; alteradoPor?: string | null; alteradoEm: string }

export interface ContratoFilters { tipo?: string; hospitalId?: string; fornecedorId?: string; situacao?: string }
const filtros = (f: ContratoFilters) => Object.fromEntries(Object.entries(f).filter(([, v]) => v))

/** Lista paginada no servidor (`pagina` 0-based, total em X-Total-Count). */
export function useContratosPage(f: ContratoFilters, page: { pagina: number; tamanho: number }, enabled = true) {
  return usePagedQuery<Contrato>([...contratosKey, 'page'], '/contratos', { ...filtros(f), ...page }, enabled)
}

export function useContrato(id: string) {
  return useQuery({ queryKey: [...contratosKey, 'um', id], queryFn: async () => (await apiClient.get<Contrato>(`/contratos/${id}`)).data, enabled: Boolean(id) })
}

export function useContratoHistorico(id: string, enabled = true) {
  return useQuery({ queryKey: [...contratosKey, 'historico', id], queryFn: async () => (await apiClient.get<ContratoHistorico[]>(`/contratos/${id}/historico`)).data, enabled: enabled && Boolean(id) })
}

export function useSalvarContrato() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: ContratoInput }) => id
      ? (await apiClient.put<Contrato>(`/contratos/${id}`, data)).data
      : (await apiClient.post<Contrato>('/contratos', data)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: contratosKey }),
  })
}

export function useEncerrarContrato() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.post<Contrato>(`/contratos/${id}/encerrar`)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: contratosKey }),
  })
}

/** PDF do contrato: pede a URL assinada, envia o arquivo e grava a chave no contrato. Sem arquivo, remove o PDF. */
export function useAnexarPdfContrato() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File | null }) => {
      if (!file) return (await apiClient.put<Contrato>(`/contratos/${id}/pdf`, { chave: '', nome: null })).data
      const signed = (await apiClient.post<{ url: string; chave: string }>('/contratos/pdf/upload-url', { nomeArquivo: file.name })).data
      if (!signed.url.startsWith('demo://')) await axios.put(signed.url, file, { headers: { 'Content-Type': file.type || 'application/pdf' } })
      return (await apiClient.put<Contrato>(`/contratos/${id}/pdf`, { chave: signed.chave, nome: file.name })).data
    },
    onSuccess: () => client.invalidateQueries({ queryKey: contratosKey }),
  })
}

const errorMessages: Record<string, string> = {
  CONTRATO_SOBREPOSTO: 'Já existe um contrato deste fornecedor (ou deste tipo no hospital) com vigência que se sobrepõe a estas datas.',
  CONTRATO_ENCERRADO: 'O contrato está encerrado e não pode mais ser alterado.',
  CONTRATO_GERIDO_PELO_SLA: 'Identificação e vigência deste contrato mudam na aba Contrato de SLA do hospital.',
  TIPO_VIA_SLA: 'O contrato de prestação de serviço nasce na aba Contrato de SLA do hospital.',
  TIPO_INVALIDO: 'Tipo de contrato inválido.',
  SITUACAO_INVALIDA: 'Situação inválida.',
  FORNECEDOR_OBRIGATORIO: 'Escolha o fornecedor do contrato.',
  FORNECEDOR_INVALIDO: 'Fornecedor não encontrado ou desativado.',
  IDENTIFICACAO_INVALIDA: 'Informe a identificação do contrato (até 100 caracteres).',
  VIGENCIA_INVALIDA: 'A vigência termina antes de começar.',
  PERIODICIDADE_OBRIGATORIA: 'Informe a periodicidade do valor.',
  PERIODICIDADE_INVALIDA: 'Periodicidade inválida.',
  VALOR_INVALIDO: 'Valor inválido.',
  AVISO_DIAS_INVALIDO: 'O prazo de aviso vai de 0 a 365 dias.',
  HOSPITAL_INVALIDO: 'Hospital não encontrado.',
}

export function contratoErrorMessage(error: unknown, fallback = 'Não foi possível concluir. Tente novamente.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 403) return 'Só o administrador do cliente acessa os contratos.'
    if (response?.status === 404) return 'Contrato não encontrado.'
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}

export const CAMPO_CONTRATO_LABEL: Record<string, string> = {
  identificacao: 'Identificação', fornecedorId: 'Fornecedor', vigenciaInicio: 'Início da vigência', vigenciaFim: 'Fim da vigência', valor: 'Valor',
  periodicidade: 'Periodicidade', renovacaoAutomatica: 'Renovação automática', avisoDias: 'Aviso (dias)', observacoes: 'Observações', pdf: 'PDF do contrato', encerrado: 'Encerramento',
}

export const dataBr = (iso?: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—')
