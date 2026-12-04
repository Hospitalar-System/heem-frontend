import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'

/** Story 33.1/33.2: notificação do usuário logado (só as próprias). */
export interface Notificacao {
  id: string
  /** chamado_aberto | chamado_aberto_automatico | chamado_atribuido | chamado_pronto_para_resolver | sla_vencido | ot_agendada | ots_agendadas | plano_preventivo_pendente | documento_vencendo | estoque_alertas */
  tipo: string
  titulo: string
  texto: string
  /** chamado | ordem_trabalho | equipamento | campanha | estoque */
  alvoTipo: string | null
  alvoId: string | null
  /** Rota sugerida pelo backend; o web usa `rotaDaNotificacao` (as rotas do web são outras). */
  link: string | null
  criadaEm: string
  lidaEm: string | null
}

const chave = ['notificacoes'] as const
export const TAMANHO_PAGINA_NOTIFICACOES = 20

/** Contagem de não lidas: a cada minuto e ao voltar o foco para a aba. */
export function useContagemNotificacoes() {
  return useQuery({
    queryKey: [...chave, 'contagem'],
    queryFn: async () => (await apiClient.get<{ naoLidas: number } | undefined>('/notificacoes/contagem')).data?.naoLidas ?? 0,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
}

export function useNotificacoes(enabled: boolean) {
  return useQuery({
    queryKey: [...chave, 'lista'],
    queryFn: async () => {
      const data = (await apiClient.get<Notificacao[]>('/notificacoes', { params: { pagina: 0, tamanho: 20 } })).data
      return Array.isArray(data) ? data : []
    },
    enabled,
  })
}

/** Lista paginada da central; a próxima página só é buscada por ação do usuário. */
export function useCentralNotificacoes() {
  return useInfiniteQuery({
    queryKey: [...chave, 'central'],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const data = (await apiClient.get<Notificacao[]>('/notificacoes', {
        params: { pagina: pageParam, tamanho: TAMANHO_PAGINA_NOTIFICACOES },
      })).data
      return Array.isArray(data) ? data : []
    },
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < TAMANHO_PAGINA_NOTIFICACOES) return undefined
      const previousIds = new Set(allPages.slice(0, -1).flatMap((page) => page.map(({ id }) => id)))
      if (!lastPage.some(({ id }) => !previousIds.has(id))) return undefined
      return allPages.length
    },
  })
}

function useInvalidar() {
  const client = useQueryClient()
  return () => { void client.invalidateQueries({ queryKey: chave }) }
}

export function useMarcarLida() {
  const invalidar = useInvalidar()
  return useMutation({ mutationFn: async (id: string) => { await apiClient.post(`/notificacoes/${id}/lida`) }, onSuccess: invalidar })
}

export function useMarcarTodasLidas() {
  const invalidar = useInvalidar()
  return useMutation({ mutationFn: async () => (await apiClient.post<{ marcadas: number }>('/notificacoes/lidas')).data, onSuccess: invalidar })
}

/**
 * Rota do web para o item da notificação, pelo tipo e id do alvo (o `link` do backend usa rotas que o web não tem).
 * Sem alvo conhecido, `null`: o clique só marca como lida.
 */
export function rotaDaNotificacao(n: Pick<Notificacao, 'alvoTipo' | 'alvoId'>): string | null {
  const id = n.alvoId ? encodeURIComponent(n.alvoId) : null
  switch (n.alvoTipo) {
    case 'chamado': return id ? `/tickets/${id}` : '/tickets'
    case 'ordem_trabalho': return id ? `/work-orders/${id}` : '/work-orders'
    case 'equipamento': return id ? `/assets/${id}` : '/assets'
    case 'campanha': return id ? `/work-orders/campanhas/${id}` : '/work-orders/campanhas'
    case 'estoque': return '/estoque/alertas'
    case 'requisicao': return id ? `/estoque/requisicoes/${id}` : '/estoque/requisicoes'
    default: return null
  }
}

/** "agora", "há 5 min", "há 3 h", "há 2 dias". */
export function haQuantoTempo(iso: string, agora = Date.now()): string {
  const min = Math.max(0, Math.floor((agora - Date.parse(iso)) / 60_000))
  if (Number.isNaN(min)) return ''
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.floor(h / 24)
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`
}

export const contagemExibida = (n: number) => (n > 99 ? '99+' : String(n))
