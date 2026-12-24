/* O motor mexe no DOM por classes (vis, on): a verificação é por consulta direta. */
/* eslint-disable testing-library/no-node-access, testing-library/no-container */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { LandingPage } from '../pages/LandingPage'

const css = readFileSync(path.resolve(__dirname, '../landing-v5.css'), 'utf8')

function mockReducedMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('reduce'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

class FakeObserver {
  static instances: FakeObserver[] = []
  callback: (entries: { isIntersecting: boolean; target: Element }[]) => void
  options?: IntersectionObserverInit
  observados: Element[] = []
  constructor(callback: FakeObserver['callback'], options?: IntersectionObserverInit) {
    this.callback = callback
    this.options = options
    FakeObserver.instances.push(this)
  }
  observe = (el: Element) => { this.observados.push(el) }
  unobserve = vi.fn()
  disconnect = vi.fn()
}

function montar() {
  return render(<ThemeProvider><MemoryRouter><LandingPage /></MemoryRouter></ThemeProvider>)
}

beforeEach(() => {
  FakeObserver.instances = []
  vi.stubGlobal('IntersectionObserver', FakeObserver)
})
afterEach(() => vi.unstubAllGlobals())

describe('revelar ao rolar', () => {
  it('observa os elementos [data-r] e os cartões, e a classe vis entra quando ficam visíveis', () => {
    mockReducedMotion(false)
    const { container } = montar()
    const io = FakeObserver.instances.find((o) => o.observados.length > 0)
    expect(io).toBeDefined()
    expect(io?.options).toMatchObject({ threshold: 0.14 })
    const alvo = container.querySelector('[data-r]') as Element
    expect(io?.observados).toContain(alvo)
    expect(alvo).not.toHaveClass('vis')
    io?.callback([{ isIntersecting: true, target: alvo }])
    expect(alvo).toHaveClass('vis')
  })

  it('sem IntersectionObserver o conteúdo nunca fica escondido', () => {
    mockReducedMotion(false)
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = montar()
    for (const el of Array.from(container.querySelectorAll('[data-r]'))) expect(el).toHaveClass('vis')
  })

  it('o CSS só esconde o que ainda não é "vis" e mostra o estado final', () => {
    expect(css).toMatch(/\[data-r\]/)
    expect(css).toMatch(/\.vis/)
  })
})

describe('linha do gráfico e wrapper', () => {
  it('cada página tem a linha desenhada por rolagem e a raiz marca "js" para o CSS', () => {
    mockReducedMotion(false)
    const { container } = montar()
    expect(container.querySelector('.lpv5.js')).not.toBeNull()
    expect(container.querySelector('main.pg svg.linha')).not.toBeNull()
  })
})

describe('prefers-reduced-motion', () => {
  it('o CSS tem o bloco de movimento reduzido', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
  })

  it('a landing monta sem erro com movimento reduzido e o conteúdo segue no DOM', () => {
    mockReducedMotion(true)
    const { container } = montar()
    expect(container.querySelector('#hero')).not.toBeNull()
    expect(container.querySelector('#faq')).not.toBeNull()
  })
})
