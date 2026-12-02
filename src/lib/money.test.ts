import { describe, expect, it } from 'vitest'
import { formatMoneyInput, parseBRL, parseDecimal } from './money'

describe('leitura de valores digitados', () => {
  it('aceita vírgula ou ponto como decimal e o outro como milhar', () => {
    expect(parseBRL('1.250,50')).toBe(1250.5)
    expect(parseBRL('1,250.50')).toBe(1250.5)
    expect(parseBRL('1250,5')).toBe(1250.5)
    expect(parseBRL('1250.5')).toBe(1250.5)
    expect(parseBRL('0,5')).toBe(0.5)
    expect(parseBRL('R$ 10')).toBe(10)
  })

  it('"1.250" com grupo de 3 é milhar; "1.25" é decimal', () => {
    expect(parseBRL('1.250')).toBe(1250)
    expect(parseBRL('1.250.000')).toBe(1250000)
    expect(parseBRL('1.25')).toBe(1.25)
  })

  it('rejeita vazio, letras, negativo e casas demais', () => {
    expect(parseBRL('')).toBeNull()
    expect(parseBRL('abc')).toBeNull()
    expect(parseBRL('-5')).toBeNull()
    expect(parseBRL('1,234')).toBeNull()
    expect(parseBRL('1,2,3')).toBeNull()
  })

  it('quantidades aceitam até 3 casas', () => {
    expect(parseDecimal('2,5', 3)).toBe(2.5)
    expect(parseDecimal('1,234', 3)).toBe(1.234)
    expect(parseDecimal('12.345', 3)).toBe(12.345)
  })

  it('formata para o campo em pt-BR com 2 casas', () => {
    expect(formatMoneyInput(1250.5)).toBe('1.250,50')
    expect(formatMoneyInput(10)).toBe('10,00')
  })
})
