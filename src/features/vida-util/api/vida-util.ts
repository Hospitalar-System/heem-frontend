import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'
import { custosKey, type Aquisicao } from '@/features/custos/api/custos'

/** Story 32.7: referências de vida útil por marca e modelo, marca e categoria ou categoria. Só o Admin do Cliente. */
export const vidaUtilKey = ['vida-util-referencias'] as const

export const NIVEIS = ['marca_modelo', 'marca_categoria', 'categoria'] as const
export type Nivel = (typeof NIVEIS)[number]
export const nivelLabels: Record<string, string> = { marca_modelo: 'Marca e modelo', marca_categoria: 'Marca e categoria', categoria: 'Categoria' }
export const nivelLabel = (value: string) => nivelLabels[value] ?? value.replaceAll('_', ' ')

export const FONTES = ['manual', 'fim_suporte_fabricante', 'referencia_hospitalar', 'receita_federal', 'ajuste_cliente'] as const
export const fonteLabels: Record<string, string> = { manual: 'Manual', fim_suporte_fabricante: 'Fim de suporte do fabricante', referencia_hospitalar: 'Referência hospitalar', receita_federal: 'Receita Federal', ajuste_cliente: 'Ajuste do cliente' }
/** Fonte que o front ainda não conhece: mostra crua, sem quebrar. */
export const fonteLabel = (value: string) => fonteLabels[value] ?? value.replaceAll('_', ' ')

/** De onde veio a vida útil usada no cálculo (campo aditivo da aquisição). */
export const origemLabels: Record<string, string> = { equipamento: 'informada no equipamento', marca_modelo: 'referência de marca e modelo', marca_categoria: 'referência de marca e categoria', categoria: 'referência da categoria', padrao: 'padrão do sistema' }
export const origemLabel = (value: string) => origemLabels[value] ?? value.replaceAll('_', ' ')

export const ANOS_MIN = 1
export const ANOS_MAX = 50
export const LOTE_MAX = 500

export interface ReferenciaVidaUtil {
  id: string
  nivel: string
  marca?: string | null
  modelo?: string | null
  categoriaId?: string | null
  categoriaNome?: string | null
  anos: number
  fonte: string
  observacao?: string | null
  ativo: boolean
  criadoEm: string
  atualizadoEm: string
}

export interface ReferenciaInput { marca: string | null; modelo: string | null; categoriaId: string | null; anos: number; fonte: string; observacao: string | null }
export interface HistoricoReferencia { campo: string; valorAntigo?: string | null; valorNovo?: string | null; alteradoPor?: string | null; alteradoEm: string }
export interface ErroLinhaLote { linha: number; codigo: string; mensagem: string }
export interface ResultadoLote { criadas: number; atualizadas: number; erros: ErroLinhaLote[] }
export interface FiltrosReferencia { nivel?: string; ativo?: boolean; q?: string }

const filtros = (f: FiltrosReferencia) => ({ ...(f.nivel ? { nivel: f.nivel } : {}), ...(f.ativo === undefined ? {} : { ativo: f.ativo }), ...(f.q ? { q: f.q } : {}) })

/** Lista paginada no servidor (`pagina` 0-based, total em X-Total-Count). */
export function useReferenciasPage(f: FiltrosReferencia, page: { pagina: number; tamanho: number }) {
  return usePagedQuery<ReferenciaVidaUtil>([...vidaUtilKey, 'page'], '/vida-util-referencias', { ...filtros(f), ...page })
}

export function useReferenciaHistorico(id: string) {
  return useQuery({ queryKey: [...vidaUtilKey, id, 'historico'], queryFn: async () => (await apiClient.get<HistoricoReferencia[]>(`/vida-util-referencias/${id}/historico`)).data })
}

/** Mudou uma referência: as listas e a vida útil mostrada nas fichas dos equipamentos precisam recarregar. */
function useInvalidar() {
  const client = useQueryClient()
  return () => Promise.all([client.invalidateQueries({ queryKey: vidaUtilKey }), client.invalidateQueries({ queryKey: [...custosKey, 'aquisicao'] })])
}

/** Cria (sem id) ou edita (com id: só anos, fonte e observação; a chave não muda). */
export function useSalvarReferencia() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: ReferenciaInput }) => {
      if (id) return (await apiClient.put<ReferenciaVidaUtil>(`/vida-util-referencias/${id}`, { anos: data.anos, fonte: data.fonte, observacao: data.observacao })).data
      return (await apiClient.post<ReferenciaVidaUtil>('/vida-util-referencias', data)).data
    },
    onSuccess: invalidar,
  })
}

export function useAtivarReferencia() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => (await apiClient.post<ReferenciaVidaUtil>(`/vida-util-referencias/${id}/${ativo ? 'reativar' : 'desativar'}`, {})).data,
    onSuccess: invalidar,
  })
}

export function useLoteReferencias() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async (linhas: ReferenciaInput[]) => (await apiClient.post<ResultadoLote>('/vida-util-referencias/lote', { linhas })).data,
    onSuccess: invalidar,
  })
}

const mensagens: Record<string, string> = {
  REFERENCIA_DUPLICADA: 'Já existe uma referência para essa marca, modelo e categoria.',
  REFERENCIA_INVALIDA: 'Informe marca e modelo, marca e categoria, ou só a categoria.',
  VIDA_UTIL_INVALIDA: `A vida útil vai de ${ANOS_MIN} a ${ANOS_MAX} anos.`,
  FONTE_INVALIDA: 'Escolha uma das fontes da lista.',
  CATEGORIA_INVALIDA: 'Categoria não encontrada.',
  OBSERVACAO_INVALIDA: 'A observação tem até 500 caracteres.',
  LOTE_VAZIO: 'A planilha não tem linhas.',
  LOTE_GRANDE_DEMAIS: `Envie até ${LOTE_MAX} linhas por vez.`,
}
export const mensagemDoCodigo = (code: string | undefined, fallback: string) => (code ? mensagens[code] : undefined) ?? fallback

export function vidaUtilErrorMessage(error: unknown, fallback: string) {
  const response = (error as { response?: { status?: number; data?: { code?: string } } } | null)?.response
  if (response?.status === 403) return 'Só o administrador do cliente altera a vida útil.'
  if (response?.status === 404) return 'Referência não encontrada.'
  return mensagemDoCodigo(response?.data?.code, fallback)
}

/** Rótulo curto da referência: "Marca Modelo", "Marca em Categoria" ou "Categoria X". */
export function rotuloDaReferencia(r: Pick<ReferenciaVidaUtil, 'nivel' | 'marca' | 'modelo' | 'categoriaNome'>) {
  if (r.nivel === 'marca_modelo') return `${r.marca ?? ''} ${r.modelo ?? ''}`.trim()
  if (r.nivel === 'marca_categoria') return `${r.marca ?? ''} em ${r.categoriaNome ?? 'categoria'}`
  return `Categoria ${r.categoriaNome ?? ''}`.trim()
}

/** Story 32.7: a vida útil usada e de onde veio (referência e fonte), sem quebrar com o backend antigo (sem os campos novos). */
export function vidaUtilTexto(a: Aquisicao) {
  const anos = `${a.vidaUtilAnos} ${a.vidaUtilAnos === 1 ? 'ano' : 'anos'}`
  const origem = a.vidaUtilOrigem ?? (a.vidaUtilInformadaAnos ? 'equipamento' : 'padrao')
  if (origem === 'padrao') return `${anos} (padrão)`
  if (origem === 'equipamento') return anos
  const detalhe = [a.vidaUtilReferencia, a.vidaUtilFonte ? fonteLabel(a.vidaUtilFonte) : null].filter(Boolean).join(', ')
  return `${anos} (${origemLabel(origem)}${detalhe ? ': ' + detalhe : ''})`
}
