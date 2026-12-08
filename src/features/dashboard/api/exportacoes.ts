import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchPaged } from '@/lib/pagination'

/** Story 39.2: uma exportação pedida pelo próprio usuário (GET /relatorios/exportacoes). */
export interface ExportacaoItem {
  id: string
  conteudo: string
  formato: string
  tema?: string | null
  status: 'pendente' | 'concluido' | 'falhou'
  solicitadoEm: string
  nivel?: string | null
  orientacao?: string | null
  urlDownload?: string | null
}

export const MINHAS_EXPORTACOES_KEY = 'minhas-exportacoes'

/** As mais recentes primeiro; `pagina` começa em 0. Enquanto houver uma sendo gerada, consulta de novo. */
export function useMinhasExportacoes(conteudo: string | undefined, page: { pagina: number; tamanho: number }) {
  const params = { ...(conteudo ? { conteudo } : {}), ...page }
  return useQuery({
    queryKey: [MINHAS_EXPORTACOES_KEY, params],
    queryFn: () => fetchPaged<ExportacaoItem>('/relatorios/exportacoes', params),
    placeholderData: keepPreviousData,
    refetchInterval: (state) => (state.state.data?.items.some((item) => item.status === 'pendente') && state.state.dataUpdateCount < 60 ? 5000 : false),
  })
}
