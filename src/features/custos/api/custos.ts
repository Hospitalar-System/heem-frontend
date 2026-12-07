import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'
import { estoqueKey } from '@/features/estoque/api/estoque'
import { requisicoesKey } from '@/features/compras/api/requisicoes'

/** Epic 32 (Épico K): custos do equipamento, notas fiscais de entrada e indicadores de custo. Só o Admin do Cliente. */
export const custosKey = ['custos'] as const

// ---- 32.1 Aquisição e vida útil -------------------------------------------------------------------------------------

export interface Aquisicao {
  equipamentoId: string
  valorAquisicao?: number | null
  dataAquisicao?: string | null
  fornecedor?: string | null
  /** Story 37.1: fornecedor cadastrado ligado (o texto acima continua). */
  fornecedorId?: string | null
  /** O que foi informado; nulo = padrão de 10 anos. */
  vidaUtilInformadaAnos?: number | null
  /** A vida útil usada no cálculo (informada ou 10). */
  vidaUtilAnos: number
  notaFiscalId?: string | null
  /** Linear, sem residual, na data de hoje; nulo sem valor ou data. */
  valorDepreciado?: number | null
  vidaUtilDecorridaPercentual?: number | null
  vidaUtilEsgotada: boolean
  atualizadoEm?: string | null
  atualizadoPor?: string | null
  /** Story 32.7 (aditivo): de onde veio a vida útil (equipamento, marca_modelo, marca_categoria, categoria ou padrao). */
  vidaUtilOrigem?: string | null
  /** Fonte da referência usada (nula no padrão e no valor informado no equipamento). */
  vidaUtilFonte?: string | null
  /** Referência usada, em texto (ex.: Philips MX450). */
  vidaUtilReferencia?: string | null
}
export interface AquisicaoInput { valorAquisicao: number | null; dataAquisicao: string | null; fornecedor: string | null; fornecedorId?: string | null; vidaUtilAnos: number | null; notaFiscalId: string | null }
export interface HistoricoCampo { campo: string; valorAntigo?: string | null; valorNovo?: string | null; motivo?: string | null; alteradoPor?: string | null; alteradoEm: string }

export function useAquisicao(equipamentoId: string) {
  return useQuery({ queryKey: [...custosKey, 'aquisicao', equipamentoId], queryFn: async () => (await apiClient.get<Aquisicao>(`/equipamentos/${equipamentoId}/aquisicao`)).data, enabled: Boolean(equipamentoId) })
}
export function useAquisicaoHistorico(equipamentoId: string, enabled: boolean) {
  return useQuery({ queryKey: [...custosKey, 'aquisicao', equipamentoId, 'historico'], queryFn: async () => (await apiClient.get<HistoricoCampo[]>(`/equipamentos/${equipamentoId}/aquisicao/historico`)).data, enabled })
}
export function useSalvarAquisicao(equipamentoId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: AquisicaoInput) => (await apiClient.put<Aquisicao>(`/equipamentos/${equipamentoId}/aquisicao`, input)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: [...custosKey, 'aquisicao', equipamentoId] }),
  })
}

// ---- 32.2 Lançamentos ----------------------------------------------------------------------------------------------

export const TIPOS_CUSTO = ['peca', 'servico_externo', 'mao_de_obra', 'contrato', 'outro'] as const
export type TipoCusto = (typeof TIPOS_CUSTO)[number]
export const tipoCustoLabels: Record<string, string> = { peca: 'Peça', servico_externo: 'Serviço externo', mao_de_obra: 'Mão de obra', contrato: 'Contrato', outro: 'Outro' }
export const origemCustoLabels: Record<string, string> = { manual: 'Lançado à mão', baixa_estoque: 'Baixa do estoque', orcamento: 'Orçamento aprovado', estorno: 'Estorno' }
/** Valor que o front ainda não conhece: mostra cru, sem quebrar. */
export const tipoCustoLabel = (value: string) => tipoCustoLabels[value] ?? value.replaceAll('_', ' ')
export const origemCustoLabel = (value: string) => origemCustoLabels[value] ?? value.replaceAll('_', ' ')

export interface AnexoCusto { id: string; nome: string; url: string; criadoEm: string }
export interface Lancamento {
  id: string
  equipamentoId: string
  hospitalId: string
  setorId?: string | null
  tipo: string
  valor: number
  data: string
  fornecedor?: string | null
  descricao?: string | null
  ordemTrabalhoId?: string | null
  chamadoId?: string | null
  origem: string
  origemId?: string | null
  itemEstoqueId?: string | null
  quantidade?: number | null
  notaFiscalId?: string | null
  cancelado: boolean
  canceladoEm?: string | null
  motivoCancelamento?: string | null
  criadoPor?: string | null
  criadoEm: string
  atualizadoEm: string
  anexos: AnexoCusto[]
}
export interface CustosDoEquipamento { custoAcumulado: number; lancamentos: Lancamento[] }
export interface LancamentoInput { tipo: TipoCusto; valor: number; data: string; fornecedor: string | null; descricao: string | null; ordemTrabalhoId?: string | null; chamadoId?: string | null; notaFiscalId?: string | null }

export function useCustosDoEquipamento(equipamentoId: string) {
  return useQuery({
    queryKey: [...custosKey, 'equipamento', equipamentoId],
    queryFn: async () => (await apiClient.get<CustosDoEquipamento>(`/equipamentos/${equipamentoId}/custos`, { params: { tamanho: 200 } })).data,
    enabled: Boolean(equipamentoId),
  })
}
export function useLancamentoHistorico(id: string | null) {
  return useQuery({ queryKey: [...custosKey, 'lancamento', id, 'historico'], queryFn: async () => (await apiClient.get<HistoricoCampo[]>(`/custos/${id}/historico`)).data, enabled: Boolean(id) })
}

async function enviarArquivo(uploadPath: string, file: File) {
  const signed = (await apiClient.post<{ url: string; chave: string }>(uploadPath, { nomeArquivo: file.name })).data
  if (!signed.url.startsWith('demo://')) await axios.put(signed.url, file, { headers: { 'Content-Type': file.type || 'application/octet-stream' } })
  return signed.chave
}

function useInvalidateCustos(equipamentoId: string) {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: [...custosKey, 'equipamento', equipamentoId] }).then(() => client.invalidateQueries({ queryKey: [...custosKey, 'lancamento'] }))
}

/** Lança (sem id) ou edita (com id); os anexos novos vão depois, um a um, pela URL assinada. */
export function useSalvarLancamento(equipamentoId: string) {
  const invalidate = useInvalidateCustos(equipamentoId)
  return useMutation({
    mutationFn: async ({ id, anexos = [], ...input }: LancamentoInput & { id?: string; anexos?: File[] }) => {
      const salvo = id ? (await apiClient.put<Lancamento>(`/custos/${id}`, input)).data : (await apiClient.post<Lancamento>(`/equipamentos/${equipamentoId}/custos`, input)).data
      for (const file of anexos) {
        const chave = await enviarArquivo('/custos/anexos/upload-url', file)
        await apiClient.post(`/custos/${salvo.id}/anexos`, { chave, nome: file.name })
      }
      return salvo
    },
    onSuccess: invalidate,
  })
}
export function useCancelarLancamento(equipamentoId: string) {
  const invalidate = useInvalidateCustos(equipamentoId)
  return useMutation({
    mutationFn: async ({ id, motivo }: { id: string; motivo: string }) => (await apiClient.post<Lancamento>(`/custos/${id}/cancelar`, { motivo: motivo.trim() })).data,
    onSuccess: invalidate,
  })
}

// ---- 32.4/32.5 Notas fiscais ---------------------------------------------------------------------------------------

export interface ItemNota { indice: number; codigo?: string | null; descricao?: string | null; quantidade?: number | null; unidade?: string | null; valorUnitario?: number | null; valorTotal?: number | null }
export interface LeituraNota { chaveAcesso?: string | null; cnpjEmitente?: string | null; nomeEmitente?: string | null; numero?: string | null; serie?: string | null; dataEmissao?: string | null; valorTotal?: number | null; itens: ItemNota[] }
export interface NotaFiscal {
  id: string
  chaveAcesso: string
  cnpjEmitente: string
  nomeEmitente?: string | null
  /** Story 37.1: fornecedor do CNPJ do emitente (criado a partir da nota quando não existia). */
  fornecedorId?: string | null
  numero: string
  serie: string
  dataEmissao: string
  valorTotal: number
  xmlUrl?: string | null
  pdfUrl?: string | null
  itens: ItemNota[]
  entradaEstoqueEm?: string | null
  criadoEm: string
}
export interface NotaInput { chaveAcesso: string; cnpjEmitente: string; nomeEmitente: string | null; numero: string; serie: string; dataEmissao: string; valorTotal: number; xmlChave: string | null; pdfChave: string | null }
export interface SugestaoEntrada { indice: number; codigo?: string | null; descricao?: string | null; quantidade?: number | null; unidade?: string | null; valorUnitario?: number | null; itemSugeridoId?: string | null; itemSugeridoNome?: string | null; motivo?: string | null }
export interface LinhaEntrada { indice: number; itemId?: string | null; novoNome?: string | null; novaCategoria?: string | null; novaUnidade?: string | null; ignorar?: boolean }

const notasKey = [...custosKey, 'notas'] as const

export function useNotasFiscais(pagina: number, tamanho = 20) {
  return usePagedQuery<NotaFiscal>(notasKey, '/notas-fiscais', { pagina, tamanho })
}
export function useNotaFiscal(id: string) {
  return useQuery({ queryKey: [...notasKey, 'detalhe', id], queryFn: async () => (await apiClient.get<NotaFiscal>(`/notas-fiscais/${id}`)).data, enabled: Boolean(id) })
}
export const enviarArquivoNota = (file: File) => enviarArquivo('/notas-fiscais/upload-url', file)
export async function lerXmlNota(xmlChave: string) {
  return (await apiClient.post<LeituraNota>('/notas-fiscais/ler-xml', { xmlChave })).data
}
export function useRegistrarNota() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: NotaInput) => (await apiClient.post<NotaFiscal>('/notas-fiscais', input)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: notasKey }),
  })
}
export function useSugestoesEntrada(notaId: string, enabled: boolean) {
  return useQuery({ queryKey: [...notasKey, notaId, 'sugestoes'], queryFn: async () => (await apiClient.get<SugestaoEntrada[]>(`/notas-fiscais/${notaId}/entrada-estoque/sugestoes`)).data, enabled })
}
/** Story 37.4: conferência da entrada contra a requisição de compra (pedida × recebida; diferença positiva = falta). */
export interface LinhaConferencia { itemId: string; nome?: string | null; unidade?: string | null; quantidadePedida: number; recebidaAgora: number; recebidaTotal: number; diferenca: number }
export interface ConferenciaEntrada {
  requisicaoId: string
  codigo: string
  situacao: 'parcialmente_atendida' | 'atendida' | string
  linhas: LinhaConferencia[]
  foraDaRequisicao: { itemId?: string | null; nome?: string | null; quantidade: number }[]
}
export interface ResultadoEntrada { entradas: number; conferencia?: ConferenciaEntrada | null }
export function useDarEntradaNota(notaId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: { localId: string; itens: LinhaEntrada[]; requisicaoId?: string }) => (await apiClient.post<ResultadoEntrada>(`/notas-fiscais/${notaId}/entrada-estoque`, input)).data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: notasKey }), client.invalidateQueries({ queryKey: estoqueKey }), client.invalidateQueries({ queryKey: requisicoesKey })]),
  })
}

// ---- 32.6 Configuração e indicadores -------------------------------------------------------------------------------

export function useConfiguracaoCustos() {
  return useQuery({ queryKey: [...custosKey, 'configuracao'], queryFn: async () => (await apiClient.get<{ razaoLimite: number }>('/custos/configuracao')).data })
}
export function useSalvarConfiguracaoCustos() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (razaoLimite: number) => (await apiClient.put<{ razaoLimite: number }>('/custos/configuracao', { razaoLimite })).data,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: [...custosKey, 'configuracao'] }), client.invalidateQueries({ queryKey: ['report-indicators'] })]),
  })
}

export interface CustoPorEquipamento { equipamentoId: string; codigo: string; nome: string; setorNome?: string | null; valor: number; valorAquisicao?: number | null; razao?: number | null }
export interface IndicadoresCustos {
  custoPeriodo: number
  equipamentosComCusto: number
  custoMedioPorEquipamento: number
  maisCaros: CustoPorEquipamento[]
  acimaDoLimite: number
  acimaDoLimiteLista: CustoPorEquipamento[]
  razaoLimite: number
}

// ---- Erros ---------------------------------------------------------------------------------------------------------

const errorMessages: Record<string, string> = {
  VALOR_INVALIDO: 'Valor inválido: use reais com até 2 casas.',
  VIDA_UTIL_INVALIDA: 'A vida útil vai de 1 a 50 anos.',
  FORNECEDOR_INVALIDO: 'O fornecedor tem até 150 caracteres.',
  DATA_OBRIGATORIA: 'Informe a data.',
  MOTIVO_OBRIGATORIO: 'Informe o motivo.',
  MOTIVO_INVALIDO: 'O motivo tem até 300 caracteres.',
  OT_INVALIDA: 'A OT não existe ou é de outro equipamento.',
  CHAMADO_INVALIDO: 'O chamado não existe ou é de outro equipamento.',
  CHAVE_INVALIDA: 'O arquivo enviado não foi aceito. Envie de novo.',
  CNPJ_INVALIDO: 'CNPJ do fornecedor inválido.',
  XML_INVALIDO: 'O XML não é de uma NF-e válida.',
  XML_OBRIGATORIO: 'Envie o XML da NF-e.',
  NOTA_FISCAL_DUPLICADA: 'Esta nota fiscal já foi registrada.',
  NOTA_JA_DEU_ENTRADA: 'Esta nota já deu entrada no estoque.',
  REQUISICAO_NAO_APROVADA: 'Esta requisição não está aprovada (ou já foi atendida). Escolha outra ou dê a entrada sem requisição.',
  NOTA_SEM_ITENS: 'A nota não tem itens (registre com o XML).',
  NENHUM_ITEM: 'Confirme ao menos um item da nota.',
  LOCAL_OBRIGATORIO: 'Escolha o local da entrada.',
  ITEM_IDENTIFICADO: 'Item controlado por unidade (com número de série) não entra pela nota: registre a entrada no estoque.',
  RAZAO_INVALIDA: 'O limite vai de 0 (exclusive) a 10.',
  PERIODO_INVALIDO: 'Informe um período válido.',
}

export function custoErrorMessage(error: unknown, fallback = 'Não foi possível concluir. Tente novamente.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 409) return 'Registro cancelado ou já alterado. Atualize a página.'
    if (response?.status === 403) return 'Só o administrador do cliente acessa os custos.'
    if (response?.status === 404) return 'Registro não encontrado.'
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}
