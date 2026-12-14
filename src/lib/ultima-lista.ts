/**
 * Guarda o endereço (com página e filtros) da última lista visitada, para o link de voltar da tela de detalhe
 * levar ao mesmo lugar.
 */
export type Lista = 'equipamentos' | 'chamados' | 'ots'

const PADRAO: Record<Lista, string> = { equipamentos: '/assets', chamados: '/tickets', ots: '/work-orders' }
const chave = (lista: Lista) => `veron.lista.${lista}`

export function lembrarLista(lista: Lista, pathname: string, search: string) {
  sessionStorage.setItem(chave(lista), search ? `${pathname}?${search}` : pathname)
}

export function enderecoDaLista(lista: Lista) {
  return sessionStorage.getItem(chave(lista)) ?? PADRAO[lista]
}
