/** Só os dígitos do DDD e do número (sem o +55). Aceita colagem com ou sem +55 e com pontuação. */
export function digitosDoTelefone(texto: string): string {
  const digitos = texto.replace(/\D/g, '')
  const comPais = texto.trim().startsWith('+') || digitos.length > 11
  return (comPais && digitos.startsWith('55') ? digitos.slice(2) : digitos).slice(0, 11)
}

/**
 * Máscara só visual: +55 (51) 90000-0000 (celular) ou +55 (51) 3333-4444 (fixo), aplicada enquanto a pessoa digita.
 * O parêntese e o espaço depois do DDD só aparecem com o primeiro dígito do número, para o Backspace poder apagar.
 */
export function formatarTelefone(texto: string): string {
  const d = digitosDoTelefone(texto)
  if (!d) return ''
  const ddd = d.slice(0, 2)
  const numero = d.slice(2)
  if (!numero) return `+55 (${ddd}`
  const corte = numero.length > 8 ? 5 : 4
  const corpo = numero.length > corte ? `${numero.slice(0, corte)}-${numero.slice(corte)}` : numero
  return `+55 (${ddd}) ${corpo}`
}

/** Telefone completo: DDD mais 8 (fixo) ou 9 (celular) dígitos. */
export function telefoneCompleto(texto: string): boolean {
  const n = digitosDoTelefone(texto).length
  return n === 10 || n === 11
}
