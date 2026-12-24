import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { LandingPage } from '../pages/LandingPage'

function montar() {
  return render(<ThemeProvider><MemoryRouter><LandingPage /></MemoryRouter></ThemeProvider>)
}

describe('ordem das seções e rótulos (Story 48.6)', () => {
  it('segue a ordem: hero, Do chamado ao custo, Na prática, Para quem, Recursos, Conformidade, contato', () => {
    const { container } = montar()
    const ids = ['hero', 'do-chamado-ao-custo', 'na-pratica', 'para-quem', 'recursos', 'conformidade', 'contato']
    const posicoes = ids.map((id) => {
      const secao = container.querySelector(`#${id}`) // eslint-disable-line testing-library/no-container, testing-library/no-node-access
      expect(secao).not.toBeNull()
      return secao as Element
    })
    for (let i = 1; i < posicoes.length; i++) {
      expect(posicoes[i - 1].compareDocumentPosition(posicoes[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it('o carrossel de recursos traz os quatro temas', () => {
    const { container } = montar()
    const rotulos = new Set(Array.from(container.querySelectorAll('#recursos .varal span')).map((e) => e.textContent?.trim())) // eslint-disable-line testing-library/no-container, testing-library/no-node-access
    for (const tema of ['Operação', 'Estoque e compras', 'Contratos e custos', 'Gestão']) expect(rotulos.has(tema) || screen.queryAllByText(tema).length > 0).toBe(true)
  })
})

describe('conformidade sem prometer certificação (Story 48.7)', () => {
  it('mostra o aviso fixo e não afirma certificação nem adequação', () => {
    montar()
    expect(screen.getByText(/não é certificado por nenhuma norma/)).toBeInTheDocument()
    const painel = screen.getByRole('region', { name: /sem prometer certificação/, hidden: true }).textContent ?? ''
    expect(painel).not.toMatch(/matriz de risco|certificad[oa] (?:em|pela)|100% conforme|garante conformidade/i)
  })
})
