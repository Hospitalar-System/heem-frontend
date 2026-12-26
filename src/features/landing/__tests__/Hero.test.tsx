import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { HeroProduto } from '../components/HeroProduto'

function montar() {
  return render(<ThemeProvider><MemoryRouter><HeroProduto onAgendar={vi.fn()} /></MemoryRouter></ThemeProvider>)
}

describe('hero com prova rápida (Story 48.2)', () => {
  it('mostra as 4 provas verdadeiras abaixo dos botões, sem número de capacidade', () => {
    montar()
    const lista = screen.getByRole('list', { name: 'O que o VERON garante' })
    expect(within(lista).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Funciona offlineem campo, sem sinal',
      'QR codeda etiqueta que já usa',
      'Dados separadospor cliente',
      'Pensado para a LGPDdesde o início',
    ])
    expect(lista.textContent).not.toMatch(/\d/)
  })

  it('o CTA secundário leva à pilha "Na prática" e o principal abre a demonstração', () => {
    montar()
    expect(screen.getByRole('link', { name: 'Ver na prática' })).toHaveAttribute('href', '#na-pratica')
    expect(screen.getByRole('button', { name: 'Agendar demonstração' })).toBeInTheDocument()
  })

  it('o título é um só h1 com o texto completo para leitores de tela', () => {
    montar()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('A engenharia clínica, em ordem.')
  })
})
