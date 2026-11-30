const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Valor em reais (R$ 1.234,56); nulo vira "—". */
export const formatBRL = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? '—' : moneyFormat.format(Number(value)))

/**
 * Lê o valor digitado em reais ("1.234,56", "1234.56", "R$ 10") e devolve o número com 2 casas, ou null se não for
 * um valor válido (negativo, vazio ou com mais de 2 casas).
 */
export function parseBRL(text: string): number | null {
  const clean = text.replace(/R\$|\s/g, '')
  if (!clean) return null
  const normalized = clean.includes(',') ? clean.replaceAll('.', '').replace(',', '.') : clean
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  return Math.round(Number(normalized) * 100) / 100
}
