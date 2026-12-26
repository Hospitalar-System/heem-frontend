/* As abas da conformidade são radios (sem JS): a verificação lê o estado deles. */
/* eslint-disable testing-library/no-node-access, testing-library/no-container */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { ChamadaFinal } from '../components/ChamadaFinal'
import { Normas } from '../components/Normas'
import { ParaQuem } from '../components/ParaQuem'
import { Recursos } from '../components/Recursos'

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
})

const dentro = (ui: React.ReactElement) => render(<ThemeProvider><MemoryRouter>{ui}</MemoryRouter></ThemeProvider>)

describe('recursos e para quem', () => {
  it('mostra os 12 recursos reais; o carrossel só repete 2 cópias escondidas dos leitores de tela', () => {
    const { container } = dentro(<Recursos />)
    const reais = container.querySelectorAll('li.eq:not([aria-hidden="true"])')
    expect(reais).toHaveLength(12)
    expect(container.querySelectorAll('li.eq[aria-hidden="true"]').length).toBeGreaterThan(0)
  })

  it('mostra os 3 perfis, um por aba', () => {
    const { container } = dentro(<ParaQuem />)
    expect(container.querySelectorAll('input[name="quem"]')).toHaveLength(3)
    expect(screen.getByText('Administrador', { selector: 'b' })).toBeInTheDocument()
    expect(screen.getByText('Técnico', { selector: 'b' })).toBeInTheDocument()
  })
})

describe('conformidade', () => {
  it('tem 7 abas de norma e troca a norma escolhida pelo rótulo', async () => {
    const user = userEvent.setup()
    const { container } = dentro(<Normas />)
    const radios = container.querySelectorAll<HTMLInputElement>('input[name="norma"]')
    expect(radios).toHaveLength(7)
    expect(radios[0].checked).toBe(true)
    await user.click(screen.getByText('LGPD', { selector: 'label' }))
    expect(container.querySelector<HTMLInputElement>('#n-lgpd')?.checked).toBe(true)
    expect(radios[0].checked).toBe(false)
  })

  it('deixa claro que o VERON não é certificado e não promete conformidade', () => {
    dentro(<Normas />)
    const secao = screen.getByRole('region', { name: /sem prometer certificação/ })
    expect(within(secao).getByText(/não é certificado por nenhuma norma/)).toBeInTheDocument()
    expect(secao.textContent).not.toMatch(/100% conforme|garante conformidade|certificad[oa] (?:em|pela)/i)
  })
})

describe('chamada final', () => {
  it('"Agendar demonstração" chama o gancho com a seção de origem', async () => {
    const user = userEvent.setup()
    const onAgendar = vi.fn()
    dentro(<ChamadaFinal onAgendar={onAgendar} />)
    await user.click(screen.getByRole('button', { name: 'Agendar demonstração' }))
    expect(onAgendar).toHaveBeenCalledWith(undefined, 'contato')
  })
})
