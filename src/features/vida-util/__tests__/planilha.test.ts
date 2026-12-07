import { describe, expect, it } from 'vitest'
import { chave, converterPlanilha, lerCsv, MODELO_CSV, decodificarCsv } from '../utils/planilha'
import { vidaUtilTexto } from '../api/vida-util'

const categorias = [{ id: 'c-1', nome: 'Monitor multiparamétrico' }, { id: 'c-2', nome: 'Bomba de infusão' }]

describe('planilha de vida útil (Story 32.7)', () => {
  it('chave ignora acento, maiúsculas e espaços', () => {
    expect(chave('  PHILÍPS   Médical ')).toBe('philips medical')
  })

  it('lê CSV com ponto e vírgula, vírgula, aspas e BOM, ignorando linhas em branco', () => {
    expect(lerCsv('a;b;c\r\n1;"x;y";3\r\n\r\n')).toEqual([['a', 'b', 'c'], ['1', 'x;y', '3']])
    expect(lerCsv('a,b\n"1,5","diz ""oi"""')).toEqual([['a', 'b'], ['1,5', 'diz "oi"']])
    expect(lerCsv(`${String.fromCharCode(0xfeff)}marca;modelo\nA;B`)[0]).toEqual(['marca', 'modelo'])
  })

  it('o modelo para baixar converte sem erro', () => {
    const lida = converterPlanilha(MODELO_CSV, categorias)
    expect(lida.erroGeral).toBeUndefined()
    expect(lida.linhas).toHaveLength(3)
    expect(lida.linhas.every((l) => l.dados && !l.erro)).toBe(true)
    expect(lida.linhas[1].dados).toMatchObject({ marca: 'Philips', modelo: null, categoriaId: 'c-1', anos: 10, fonte: 'referencia_hospitalar' })
    expect(lida.linhas[2].dados).toMatchObject({ marca: null, categoriaId: 'c-2', anos: 8, fonte: 'receita_federal' })
  })

  it('marca cada linha com problema, com o número da linha da planilha', () => {
    const csv = [
      'marca;modelo;categoria;vida_util_anos;fonte;observacao',
      'Philips;MX450;;12;manual;ok',
      'Philips;MX450;;0;manual;',
      ';Solto;;5;manual;',
      'Philips;;Inexistente;5;manual;',
      'Philips;X;Monitor multiparamétrico;5;manual;',
      'Philips;X;;5;inventada;',
      ';;;5;manual;',
      'Philips;;;5;manual;',
      'philips;;MONITOR MULTIPARAMETRICO;7;Receita Federal;',
    ].join('\n')
    const { linhas } = converterPlanilha(csv, categorias)
    expect(linhas.map((l) => [l.linha, Boolean(l.dados)])).toEqual([[2, true], [3, false], [4, false], [5, false], [6, false], [7, false], [8, false], [9, false], [10, true]])
    expect(linhas[1].erro).toMatch(/1 a 50/)
    expect(linhas[2].erro).toMatch(/exige a marca/)
    expect(linhas[3].erro).toMatch(/Categoria "Inexistente"/)
    expect(linhas[4].erro).toMatch(/não os três/)
    expect(linhas[5].erro).toMatch(/Fonte desconhecida/)
    expect(linhas[8].dados).toMatchObject({ categoriaId: 'c-1', fonte: 'receita_federal', anos: 7 })
  })

  it('recusa cabeçalho sem a vida útil, planilha vazia e lote grande demais', () => {
    expect(converterPlanilha('marca;modelo\nA;B', categorias).erroGeral).toMatch(/Cabeçalho inválido/)
    expect(converterPlanilha('', categorias).erroGeral).toMatch(/vazia/)
    expect(converterPlanilha('marca;modelo;vida_util_anos', categorias).erroGeral).toMatch(/não tem linhas/)
    const grande = ['marca;modelo;vida_util_anos', ...Array.from({ length: 501 }, (_, i) => `M${i};X;5`)].join('\n')
    expect(converterPlanilha(grande, categorias).erroGeral).toMatch(/limite é 500/)
  })
})

describe('vidaUtilTexto', () => {
  const base = { equipamentoId: 'e-1', vidaUtilAnos: 12, vidaUtilEsgotada: false }
  it('mostra o padrão, a informada e a referência com a fonte', () => {
    expect(vidaUtilTexto({ ...base, vidaUtilAnos: 10 })).toBe('10 anos (padrão)')
    expect(vidaUtilTexto({ ...base, vidaUtilAnos: 1, vidaUtilInformadaAnos: 1 })).toBe('1 ano')
    expect(vidaUtilTexto({ ...base, vidaUtilOrigem: 'equipamento', vidaUtilInformadaAnos: 8, vidaUtilAnos: 8 })).toBe('8 anos')
    expect(vidaUtilTexto({ ...base, vidaUtilOrigem: 'marca_modelo', vidaUtilReferencia: 'Philips MX450', vidaUtilFonte: 'fim_suporte_fabricante' }))
      .toBe('12 anos (referência de marca e modelo: Philips MX450, Fim de suporte do fabricante)')
    expect(vidaUtilTexto({ ...base, vidaUtilOrigem: 'categoria' })).toBe('12 anos (referência da categoria)')
  })
})

describe('codificação do arquivo', () => {
  it('lê o CSV do Excel em Windows-1252 e também o UTF-8', () => {
    const ansi = new Uint8Array([0x42, 0x6f, 0x6d, 0x62, 0x61, 0x20, 0x64, 0x65, 0x20, 0x69, 0x6e, 0x66, 0x75, 0x73, 0xe3, 0x6f])
    expect(decodificarCsv(ansi.buffer)).toBe('Bomba de infusão')
    expect(decodificarCsv(new TextEncoder().encode('Bomba de infusão').buffer as ArrayBuffer)).toBe('Bomba de infusão')
  })
})
