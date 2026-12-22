/**
 * Termo de busca de documento com máscara: se o texto for só dígitos, ponto, barra, hífen e espaços e tiver 3 ou mais
 * dígitos (ex.: "00.000.000/0001-91"), devolve só os dígitos, que é como o CNPJ fica guardado. Qualquer outro texto
 * (nome, número de contrato com letras) segue como foi digitado. O campo da tela mantém o que a pessoa digitou.
 */
export function termoDeBuscaComCnpj(texto: string): string {
  const aparado = texto.trim()
  if (!/^[\d./\-\s]+$/.test(aparado)) return texto
  const digitos = aparado.replace(/\D/g, '')
  return digitos.length >= 3 ? digitos : texto
}
