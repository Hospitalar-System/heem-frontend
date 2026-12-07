import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'
import { contratosKey } from './contratos'

/** Story 38.2: cobertura do contrato (equipamentos, setor ou categoria) e o selo do equipamento. */
export type TipoAlvo = 'equipamento' | 'setor' | 'categoria'
export const TIPOS_ALVO: { value: TipoAlvo; label: string; plural: string }[] = [
  { value: 'equipamento', label: 'Equipamento', plural: 'Equipamentos' },
  { value: 'setor', label: 'Setor', plural: 'Setores' },
  { value: 'categoria', label: 'Categoria', plural: 'Categorias' },
]
export const tipoAlvoLabel = (t: string) => TIPOS_ALVO.find((x) => x.value === t)?.label ?? t

export interface ItemCobertura { tipo: TipoAlvo; alvoId: string; nome?: string | null }
export interface EquipamentoCoberto { id: string; codigo: string; nome: string; setorNome?: string | null }
export interface ImportacaoCobertura { adicionados: number; jaCobertos: number; naoEncontrados: string[] }
export interface EquipamentoContrato { id: string; codigo: string; nome: string; setorNome: string; hospitalId: string; contratoId?: string | null; fornecedorId?: string | null; fornecedorNome?: string | null; vigenciaFim?: string | null }
export interface SeloCobertura {
  coberto: boolean
  contratoId?: string | null
  identificacao?: string | null
  fornecedorId?: string | null
  fornecedorNome?: string | null
  contatoNome?: string | null
  contatoEmail?: string | null
  contatoTelefone?: string | null
  vigenciaFim?: string | null
}

export type FiltroContrato = 'com' | 'sem' | 'vencendo'
export const FILTROS_CONTRATO: { value: '' | FiltroContrato; label: string }[] = [
  { value: '', label: 'Contrato: todos' }, { value: 'com', label: 'Com contrato' }, { value: 'sem', label: 'Sem contrato' }, { value: 'vencendo', label: 'Contrato vencendo' },
]

export function useCobertura(contratoId: string, enabled = true) {
  return useQuery({ queryKey: [...contratosKey, 'cobertura', contratoId], queryFn: async () => (await apiClient.get<ItemCobertura[]>(`/contratos/${contratoId}/cobertura`)).data, enabled: enabled && Boolean(contratoId) })
}

export function useEquipamentosCobertos(contratoId: string, page: { pagina: number; tamanho: number }, enabled = true) {
  return usePagedQuery<EquipamentoCoberto>([...contratosKey, 'cobertos', contratoId], `/contratos/${contratoId}/cobertura/equipamentos`, { ...page }, enabled && Boolean(contratoId))
}

function useInvalidarCobertura() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: contratosKey })
}

export function useSalvarCobertura(contratoId: string) {
  const invalidar = useInvalidarCobertura()
  return useMutation({
    mutationFn: async (itens: ItemCobertura[]) => (await apiClient.put<ItemCobertura[]>(`/contratos/${contratoId}/cobertura`, { itens: itens.map(({ tipo, alvoId }) => ({ tipo, alvoId })) })).data,
    onSuccess: invalidar,
  })
}

export function useImportarCobertura(contratoId: string) {
  const invalidar = useInvalidarCobertura()
  return useMutation({
    mutationFn: async (codigos: string[]) => (await apiClient.post<ImportacaoCobertura>(`/contratos/${contratoId}/cobertura/importar`, { codigos })).data,
    onSuccess: invalidar,
  })
}

/** Equipamentos com, sem ou com contrato vencendo (Admin); hospital e setor opcionais. */
export function useEquipamentosPorContrato(filtros: { hospitalId?: string; setorId?: string; situacao: FiltroContrato | '' }, page: { pagina: number; tamanho: number }) {
  return usePagedQuery<EquipamentoContrato>([...contratosKey, 'equipamentos'], '/contratos/equipamentos', { ...filtros, ...page }, filtros.situacao !== '')
}

/** Selo do equipamento: sem contrato terceirizado vigente `coberto` é false. Admin e técnico do hospital; o interno não consulta. */
export function useSeloEquipamento(equipamentoId: string, enabled = true) {
  return useQuery({
    queryKey: [...contratosKey, 'selo', equipamentoId],
    queryFn: async () => (await apiClient.get<SeloCobertura>(`/contratos/equipamentos/${equipamentoId}/cobertura`)).data,
    enabled: enabled && Boolean(equipamentoId),
    retry: false,
  })
}

const errorMessages: Record<string, string> = {
  EQUIPAMENTO_JA_COBERTO: 'Um dos equipamentos já é coberto por outro contrato terceirizado vigente.',
  ALVO_INVALIDO: 'Um dos itens escolhidos não existe neste hospital.',
  CONTRATO_ENCERRADO: 'O contrato está encerrado e não pode mais ser alterado.',
}

export function coberturaErrorMessage(error: unknown, fallback = 'Não foi possível salvar a cobertura.') {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { code?: string; detail?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.data?.detail) return response.data.detail
  }
  return fallback
}

/** Contato do fornecedor do selo (nome, telefone e e-mail), em uma linha. */
export const contatoDoSelo = (s: SeloCobertura) => [s.contatoNome, s.contatoTelefone, s.contatoEmail].filter(Boolean).join(' · ')
