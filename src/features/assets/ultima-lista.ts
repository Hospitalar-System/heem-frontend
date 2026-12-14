/** Guarda os filtros e a página da lista de equipamentos, para a ficha voltar ao mesmo lugar. */
const CHAVE = 'veron.equipamentos.lista'

export function lembrarLista(search: string) {
  sessionStorage.setItem(CHAVE, search)
}

export function enderecoDaLista() {
  const search = sessionStorage.getItem(CHAVE)
  return search ? `/assets?${search}` : '/assets'
}
