import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { ticketsKey } from './tickets'
import { workOrdersKey } from './work-orders'

/** Stories 28.1/28.2 (Épico K): orçamentos (cotações) de serviço externo ou de peça do chamado ou da OT. */
export type OrcamentoTipo = 'servico_externo' | 'peca'
export type OrcamentoSituacao = 'pendente' | 'aprovado' | 'reprovado' | 'vencido' | 'cancelado'

export interface Orcamento {
  id: string
  equipamentoId: string
  hospitalId: string
  chamadoId?: string | null
  ordemTrabalhoId?: string | null
  tipo: string
  fornecedor: string
  /** Story 37.1: fornecedor cadastrado ligado (o texto acima continua). */
  fornecedorId?: string | null
  descricao: string
  /** Nulo para o técnico: o valor é só de quem decide (interno do hospital) e do administrador. */
  valor?: number | null
  validade: string
  situacao: string
  anexoNome?: string | null
  anexoUrl?: string | null
  /** Ajuste do Épico K (V113): vários anexos; só no detalhe e nas ações (nulo na lista). anexoNome/anexoUrl = o primeiro. */
  anexos?: AnexoOrcamento[] | null
  qtdAnexos?: number | null
  /** Última edição do pendente; nulo = nunca editado. */
  editadoEm?: string | null
  registradoPor?: string | null
  registradoEm: string
  decididoPor?: string | null
  decididoEm?: string | null
  decisaoOrigem?: string | null
  motivo?: string | null
  evidenciaUrl?: string | null
  assinaturaUrl?: string | null
  assinanteNome?: string | null
  assinanteCargo?: string | null
}

export const CATEGORIAS_ANEXO = ['cotacao', 'proposta_revisada', 'outro'] as const
export type CategoriaAnexo = (typeof CATEGORIAS_ANEXO)[number]
const categoriaAnexoLabels: Record<string, string> = { cotacao: 'Cotação', proposta_revisada: 'Proposta revisada', outro: 'Outro' }
export const categoriaAnexoLabel = (value?: string | null) => (value ? categoriaAnexoLabels[value] ?? value.replaceAll('_', ' ') : 'Outro')

/** Anexo do orçamento (V113). `aposDecisao`: complemento enviado depois da aprovação/reprovação. */
export interface AnexoOrcamento {
  id: string
  categoria?: string | null
  nome: string
  url?: string | null
  adicionadoPor?: string | null
  adicionadoPorNome?: string | null
  adicionadoEm?: string | null
  aposDecisao?: boolean
}

/**
 * Evento do histórico. `tipo` (V113): situacao (de/para), edicao (alteracoes com antes/depois; o valor não vem para o
 * técnico nem para o interno), anexo_adicionado e anexo_removido (anexoNome). Ausente = situacao (backend antigo).
 */
export interface OrcamentoEvento {
  de?: string | null
  para?: string | null
  atorId?: string | null
  /** Ajuste (#314): nome de quem fez; nulo = o sistema. */
  atorNome?: string | null
  motivo?: string | null
  ocorridoEm: string
  tipo?: string | null
  alteracoes?: { campo: string; antes?: string | null; depois?: string | null }[] | null
  anexoId?: string | null
  anexoNome?: string | null
}
export interface ResumoOrcamentosChamado { aguardandoAprovacao: boolean; segundosPausado: number; orcamentos: Orcamento[] }

export const orcamentoSituacaoLabels: Record<string, string> = { pendente: 'Aguardando aprovação', aprovado: 'Aprovado', reprovado: 'Reprovado', vencido: 'Vencido', cancelado: 'Cancelado' }
export const orcamentoTipoLabels: Record<string, string> = { servico_externo: 'Serviço externo', peca: 'Peça' }
/** Situação ou tipo que o front ainda não conhece: mostra o valor cru em vez de quebrar. */
export const orcamentoSituacaoLabel = (value: string) => orcamentoSituacaoLabels[value] ?? value.replaceAll('_', ' ')
export const orcamentoTipoLabel = (value: string) => orcamentoTipoLabels[value] ?? value.replaceAll('_', ' ')
export const orcamentoSituacaoTone = (value: string) => value === 'aprovado' ? 'success' as const : value === 'pendente' ? 'warning' as const : value === 'reprovado' ? 'danger' as const : 'muted' as const

export type OrcamentoAlvo = { chamadoId: string; ordemTrabalhoId?: never } | { ordemTrabalhoId: string; chamadoId?: never }

export const orcamentosKey = ['orcamentos'] as const
const alvoKey = (alvo: OrcamentoAlvo) => [...orcamentosKey, alvo.chamadoId ? 'chamado' : 'ot', alvo.chamadoId ?? alvo.ordemTrabalhoId] as const

/** Chamado: GET /chamados/{id}/orcamentos (com o selo e o tempo pausado). OT: GET /orcamentos?ordemTrabalhoId. */
export function useOrcamentos(alvo: OrcamentoAlvo, enabled = true) {
  return useQuery({
    queryKey: alvoKey(alvo),
    enabled,
    queryFn: async (): Promise<ResumoOrcamentosChamado> => {
      if (alvo.chamadoId) return (await apiClient.get<ResumoOrcamentosChamado>(`/chamados/${alvo.chamadoId}/orcamentos`)).data
      const orcamentos = (await apiClient.get<Orcamento[]>('/orcamentos', { params: { ordemTrabalhoId: alvo.ordemTrabalhoId, tamanho: 200 } })).data
      return { aguardandoAprovacao: orcamentos.some((item) => item.situacao === 'pendente'), segundosPausado: 0, orcamentos }
    },
  })
}

/** Detalhe (traz as URLs assinadas do PDF, da evidência e da assinatura) e o histórico de situações. */
export function useOrcamentoDetalhe(id: string | null) {
  return useQuery({
    queryKey: [...orcamentosKey, 'detalhe', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const [detalhe, historico] = await Promise.all([
        apiClient.get<Orcamento>(`/orcamentos/${id}`),
        apiClient.get<OrcamentoEvento[]>(`/orcamentos/${id}/historico`),
      ])
      return { orcamento: detalhe.data, historico: historico.data }
    },
  })
}

/** Envia o arquivo pela URL assinada (PUT sem Authorization) e devolve a chave; demo:// é pulado. */
export async function enviarArquivoOrcamento(file: Blob, nomeArquivo: string) {
  const signed = (await apiClient.post<{ url: string; chave: string }>('/orcamentos/upload-url', { nomeArquivo })).data
  if (!signed.url.startsWith('demo://')) await axios.put(signed.url, file, { headers: { 'Content-Type': file.type || 'application/octet-stream' } })
  return signed.chave
}

function useInvalidate(alvo: OrcamentoAlvo) {
  const client = useQueryClient()
  // o registro e a decisão mudam a situação do chamado (pausa/retomada) e o selo da lista
  return () => Promise.all([client.invalidateQueries({ queryKey: orcamentosKey }), client.invalidateQueries({ queryKey: alvo.chamadoId ? ticketsKey : workOrdersKey })])
}

export interface NovoOrcamentoInput { tipo: OrcamentoTipo; fornecedor: string; fornecedorId?: string; descricao: string; valor: number; validade: string; anexo?: File | null }

export function useRegistrarOrcamento(alvo: OrcamentoAlvo) {
  const invalidate = useInvalidate(alvo)
  return useMutation({
    mutationFn: async ({ anexo, ...input }: NovoOrcamentoInput) => {
      const anexoChave = anexo ? await enviarArquivoOrcamento(anexo, anexo.name) : null
      return (await apiClient.post<Orcamento>('/orcamentos', { ...alvo, ...input, anexoChave, anexoNome: anexo?.name ?? null })).data
    },
    onSuccess: invalidate,
  })
}

export interface DecisaoInput {
  aprovar: boolean
  motivo?: string
  /** Administrador: evidência da decisão recebida fora do sistema (obrigatória). */
  evidencia?: File | null
  /** Interno do hospital: assinatura desenhada (obrigatória) e nome/cargo de quem assina. */
  assinatura?: Blob | null
  assinanteNome?: string
  assinanteCargo?: string
}

export function useDecidirOrcamento(alvo: OrcamentoAlvo) {
  const invalidate = useInvalidate(alvo)
  return useMutation({
    mutationFn: async ({ id, aprovar, motivo, evidencia, assinatura, assinanteNome, assinanteCargo }: DecisaoInput & { id: string }) => {
      const evidenciaChave = evidencia ? await enviarArquivoOrcamento(evidencia, evidencia.name) : null
      const assinaturaChave = assinatura ? await enviarArquivoOrcamento(assinatura, 'assinatura.png') : null
      return (await apiClient.post<Orcamento>(`/orcamentos/${id}/${aprovar ? 'aprovar' : 'reprovar'}`, {
        motivo: motivo?.trim() || null, evidenciaChave, assinaturaChave, assinanteNome: assinanteNome?.trim() || null, assinanteCargo: assinanteCargo?.trim() || null,
      })).data
    },
    onSuccess: invalidate,
  })
}

/** PUT /orcamentos/{id}: campo ausente mantém; o técnico não manda o valor. */
export interface EdicaoOrcamentoInput { tipo?: OrcamentoTipo; fornecedor?: string; fornecedorId?: string; descricao?: string; validade?: string; valor?: number }

/** Edita o orçamento pendente (PUT /orcamentos/{id}); cada campo alterado vai para o histórico. */
export function useEditarOrcamento(alvo: OrcamentoAlvo) {
  const invalidate = useInvalidate(alvo)
  return useMutation({
    mutationFn: async ({ id, ...input }: EdicaoOrcamentoInput & { id: string }) => (await apiClient.put<Orcamento>(`/orcamentos/${id}`, input)).data,
    onSuccess: invalidate,
  })
}

/** Adiciona um anexo em qualquer situação: upload pela URL assinada e registro em POST /orcamentos/{id}/anexos. */
export function useAdicionarAnexoOrcamento(alvo: OrcamentoAlvo) {
  const invalidate = useInvalidate(alvo)
  return useMutation({
    mutationFn: async ({ id, file, categoria }: { id: string; file: File; categoria: CategoriaAnexo }) => {
      const chave = await enviarArquivoOrcamento(file, file.name)
      return (await apiClient.post<AnexoOrcamento>(`/orcamentos/${id}/anexos`, { chave, nome: file.name, categoria })).data
    },
    onSuccess: invalidate,
  })
}

/** Lista de anexos (do mais antigo ao mais novo). */
export function useAnexosOrcamento(id: string | null) {
  return useQuery({ queryKey: [...orcamentosKey, 'anexos', id], enabled: Boolean(id), queryFn: async () => (await apiClient.get<AnexoOrcamento[]>(`/orcamentos/${id}/anexos`)).data })
}

/** Remove um anexo (só com o orçamento pendente). */
export function useRemoverAnexoOrcamento(alvo: OrcamentoAlvo) {
  const invalidate = useInvalidate(alvo)
  return useMutation({
    mutationFn: async ({ id, anexoId }: { id: string; anexoId: string }) => { await apiClient.delete(`/orcamentos/${id}/anexos/${anexoId}`) },
    onSuccess: invalidate,
  })
}

export function useCancelarOrcamento(alvo: OrcamentoAlvo) {
  const invalidate = useInvalidate(alvo)
  return useMutation({
    mutationFn: async ({ id, motivo }: { id: string; motivo: string }) => (await apiClient.post<Orcamento>(`/orcamentos/${id}/cancelar`, { motivo: motivo.trim() })).data,
    onSuccess: invalidate,
  })
}

const errorMessages: Record<string, string> = {
  ALVO_INVALIDO: 'Informe o chamado ou a OT do orçamento.',
  FORNECEDOR_OBRIGATORIO: 'Informe o fornecedor.',
  DESCRICAO_OBRIGATORIA: 'Informe a descrição.',
  VALOR_INVALIDO: 'Valor inválido: use reais com até 2 casas.',
  VALIDADE_OBRIGATORIA: 'Informe a validade do orçamento.',
  CHAMADO_ENCERRADO: 'O chamado já está encerrado.',
  OT_ENCERRADA: 'A OT já está encerrada.',
  ORCAMENTO_JA_DECIDIDO: 'Este orçamento já foi decidido. Atualize a página.',
  ORCAMENTO_JA_APROVADO: 'Já existe outro orçamento aprovado neste atendimento.',
  ASSINATURA_OBRIGATORIA: 'A decisão pelo sistema exige a assinatura e o nome do responsável.',
  EVIDENCIA_OBRIGATORIA: 'Anexe a evidência da decisão recebida do hospital.',
  MOTIVO_OBRIGATORIO: 'Informe o motivo.',
  CHAVE_INVALIDA: 'O arquivo enviado não foi aceito. Envie de novo.',
  VALIDACAO_FALHOU: 'Confira os campos do orçamento.',
}

export function orcamentoErrorMessage(error: unknown, fallback = 'Não foi possível concluir. Tente novamente.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 403) return 'Seu perfil não pode fazer esta ação.'
    if (response?.status === 404) return 'Orçamento não encontrado ou fora do seu escopo.'
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}
