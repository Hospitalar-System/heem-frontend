import { ANOS_MAX, ANOS_MIN, FONTES, fonteLabels, LOTE_MAX, type ReferenciaInput } from '../api/vida-util'

/** Sem acento, minúsculas e espaços colapsados (mesma regra do servidor para marca e modelo). */
export const chave = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

export const CABECALHO = ['marca', 'modelo', 'categoria', 'vida_util_anos', 'fonte', 'observacao'] as const

/** Modelo para baixar: CSV com ponto e vírgula (abre direto no Excel em português) e BOM. */
const BOM = String.fromCharCode(0xfeff)
export const MODELO_CSV = `${BOM}${CABECALHO.join(';')}\r\nPhilips;MX450;;12;fim_suporte_fabricante;Fim de suporte anunciado pelo fabricante\r\nPhilips;;Monitor multiparamétrico;10;referencia_hospitalar;\r\n;;Bomba de infusão;8;receita_federal;\r\n`

/**
 * O "CSV (separado por vírgulas)" do Excel em português sai em Windows-1252, não em UTF-8: sem isto os acentos se
 * perdem e a categoria não é encontrada.
 */
export function decodificarCsv(bytes: ArrayBuffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** Lê CSV com `;` ou `,`, aspas duplas e BOM; ignora linhas em branco. */
export function lerCsv(texto: string): string[][] {
  const limpo = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto
  const primeira = limpo.split(/\r?\n/, 1)[0] ?? ''
  const separador = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ';' : ','
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let aspas = false
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i]
    if (aspas) {
      if (c === '"' && limpo[i + 1] === '"') { campo += '"'; i++ } else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === separador) { linha.push(campo); campo = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpo[i + 1] === '\n') i++
      linha.push(campo); campo = ''
      if (linha.some((v) => v.trim() !== '')) linhas.push(linha)
      linha = []
    } else campo += c
  }
  linha.push(campo)
  if (linha.some((v) => v.trim() !== '')) linhas.push(linha)
  return linhas
}

export interface LinhaPlanilha { linha: number; dados?: ReferenciaInput; erro?: string }
export interface PlanilhaLida { linhas: LinhaPlanilha[]; erroGeral?: string }

const fontePorTexto = (valor: string) => {
  if (!valor.trim()) return 'manual'
  const k = chave(valor).replaceAll(' ', '_')
  const porRotulo = FONTES.find((f) => chave(fonteLabels[f]).replaceAll(' ', '_') === k)
  return (FONTES as readonly string[]).includes(k) ? k : porRotulo
}

/**
 * Converte a planilha em linhas de cadastro. A categoria vem pelo nome (sem acento nem caixa) e vira o id; linha com
 * problema fica marcada com o erro e não vai ao servidor. O número da linha é o da planilha (cabeçalho = 1).
 */
export function converterPlanilha(texto: string, categorias: { id: string; nome: string }[]): PlanilhaLida {
  const tabela = lerCsv(texto)
  if (tabela.length === 0) return { linhas: [], erroGeral: 'A planilha está vazia.' }
  const cabecalho = tabela[0].map((c) => chave(c).replaceAll(' ', '_'))
  const falta = ['vida_util_anos'].filter((c) => !cabecalho.includes(c))
  if (falta.length > 0 || !cabecalho.some((c) => ['marca', 'modelo', 'categoria'].includes(c))) {
    return { linhas: [], erroGeral: `Cabeçalho inválido. Use as colunas: ${CABECALHO.join(', ')}.` }
  }
  const indice = (nome: string) => cabecalho.indexOf(nome)
  const porNome = new Map(categorias.map((c) => [chave(c.nome), c.id]))
  const corpo = tabela.slice(1)
  if (corpo.length === 0) return { linhas: [], erroGeral: 'A planilha não tem linhas de dados.' }
  if (corpo.length > LOTE_MAX) return { linhas: [], erroGeral: `A planilha tem ${corpo.length} linhas; o limite é ${LOTE_MAX} por vez.` }
  const valor = (cols: string[], nome: string) => (indice(nome) >= 0 ? (cols[indice(nome)] ?? '').trim() : '')
  const linhas = corpo.map((cols, i): LinhaPlanilha => {
    const linha = i + 2
    const marca = valor(cols, 'marca')
    const modelo = valor(cols, 'modelo')
    const nomeCategoria = valor(cols, 'categoria')
    const anosTexto = valor(cols, 'vida_util_anos')
    const anos = Number(anosTexto.replace(',', '.'))
    if (anosTexto === '' || !Number.isInteger(anos) || anos < ANOS_MIN || anos > ANOS_MAX) return { linha, erro: `Vida útil deve ser um número inteiro de ${ANOS_MIN} a ${ANOS_MAX} anos.` }
    const fonte = fontePorTexto(valor(cols, 'fonte'))
    if (!fonte) return { linha, erro: 'Fonte desconhecida. Use manual, fim_suporte_fabricante, referencia_hospitalar, receita_federal ou ajuste_cliente.' }
    let categoriaId: string | null = null
    if (nomeCategoria) {
      categoriaId = porNome.get(chave(nomeCategoria)) ?? null
      if (!categoriaId) return { linha, erro: `Categoria "${nomeCategoria}" não encontrada.` }
    }
    if (!marca && modelo) return { linha, erro: 'O modelo exige a marca.' }
    if (marca && modelo && categoriaId) return { linha, erro: 'Use marca e modelo, marca e categoria ou só a categoria (não os três).' }
    if (!marca && !categoriaId) return { linha, erro: 'Informe marca e modelo, marca e categoria, ou a categoria.' }
    if (marca && !modelo && !categoriaId) return { linha, erro: 'Informe o modelo ou a categoria da marca.' }
    return { linha, dados: { marca: marca || null, modelo: modelo || null, categoriaId, anos, fonte, observacao: valor(cols, 'observacao') || null } }
  })
  return { linhas }
}
