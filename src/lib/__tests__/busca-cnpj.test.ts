import { describe, expect, it } from 'vitest'
import { termoDeBuscaComCnpj } from '../busca-cnpj'

describe('termoDeBuscaComCnpj', () => {
  it('tira a máscara quando o termo é só número e pontuação com 3+ dígitos', () => {
    expect(termoDeBuscaComCnpj('00.000.000/0001-91')).toBe('00000000000191')
    expect(termoDeBuscaComCnpj(' 12.345 ')).toBe('12345')
    expect(termoDeBuscaComCnpj('123')).toBe('123')
  })

  it('deixa como está o que não é documento', () => {
    expect(termoDeBuscaComCnpj('São Lucas')).toBe('São Lucas')
    expect(termoDeBuscaComCnpj('Hospital 12')).toBe('Hospital 12')
    expect(termoDeBuscaComCnpj('CT-2026/001')).toBe('CT-2026/001')
    expect(termoDeBuscaComCnpj('12')).toBe('12')
    expect(termoDeBuscaComCnpj('1-')).toBe('1-')
    expect(termoDeBuscaComCnpj('')).toBe('')
  })
})
