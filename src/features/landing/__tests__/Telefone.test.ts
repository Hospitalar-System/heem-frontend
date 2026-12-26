import { describe, expect, it } from 'vitest'
import { leadSchema } from '../schemas/lead-schema'
import { digitosDoTelefone, formatarTelefone, telefoneCompleto } from '../schemas/telefone'

describe('máscara de telefone', () => {
  it.each([
    ['', ''],
    ['5', '+55 (5'],
    ['51', '+55 (51'],
    ['519', '+55 (51) 9'],
    ['51900001234', '+55 (51) 90000-1234'],
    ['5133334444', '+55 (51) 3333-4444'],
    ['+55 51 90000-1234', '+55 (51) 90000-1234'],
    ['(51) 90000-1234', '+55 (51) 90000-1234'],
    ['5190000123499999', '+55 (51) 90000-1234'],
  ])('formata %j como %j', (entrada, saida) => {
    expect(formatarTelefone(entrada)).toBe(saida)
  })

  it('reaplicar a máscara não muda o texto e ele cabe no limite do backend', () => {
    const texto = formatarTelefone('51900001234')
    expect(formatarTelefone(texto)).toBe(texto)
    expect(texto.length).toBeLessThanOrEqual(30)
    expect(texto).toMatch(/^[0-9+()\- ]*$/)
  })

  it('conta só os dígitos do DDD e do número', () => {
    expect(digitosDoTelefone('+55 (51) 90000-1234')).toBe('51900001234')
    expect(telefoneCompleto('+55 (51) 3333-4444')).toBe(true)
    expect(telefoneCompleto('+55 (51) 9000')).toBe(false)
  })
})

describe('telefone no formulário', () => {
  const base = { nome: 'Maria Souza', email: 'maria@hospital.org', organizacao: 'Hospital', consentimento: true, cargo: '', interesse: '', contato_alt: '' }
  it('vazio é válido; incompleto não', () => {
    expect(leadSchema.safeParse({ ...base, telefone: '' }).success).toBe(true)
    const r = leadSchema.safeParse({ ...base, telefone: '+55 (51) 9000' })
    expect(r.success).toBe(false)
  })
  it('completo é válido', () => {
    expect(leadSchema.safeParse({ ...base, telefone: '+55 (51) 90000-1234' }).success).toBe(true)
  })
})
