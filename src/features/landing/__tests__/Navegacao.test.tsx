import { LINKS_DE_ASSUNTO } from '../content/assuntos-links'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { Topo } from '../components/Topo'

function montar(onAgendar = vi.fn()) {
  render(<ThemeProvider><MemoryRouter><Topo onAgendar={onAgendar} /></MemoryRouter></ThemeProvider>)
  return { onAgendar }
}
const botao = (nome: string) => screen.getByRole('button', { name: nome })
const painel = (id: string) => document.getElementById(id) as HTMLElement // eslint-disable-line testing-library/no-node-access

describe('navegação do cabeçalho', () => {
  it('mostra Plataforma, Para quem e Sobre o VERON, nessa ordem', () => {
    montar()
    const ordem = screen.getAllByText(/^(Plataforma|Para quem|Sobre o VERON)$/).map((e) => e.textContent)
    expect(ordem.slice(0, 3)).toEqual(['Plataforma', 'Para quem', 'Sobre o VERON'])
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    expect(botao('Plataforma')).toHaveAttribute('aria-controls', 'm1')
  })

  it('abre por clique, mostra as 8 entradas da Plataforma e fecha com Esc', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(botao('Plataforma'))
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'true')
    expect(painel('m1')).toHaveClass('on')
    const links = within(painel('m1')).getAllByRole('link', { hidden: true })
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '#do-chamado-ao-custo', '#na-pratica', '#recursos', '#conformidade', '#operacao', '#estoque', '#contratos', '#gestao',
    ])
    await user.keyboard('{Escape}')
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    expect(painel('m1')).not.toHaveClass('on')
  })

  it('só um painel fica aberto e clicar fora fecha', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(botao('Plataforma'))
    await user.click(botao('Sobre o VERON'))
    expect(botao('Plataforma')).toHaveAttribute('aria-expanded', 'false')
    expect(botao('Sobre o VERON')).toHaveAttribute('aria-expanded', 'true')
    await user.click(document.body)
    expect(botao('Sobre o VERON')).toHaveAttribute('aria-expanded', 'false')
  })

  it('Sobre o VERON leva às páginas reais /sobre e /privacidade', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(botao('Sobre o VERON'))
    const links = within(painel('m2')).getAllByRole('link', { hidden: true })
    const href = (parte: RegExp) => links.find((l) => parte.test(l.textContent ?? ''))?.getAttribute('href')
    expect(href(/Sobre nós/)).toBe('/sobre')
    expect(href(/Privacidade e termos/)).toBe('/privacidade')
    expect(href(/Contato/)).toBe('#contato')
  })

  it('Sobre o VERON e o menu do celular levam às quatro páginas de assunto', () => {
    montar()
    for (const id of ['m2', 'gaveta']) {
      const hrefs = within(painel(id)).getAllByRole('link', { hidden: true }).map((l) => l.getAttribute('href'))
      expect(hrefs).toEqual(expect.arrayContaining(LINKS_DE_ASSUNTO.map((a) => a.path)))
    }
  })
})

describe('menu do celular', () => {
  it('a gaveta abre pelo controle, tem Agendar no fim e fecha ao agendar', async () => {
    const user = userEvent.setup()
    const { onAgendar } = montar()
    const abrir = screen.getByRole('checkbox', { name: 'Abrir o menu' })
    expect(abrir).not.toBeChecked()
    await user.click(abrir)
    expect(abrir).toBeChecked()
    const agendar = screen.getAllByRole('button', { name: 'Agendar demonstração', hidden: true })
    await user.click(agendar[agendar.length - 1])
    expect(onAgendar).toHaveBeenCalledTimes(1)
    expect(abrir).not.toBeChecked()
  })
})
