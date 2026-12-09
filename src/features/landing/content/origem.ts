import type { Interesse } from './vitrine'

/**
 * Seção da página de onde o pedido de demonstração foi aberto. Lista fixa, a mesma validada pelo backend
 * (`secaoOrigem` em POST /public/leads). Viaja só no envio do formulário: sem cookie, sem localStorage, sem terceiros.
 */
export const secoesDeOrigem = [
  'hero',
  'caixa-de-pergunta',
  'do-chamado-ao-custo',
  'na-pratica',
  'para-quem',
  'recursos',
  'conformidade',
  'faq',
  'contato',
  'menu',
  'rodape',
] as const

export type SecaoOrigem = (typeof secoesDeOrigem)[number]

/** Abre o formulário de demonstração, com o interesse e a seção de origem quando conhecidos. */
export type Agendar = (interesse?: Interesse, secao?: SecaoOrigem) => void
