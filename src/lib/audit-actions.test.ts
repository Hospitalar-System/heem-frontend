import { describe, expect, it } from 'vitest'
import { humanizarAcao, labelAcaoAuditoria } from './audit-actions'

describe('rótulos das ações de auditoria', () => {
  it('traduz os códigos conhecidos, com ou sem acento', () => {
    expect(labelAcaoAuditoria('REGISTRAR_PECA')).toBe('Peça registrada')
    expect(labelAcaoAuditoria('REGISTRAR_PEÇA')).toBe('Peça registrada')
    expect(labelAcaoAuditoria('GERAR_OT_CORRETIVA')).toBe('OT corretiva gerada')
  })

  it('o rótulo da tela vale antes do padrão (também pelo código normalizado)', () => {
    expect(labelAcaoAuditoria('REGISTRAR_PEÇA', { REGISTRAR_PECA: 'Peça trocada registrada' })).toBe('Peça trocada registrada')
  })

  it('código desconhecido vira texto legível, nunca SNAKE_CASE', () => {
    expect(labelAcaoAuditoria('ACAO_NOVA_DO_SERVIDOR')).toBe('Acao nova do servidor')
    expect(humanizarAcao('REGISTRAR_PEÇA_X')).toBe('Registrar peça x')
    expect(labelAcaoAuditoria('')).toBe('Ação registrada')
    expect(labelAcaoAuditoria(null)).toBe('Ação registrada')
  })
})
