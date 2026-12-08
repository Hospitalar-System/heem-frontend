/**
 * Faixas do medidor de Disponibilidade, num só lugar: no futuro o cliente vai configurar a meta. Cada faixa começa no seu
 * mínimo (inclusive). A palavra de estado acompanha a cor para ela não ser o único sinal.
 */
export const FAIXAS_DE_DISPONIBILIDADE = [
  { minimo: 95, cor: 'var(--primary)', estado: 'Ótimo' },
  { minimo: 85, cor: 'var(--faixa-amarela)', estado: 'Atenção' },
  { minimo: 75, cor: 'var(--faixa-laranja)', estado: 'Ruim' },
  { minimo: 0, cor: 'var(--danger)', estado: 'Crítico' },
] as const

/** A faixa usa o mesmo arredondamento de uma casa do número exibido (94,96 aparece "95%" e conta como 95). */
export function faixaDe(percentual: number) {
  const exibido = Math.round(percentual * 10) / 10
  return FAIXAS_DE_DISPONIBILIDADE.find((faixa) => exibido >= faixa.minimo) ?? FAIXAS_DE_DISPONIBILIDADE[FAIXAS_DE_DISPONIBILIDADE.length - 1]
}
