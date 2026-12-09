import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NaPratica } from '../components/NaPratica'

describe('Na prática (Story 48.5)', () => {
  it('mostra 5 cards na ordem, com as âncoras usadas pelo menu e pela busca', () => {
    render(<NaPratica />)
    const cards = screen.getAllByRole('article')
    expect(cards.map((c) => c.id)).toEqual(['pratica-ordens', 'pratica-ficha', 'pratica-dashboard', 'pratica-estoque', 'pratica-contratos'])
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Ordens atrasadas',
      'Ficha do equipamento',
      'Dashboard e indicadores',
      'Estoque e compras',
      'Contratos e custos',
    ])
  })

  it('as telas são imagens reais com alt, dimensões fixas e carregamento preguiçoso', () => {
    render(<NaPratica />)
    const imagens = screen.getAllByRole('img')
    expect(imagens.length).toBeGreaterThanOrEqual(6)
    for (const img of imagens) {
      expect(img).toHaveAttribute('alt')
      expect(img.getAttribute('alt')).not.toBe('')
      expect(img).toHaveAttribute('width')
      expect(img).toHaveAttribute('height')
      expect(img).toHaveAttribute('loading', 'lazy')
    }
    for (const nome of ['Dashboard e indicadores', 'Estoque e compras', 'Contratos e custos']) {
      const card = screen.getByRole('article', { name: nome })
      expect(within(card).getByRole('img').getAttribute('src')).toMatch(/\.webp/)
    }
  })

  it('nunca mostra texto provisório nem promete o que não existe', () => {
    render(<NaPratica />)
    const texto = screen.getByRole('region', { name: /./ }).textContent ?? ''
    expect(texto).not.toMatch(/a definir|em breve|predi|calibra|tecnovigil/i)
  })
})
