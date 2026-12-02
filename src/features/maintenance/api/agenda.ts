import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'

/** Story 27.1 (Epic 27): agenda das preventivas, GET /agenda-preventivas (período de até 62 dias). */
export type AgendaSituacao = 'em_dia' | 'atrasada' | 'concluida' | 'nao_realizada' | 'prevista'

export interface AgendaItem {
  /** ot | previsao */
  tipo: string
  /** Dia (AAAA-MM-DD): a data agendada da OT ou a data prevista do plano. */
  data: string
  situacao: string
  /** plano | campanha | avulsa */
  origem: string
  otId?: string | null
  codigo?: string | null
  /** Só na OT: agendada, em_execucao, concluida ou nao_realizada. */
  status?: string | null
  planoId?: string | null
  campanhaId?: string | null
  equipamentoId: string
  equipamentoCodigo: string
  equipamentoNome: string
  setorId: string
  hospitalId: string
  tecnicoId?: string | null
}

export interface Agenda { desde: string; ate: string; itens: AgendaItem[]; /** A agenda passou do limite e foi cortada. */ truncado: boolean }
export interface AgendaFiltros { desde: string; ate: string; hospitalId?: string; setorId?: string; tecnicoId?: string }

export const agendaKey = ['agenda-preventivas'] as const

export function useAgenda(filtros: AgendaFiltros) {
  const params = { desde: filtros.desde, ate: filtros.ate, ...(filtros.hospitalId ? { hospitalId: filtros.hospitalId } : {}), ...(filtros.setorId ? { setorId: filtros.setorId } : {}), ...(filtros.tecnicoId ? { tecnicoId: filtros.tecnicoId } : {}) }
  return useQuery({ queryKey: [...agendaKey, params], queryFn: async () => (await apiClient.get<Agenda>('/agenda-preventivas', { params })).data })
}

export const situacaoAgendaLabels: Record<string, string> = { em_dia: 'Agendada', atrasada: 'Atrasada', concluida: 'Concluída', nao_realizada: 'Não realizada', prevista: 'Previsão do plano' }
/** Situação que o front ainda não conhece: mostra crua, sem quebrar. */
export const situacaoAgendaLabel = (value: string) => situacaoAgendaLabels[value] ?? value.replaceAll('_', ' ')
export const origemAgendaLabels: Record<string, string> = { plano: 'Rotina', campanha: 'Campanha', avulsa: 'Avulsa' }
export const origemAgendaLabel = (value: string) => origemAgendaLabels[value] ?? value.replaceAll('_', ' ')

// ---- calendário (semana começa na segunda, como o backend) ----------------------------------------------------------

export const isoDia = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const parseDia = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d) }
export const somaDias = (date: Date, dias: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + dias)

/** Dias da grade do mês: da segunda-feira anterior ao dia 1 até o domingo depois do último dia (35 ou 42 dias). */
export function diasDoMes(ano: number, mes: number): Date[] {
  const primeiro = new Date(ano, mes, 1)
  const ultimo = new Date(ano, mes + 1, 0)
  const inicio = somaDias(primeiro, -((primeiro.getDay() + 6) % 7))
  const fim = somaDias(ultimo, (7 - ultimo.getDay()) % 7)
  const dias: Date[] = []
  for (let d = inicio; d <= fim; d = somaDias(d, 1)) dias.push(d)
  return dias
}

const errorMessages: Record<string, string> = { PERIODO_INVALIDO: 'Período inválido: a agenda vai até 62 dias.' }
export function agendaErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const code = (error as { response?: { data?: { code?: string } } }).response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
  }
  return 'Não foi possível carregar a agenda.'
}
