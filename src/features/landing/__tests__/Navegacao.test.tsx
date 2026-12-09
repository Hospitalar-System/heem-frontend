import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { LandingLayout } from '../components/LandingLayout'

function montar(caminho = '/', onAgendar: (() => void) | null = () => undefined) {
  return render(<ThemeProvider><MemoryRouter initialEntries={[caminho]}><LandingLayout onAgendar={onAgendar ?? undefined}><section id="hero" /></LandingLayout></MemoryRouter></ThemeProvider>)
}
const nav = () => screen.getByRole('navigation', { name: 'Seções da página' })
const botao = (nome: string) => within(nav()).getByRole('button', { name: nome })

afterEach(() => { vi.useRealTimers() })

describe('navegação do cabeçalho (Story 48.1)', () => {
  it('mostra Plataforma, Para quem e Sobre o Veron, sem rótulo "Explorar" na barra', () => {
    montar()
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    expect(botao('Plataforma')).toHaveAttribute('aria-haspopup', 'true')
    expect(within(nav()).getByRole('link', { name: 'Para quem' })).toHaveAttribute('href', '#para-quem')
    expect(botao('Sobre o Veron')).toBeInTheDocument()
    expect(within(screen.getByRole('banner')).queryByText('Explorar')).not.toBeInTheDocument()
  })

  it('mantém a ordem aprovada: Plataforma, Para quem, Sobre o Veron (também na ordem do foco)', () => {
    montar()
    const itens = within(nav()).getAllByRole('button').map((b) => b.textContent).concat(within(nav()).getAllByRole('link').map((l) => l.textContent))
    expect(itens).toEqual(expect.arrayContaining(['Plataforma', 'Sobre o Veron', 'Para quem']))
    const ordem = within(nav()).getAllByText(/^(Plataforma|Para quem|Sobre o Veron)$/).map((e) => e.textContent)
    expect(ordem).toEqual(['Plataforma', 'Para quem', 'Sobre o Veron'])
  })

  it('abre por clique e fecha com Esc devolvendo o foco ao botão', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(botao('Plataforma'))
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'true')
    const painel = within(screen.getByRole('group', { name: 'Plataforma' }))
    expect(painel.getByText('O Veron')).toBeInTheDocument()
    expect(painel.getByText('Funcionalidades')).toBeInTheDocument()
    expect(painel.getByRole('link', { name: /Na prática/ })).toHaveAttribute('href', '#na-pratica')
    expect(painel.getByRole('link', { name: /Estoque e compras/ })).toHaveAttribute('href', '#pratica-estoque')
    await user.keyboard('{Escape}')
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    expect(botao('Plataforma')).toHaveFocus()
  })

  it('seta para baixo abre e foca o primeiro item; setas navegam', async () => {
    const user = userEvent.setup()
    montar()
    botao('Sobre o Veron').focus()
    await user.keyboard('{ArrowDown}')
    const painel = within(screen.getByRole('group', { name: 'Sobre o Veron' }))
    await vi.waitFor(() => expect(painel.getByRole('link', { name: /Sobre nós/ })).toHaveFocus())
    await user.keyboard('{ArrowDown}')
    expect(painel.getByRole('link', { name: /Contato/ })).toHaveFocus()
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(painel.getByRole('link', { name: /Privacidade e termos/ })).toHaveFocus()
  })

  it('só um painel fica aberto: abrir o outro troca sem passar por fechado', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(botao('Plataforma'))
    await user.click(botao('Sobre o Veron'))
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    expect(botao('Sobre o Veron')).toHaveAttribute('aria-expanded', 'true')
  })

  it('clique fora fecha o painel', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(botao('Plataforma'))
    await user.click(document.body)
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
  })

  it('o item da página aberta é o atual e o grupo fica destacado', async () => {
    const user = userEvent.setup()
    montar('/sobre')
    await user.click(botao('Sobre o Veron'))
    expect(within(screen.getByRole('group', { name: 'Sobre o Veron' })).getByRole('link', { name: /Sobre nós/ })).toHaveAttribute('aria-current', 'page')
    expect(botao('Sobre o Veron').className).toContain('text-[var(--primary-text)]')
  })

  it('fora da landing as âncoras apontam para a página inicial', async () => {
    const user = userEvent.setup()
    montar('/privacidade', null)
    await user.click(botao('Plataforma'))
    expect(within(screen.getByRole('group', { name: 'Plataforma' })).getByRole('link', { name: /Recursos/ })).toHaveAttribute('href', '/#recursos')
  })

  it('com hover: abre depois de 120 ms e fecha 250 ms depois de sair', async () => {
    vi.useFakeTimers()
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({ matches: query.includes('hover: hover'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as never
    try {
      montar()
      const grupo = screen.getByTestId('grupo-plataforma')
      fireEvent.mouseEnter(grupo)
      expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
      act(() => { vi.advanceTimersByTime(121) })
      expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'true')
      fireEvent.mouseLeave(grupo)
      act(() => { vi.advanceTimersByTime(200) })
      expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'true')
      act(() => { vi.advanceTimersByTime(60) })
      expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    } finally {
      window.matchMedia = original
    }
  })
})

describe('menu do celular (Story 48.1)', () => {
  it('a folha tem acordeão de um grupo por vez, Para quem como link e Agendar no fim', async () => {
    const user = userEvent.setup()
    const agendar = vi.fn()
    montar('/', agendar)
    const abrir = screen.getByRole('button', { name: 'Abrir o menu' })
    expect(abrir).toHaveAttribute('aria-expanded', 'false')
    await user.click(abrir)
    const folha = within(screen.getByTestId('menu-movel'))
    await user.click(folha.getByRole('button', { name: 'Plataforma' }))
    expect(folha.getByRole('button', { name: 'Plataforma' })).toHaveAttribute('aria-expanded', 'true')
    await user.click(folha.getByRole('button', { name: 'Sobre o Veron' }))
    expect(folha.getByRole('button', { name: 'Plataforma' })).toHaveAttribute('aria-expanded', 'false')
    expect(folha.getByRole('button', { name: 'Sobre o Veron' })).toHaveAttribute('aria-expanded', 'true')
    expect(folha.getByRole('link', { name: 'Para quem' })).toHaveAttribute('href', '#para-quem')
    await user.click(folha.getByRole('button', { name: 'Agendar demonstração' }))
    expect(agendar).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Abrir o menu' })).toHaveAttribute('aria-expanded', 'false')
  })
})
