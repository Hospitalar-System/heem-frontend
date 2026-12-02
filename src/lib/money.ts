const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const moneyInputFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Valor em reais (R$ 1.234,56); nulo vira "—". */
export const formatBRL = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? '—' : moneyFormat.format(Number(value)))

/** Valor para dentro de um campo: "1.250,50" (pt-BR, 2 casas, sem o símbolo). */
export const formatMoneyInput = (value: number) => moneyInputFormat.format(value)

/**
 * Lê um número digitado em pt-BR ou com ponto: aceita vírgula ou ponto como decimal e o outro como milhar.
 * "1.250,50" e "1,250.50" = 1250,5; "1250,5" e "1250.5" = 1250,5; "1.250" (grupos de 3) = 1250; "R$ 10" = 10.
 * Devolve null se vazio, negativo, com letras ou com mais casas do que `maxDecimals`.
 */
export function parseDecimal(text: string, maxDecimals = 2): number | null {
  const clean = text.replace(/R\$|\s/g, '')
  if (!clean || !/^[\d.,]+$/.test(clean)) return null
  const lastComma = clean.lastIndexOf(',')
  const lastDot = clean.lastIndexOf('.')
  let integer: string
  let decimals = ''
  if (lastComma >= 0 && lastDot >= 0) {
    // os dois: o que vem por último é o decimal
    const decimalIndex = Math.max(lastComma, lastDot)
    integer = clean.slice(0, decimalIndex).replace(/[.,]/g, '')
    decimals = clean.slice(decimalIndex + 1)
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? ',' : '.'
    const parts = clean.split(sep)
    // um separador repetido ("1.250.000") ou grupo de 3 depois dele com milhar antes ("1.250") é milhar
    if (sep === ',' && parts.length > 2) return null
    const milhar = parts.length > 2 || (sep === '.' && /^\d{1,3}$/.test(parts[0]) && parts[1].length === 3 && maxDecimals < 3)
    if (milhar) integer = parts.join('')
    else { integer = parts[0]; decimals = parts[1] }
  } else integer = clean
  if (!/^\d+$/.test(integer) || (decimals !== '' && !/^\d+$/.test(decimals)) || decimals.length > maxDecimals) return null
  const value = Number(`${integer}${decimals ? `.${decimals}` : ''}`)
  const factor = 10 ** maxDecimals
  return Math.round(value * factor) / factor
}

/** Valor em reais digitado: até 2 casas (veja `parseDecimal`). */
export const parseBRL = (text: string): number | null => parseDecimal(text, 2)
