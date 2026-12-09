import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { HeroProduto } from '../components/HeroProduto'

function montar() {
  return render(<ThemeProvider><MemoryRouter><HeroProduto onAgendar={vi.fn()} /></MemoryRouter></ThemeProvider>)
}

describe('hero com prova rápida (Story 48.2)', () => {
  it('mostra as 4 provas verdadeiras abaixo dos chips, sem número de capacidade', () => {
    montar()
    const faixa = within(screen.getByRole('list', { name: 'O que o Veron garante' }))
    expect(faixa.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Funciona offlineem campo, sem sinal',
      'QR codeem cada equipamento',
      'Dados separadospor cliente',
      'Pensado para a LGPDdesde o início',
    ])
    expect(screen.getByRole('list', { name: 'O que o Veron garante' }).textContent).not.toMatch(/\d/)
  })

  it('o CTA secundário leva à pilha "Na prática"', () => {
    montar()
    expect(screen.getByRole('link', { name: 'Ver na prática' })).toHaveAttribute('href', '#na-pratica')
    expect(screen.getByRole('button', { name: 'Agendar demonstração' })).toBeInTheDocument()
  })
})
