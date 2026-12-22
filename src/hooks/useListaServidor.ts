import { keepPreviousData, useQuery, type QueryKey } from '@tanstack/react-query'
import { useMemo } from 'react'
import { apiClient } from '@/lib/axios'
import { readTotalCount } from '@/lib/pagination'
import { LISTA_VAZIA, semAcentoMinusculo, useDebouncedValue } from '@/hooks/useFiltroLocal'

interface Opcoes<T> {
  queryKey: QueryKey
  path: string
  /** Filtros fixos do recurso (categoria, ativo...). Indefinidos e vazios não vão na URL. */
  params?: Record<string, unknown>
  /** Texto digitado; vai ao servidor como `q` depois do debounce. */
  busca?: string
  /** Página 1-based e tamanho (os da URL, via `usePaginationParams`). */
  page: number
  size: number
  /** Texto pesquisável de uma linha: só usado se o backend ainda não pagina nem busca (modo compatível). */
  textoDe: (linha: T) => string
  enabled?: boolean
}

interface RespostaLista<T> {
  linhas: T[]
  /** Total do header `X-Total-Count`; ausente quando o backend é antigo e devolveu a lista inteira. */
  totalServidor: number | undefined
}

/**
 * Lista com busca e paginação no servidor (`q`, `pagina` 0-based e `tamanho`, total em `X-Total-Count`).
 * Compatível com o backend antigo: sem o header a lista veio inteira, então a busca e a página são aplicadas
 * aqui, no navegador, e a tela continua como era.
 */
export function useListaServidor<T>({ queryKey, path, params = {}, busca = '', page, size, textoDe, enabled = true }: Opcoes<T>) {
  const termo = useDebouncedValue(busca.trim())
  const query = useQuery({
    queryKey: [...queryKey, params, termo, page, size],
    queryFn: async (): Promise<RespostaLista<T>> => {
      const enviados = Object.fromEntries(Object.entries({ ...params, q: termo, pagina: page - 1, tamanho: size })
        .filter(([, valor]) => valor !== undefined && valor !== ''))
      const response = await apiClient.get<T[]>(path, { params: enviados })
      const cabecalho = readTotalCount(response.headers, -1)
      return { linhas: response.data, totalServidor: cabecalho < 0 ? undefined : cabecalho }
    },
    placeholderData: keepPreviousData,
    enabled,
  })

  const resposta = query.data
  const legado = resposta !== undefined && resposta.totalServidor === undefined
  const alvo = semAcentoMinusculo(termo)
  const { itens, total } = useMemo(() => {
    if (!resposta) return { itens: LISTA_VAZIA as readonly T[], total: 0 }
    if (!legado) return { itens: resposta.linhas, total: resposta.totalServidor ?? resposta.linhas.length }
    const termos = alvo.split(/\s+/).filter(Boolean)
    const filtradas = termos.length === 0
      ? resposta.linhas
      : resposta.linhas.filter((linha) => { const texto = semAcentoMinusculo(textoDe(linha)); return termos.every((t) => texto.includes(t)) })
    const inicio = (page - 1) * size
    return { itens: filtradas.slice(inicio, inicio + size), total: filtradas.length }
  // textoDe é estável por tela (função definida fora do render ou memorizada)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resposta, legado, alvo, page, size])

  // `pronto`: o total já é o da página pedida (não é o 0 do carregamento inicial nem o da página anterior);
  // sem isso o clamp joga um link direto (?pagina=3) de volta para a página 1 enquanto a lista carrega.
  return { ...query, itens: itens as T[], total, pronto: query.data !== undefined && !query.isPlaceholderData }
}
