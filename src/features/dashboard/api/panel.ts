import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { dashboardIndicatorsWindow } from './dashboard'
import type { NotDoneVisits, PartReplacementEquipment, RecurrentEquipments, TicketRatings } from './reports'

/**
 * Consultas extras do painel (Epic 31) para a faixa Avisos. Só o administrador chama (os endpoints são dele); cada uma
 * tem estado próprio, então a falha de uma não derruba as outras. As chaves começam com "dashboard-extra": a
 * atualização automática da tela cheia refaz todas.
 */
export function useDashboardExtras(enabled: boolean) {
  const params = dashboardIndicatorsWindow()
  const notDone = useQuery({ queryKey: ['dashboard-extra', 'nao-realizadas', params.desde], enabled, queryFn: async () => (await apiClient.get<NotDoneVisits>('/relatorios/visitas-nao-realizadas', { params })).data })
  const ratings = useQuery({ queryKey: ['dashboard-extra', 'avaliacoes', params.desde], enabled, queryFn: async () => (await apiClient.get<TicketRatings>('/relatorios/avaliacoes-chamados', { params })).data })
  const recurrent = useQuery({ queryKey: ['dashboard-extra', 'reincidentes'], enabled, queryFn: async () => (await apiClient.get<RecurrentEquipments>('/relatorios/reincidentes')).data })
  const parts = useQuery({ queryKey: ['dashboard-extra', 'pecas', params.desde], enabled, queryFn: async () => (await apiClient.get<PartReplacementEquipment[]>('/relatorios/trocas-pecas', { params: { ...params, n: 100 } })).data })
  return { notDone, ratings, recurrent, parts }
}
