import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NaPratica } from '../components/NaPratica'

describe('Na prática (Story 48.5)', () => {
  it('mostra 5 cartões na ordem, com as âncoras usadas pelo menu e pela busca', () => {
    render(<NaPratica />)
    const cards = screen.getAllByRole('article')
    expect(cards.map((c) => c.id)).toEqual(['p-ordens-atrasadas', 'p-ficha-do-equipamento', 'p-dashboard-e-indicadores', 'p-estoque-e-compras', 'p-contratos-e-custos'])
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
      expect(img.getAttribute('alt')).toBeTruthy()
      expect(img).toHaveAttribute('width')
      expect(img).toHaveAttribute('height')
      expect(img).toHaveAttribute('loading', 'lazy')
      expect(img.getAttribute('src')).toMatch(/\.webp/)
    }
    for (const id of ['p-dashboard-e-indicadores', 'p-estoque-e-compras', 'p-contratos-e-custos']) {
      const card = screen.getAllByRole('article').find((a) => a.id === id) as HTMLElement
      expect(within(card).getAllByRole('img')).toHaveLength(1)
    }
  })

  it('nunca mostra texto provisório nem promete o que não existe', () => {
    render(<NaPratica />)
    const texto = screen.getByRole('region', { name: /./ }).textContent ?? ''
    expect(texto).not.toMatch(/a definir|em breve|predi|calibra|tecnovigil/i)
  })
})
