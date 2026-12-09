import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DoChamadoAoCusto } from '../components/DoChamadoAoCusto'

describe('Do chamado ao custo (Story 48.4)', () => {
  it('mostra 4 etapas em ordem, cada uma com 2 a 3 funções', () => {
    render(<DoChamadoAoCusto />)
    const etapas = screen.getAllByRole('heading', { level: 3 })
    expect(etapas.map((h) => h.textContent)).toEqual(['Operação', 'Estoque e compras', 'Contratos e custos', 'Gestão'])
    for (const etapa of screen.getAllByRole('article')) {
      const funcoes = within(etapa).getAllByRole('listitem')
      expect(funcoes.length).toBeGreaterThanOrEqual(2)
      expect(funcoes.length).toBeLessThanOrEqual(3)
    }
  })

  it('não promete o que ainda não existe', () => {
    render(<DoChamadoAoCusto />)
    expect(screen.getByRole('region', { name: /./ }).textContent).not.toMatch(/predi|calibra|tecnovigil/i)
  })
})
