import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import { usePagedQuery } from '@/lib/pagination'
import type { Hospital } from '@/features/assets/types'
import type { TenantUser, TenantUserInput } from '../types'

const key = ['tenant-users'] as const
export function useTenantUsers(enabled = true) { return useQuery({ queryKey: key, queryFn: async () => (await apiClient.get<TenantUser[]>('/users')).data, enabled }) }
/** Usuários paginados no servidor (`pagina` 0-based, total em X-Total-Count). */
export function useTenantUsersPage(params: { pagina: number; tamanho: number; role?: string; ativo?: boolean }) {
  return usePagedQuery<TenantUser>([...key, 'list'], '/users', { ...params })
}
export function useTenantUser(id: string) { return useQuery({ queryKey: [...key, id], queryFn: async () => (await apiClient.get<TenantUser>(`/users/${id}`)).data, enabled: Boolean(id) }) }
export function useUserHospitals(userId: string) { return useQuery({ queryKey: [...key, userId, 'hospitals'], queryFn: async () => (await apiClient.get<string[]>(`/users/${userId}/hospitais`)).data, enabled: Boolean(userId) }) }
export function useUserHospitalLinks(users: TenantUser[]) {
  return useQueries({ queries: users.map((user) => ({ queryKey: [...key, user.id, 'hospitals'], queryFn: async () => (await apiClient.get<string[]>(`/users/${user.id}/hospitais`)).data })) })
}
export function useHospitalChoices() { return useQuery({ queryKey: ['hospitals'], queryFn: async () => (await apiClient.get<Hospital[]>('/hospitais')).data }) }
/** CREA só existe para técnico (400 nos demais papéis). Na edição, vazio vira '' para limpar (null = não mexe no CREA atual); no cadastro, vazio é omitido. */
function creaField(data: TenantUserInput, editing: boolean) {
  if (data.role !== 'tecnico') return {}
  const crea = data.crea?.trim() ?? ''
  return crea || editing ? { crea } : {}
}
function withoutCrea(data: TenantUserInput) { const rest = { ...data }; delete rest.crea; return rest }
export function useSaveTenantUser() {
  const client = useQueryClient()
  return useMutation({ mutationFn: async ({ id, data }: { id?: string; data: TenantUserInput }) => id ? (await apiClient.put<TenantUser>(`/users/${id}`, { nome: data.nome, email: data.email, role: data.role, ...creaField(data, true) })).data : (await apiClient.post<TenantUser>('/users', { ...withoutCrea(data), ...creaField(data, false) })).data, onSuccess: () => client.invalidateQueries({ queryKey: key }) })
}
/** OTs ainda abertas do técnico em cada hospital (o total vem no X-Total-Count). */
export function useOpenWorkOrderCounts(tecnicoId: string, hospitalIds: string[]) {
  return useQueries({ queries: hospitalIds.map((hospitalId) => ({ queryKey: [...key, tecnicoId, 'open-work-orders', hospitalId], staleTime: 0, queryFn: async () => (await Promise.all(['agendada', 'em_execucao'].map(async (status) => Number((await apiClient.get('/ordens-trabalho', { params: { tecnicoId, hospitalId, status, tamanho: 1 } })).headers['x-total-count'] ?? 0)))).reduce((total, count) => total + count, 0) })) })
}
export function useSetUserHospitals() {
  const client = useQueryClient()
  return useMutation({ mutationFn: async ({ userId, hospitalId, attach }: { userId: string; hospitalId: string; attach: boolean }) => attach ? apiClient.post(`/users/${userId}/hospitais/${hospitalId}`) : apiClient.delete(`/users/${userId}/hospitais/${hospitalId}`), onSuccess: (_data, vars) => { client.invalidateQueries({ queryKey: [...key, vars.userId, 'hospitals'] }); client.invalidateQueries({ queryKey: key }) } })
}
export function useDeactivateUser() {
  const client = useQueryClient()
  return useMutation({ mutationFn: async (id: string) => apiClient.post(`/users/${id}/desativar`), onSuccess: () => client.invalidateQueries({ queryKey: key }) })
}

export function useAnonymizeUserCpf() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => apiClient.post(`/users/${id}/anonimizar-cpf`),
    onSuccess: async (_data, id) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: [...key, id] }),
      ])
    },
  })
}
