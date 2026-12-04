import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { apiClient } from '@/lib/axios'
import { requisicoesKey } from './requisicoes'

/** Story 37.3: cotações da requisição de compra e o comparativo. Só o Admin do Cliente (valores em reais). */
export interface ItemCotado {
  requisicaoItemId: string
  itemId: string
  nome?: string | null
  unidade?: string | null
  quantidade: number
  valorUnitario?: number | null
  valorTotal?: number | null
  /** Menor valor unitário da linha entre as cotações (só com 2 ou mais). */
  menorPreco: boolean
}

export interface AnexoCotacao { id: string; nome: string; url: string; aposAprovacao: boolean; adicionadoEm: string; adicionadoPor?: string | null }

export interface Cotacao {
  id: string
  fornecedorId: string
  fornecedorNome?: string | null
  prazoEntregaDias?: number | null
  /** AAAA-MM-DD */
  validade?: string | null
  observacao?: string | null
  situacao: 'pendente' | 'escolhida' | 'descartada' | string
  registradaEm: string
  editadaEm?: string | null
  total: number
  menorPreco: boolean
  menorPrazo: boolean
  vencida: boolean
  vencedora: boolean
  itens: ItemCotado[]
  anexos: AnexoCotacao[]
}

export interface Comparativo {
  requisicaoId: string
  situacaoRequisicao: string
  cotacoes: Cotacao[]
  menorTotal?: number | null
  menorPrazoDias?: number | null
  /** Depois da aprovação os valores não mudam; só entram anexos. */
  valoresTravados: boolean
  cotacaoVencedoraId?: string | null
  justificativaEscolha?: string | null
}

export interface CotacaoHistorico { cotacaoId: string; campo: string; valorAntigo?: string | null; valorNovo?: string | null; alteradoPor?: string | null; alteradoEm: string }

export interface CotacaoInput {
  fornecedorId?: string
  prazoEntregaDias: number | null
  validade: string | null
  observacao: string | null
  valores: { requisicaoItemId: string; valorUnitario: number }[]
}

export const cotacoesKey = (requisicaoId: string) => [...requisicoesKey, requisicaoId, 'cotacoes'] as const

export function useComparativo(requisicaoId: string, enabled = true) {
  return useQuery({ queryKey: cotacoesKey(requisicaoId), queryFn: async () => (await apiClient.get<Comparativo>(`/compras/requisicoes/${requisicaoId}/cotacoes`)).data, enabled: enabled && Boolean(requisicaoId) })
}

export function useCotacoesHistorico(requisicaoId: string, enabled = true) {
  return useQuery({ queryKey: [...cotacoesKey(requisicaoId), 'historico'], queryFn: async () => (await apiClient.get<CotacaoHistorico[]>(`/compras/requisicoes/${requisicaoId}/cotacoes/historico`)).data, enabled: enabled && Boolean(requisicaoId) })
}

async function enviarAnexo(file: File) {
  const signed = (await apiClient.post<{ url: string; chave: string }>('/compras/cotacoes/upload-url', { nomeArquivo: file.name })).data
  if (!signed.url.startsWith('demo://')) await axios.put(signed.url, file, { headers: { 'Content-Type': file.type || 'application/octet-stream' } })
  return signed.chave
}

function useInvalidar(requisicaoId: string) {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: [...requisicoesKey, requisicaoId] }).then(() => client.invalidateQueries({ queryKey: requisicoesKey }))
}

/** Registra (sem `cotacaoId`) ou edita a cotação de um fornecedor; o PDF novo vai pela URL assinada. */
export function useSalvarCotacao(requisicaoId: string) {
  const invalidar = useInvalidar(requisicaoId)
  return useMutation({
    mutationFn: async ({ cotacaoId, input, anexo }: { cotacaoId?: string; input: CotacaoInput; anexo?: File | null }) => {
      if (cotacaoId) {
        const { fornecedorId: _ignorado, ...edicao } = input
        void _ignorado
        const salvo = (await apiClient.put<Comparativo>(`/compras/requisicoes/${requisicaoId}/cotacoes/${cotacaoId}`, edicao)).data
        if (anexo) await anexar(requisicaoId, cotacaoId, anexo)
        return salvo
      }
      const chave = anexo ? await enviarAnexo(anexo) : null
      return (await apiClient.post<Comparativo>(`/compras/requisicoes/${requisicaoId}/cotacoes`, { ...input, ...(chave && anexo ? { anexoChave: chave, anexoNome: anexo.name } : {}) })).data
    },
    onSuccess: invalidar,
  })
}

async function anexar(requisicaoId: string, cotacaoId: string, file: File) {
  const chave = await enviarAnexo(file)
  return (await apiClient.post<Comparativo>(`/compras/requisicoes/${requisicaoId}/cotacoes/${cotacaoId}/anexos`, { chave, nome: file.name })).data
}

export function useAnexarCotacao(requisicaoId: string) {
  const invalidar = useInvalidar(requisicaoId)
  return useMutation({ mutationFn: async ({ cotacaoId, file }: { cotacaoId: string; file: File }) => anexar(requisicaoId, cotacaoId, file), onSuccess: invalidar })
}

export function useIniciarCotacao() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (requisicaoId: string) => (await apiClient.post(`/compras/requisicoes/${requisicaoId}/iniciar-cotacao`)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: requisicoesKey }),
  })
}

/** Aprova a requisição em cotação escolhendo a vencedora (justificativa quando não é a de menor total). */
export function useAprovarComCotacao() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ requisicaoId, cotacaoId, justificativa }: { requisicaoId: string; cotacaoId: string; justificativa: string | null }) =>
      (await apiClient.post(`/compras/requisicoes/${requisicaoId}/aprovar`, { cotacaoId, justificativa })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: requisicoesKey }),
  })
}

export const SITUACAO_COTACAO: Record<string, { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }> = {
  pendente: { label: 'Pendente', tone: 'neutral' },
  escolhida: { label: 'Escolhida', tone: 'success' },
  descartada: { label: 'Descartada', tone: 'neutral' },
}

/** Rótulo do campo no histórico das cotações ("valorUnitario: Luva" vira "Valor unitário (Luva)"). */
export function rotuloCampoCotacao(campo: string) {
  if (campo.startsWith('valorUnitario')) { const item = campo.split(':').slice(1).join(':').trim(); return item ? `Valor unitário (${item})` : 'Valor unitário' }
  return ({ registrada: 'Cotação registrada', prazoEntregaDias: 'Prazo de entrega (dias)', validade: 'Validade', observacao: 'Observação', anexo: 'Anexo', situacao: 'Situação' } as Record<string, string>)[campo] ?? campo
}
