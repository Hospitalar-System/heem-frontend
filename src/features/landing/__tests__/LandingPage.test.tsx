import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { NOME_PRODUTO } from '../brand'
import { LandingPage } from '../pages/LandingPage'

function mockReducedMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('reduce'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

function renderLanding() {
  return render(
    <ThemeProvider>
      <MemoryRouter><LandingPage /></MemoryRouter>
    </ThemeProvider>,
  )
}

beforeEach(() => {
  mockReducedMotion(false)
  clearAuthSession()
})
afterEach(() => clearAuthSession())

describe('LandingPage', () => {
  it('renderiza hero, seções com âncoras e semântica', () => {
    renderLanding()
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('A engenharia clínica, em ordem.')
    for (const [id, titulo] of [
      ['produto', 'Situações do dia a dia'],
      ['do-chamado-ao-custo', 'Cada etapa alimenta a seguinte.'],
      ['na-pratica', 'O que a equipe vê no dia a dia.'],
      ['para-quem', 'Cada pessoa vê só o que precisa.'],
      ['recursos', 'Tudo o que a rotina precisa, em um só lugar.'],
      ['conformidade', 'Apoia o seu processo, sem prometer certificação.'],
      ['faq', 'O que costumam perguntar antes de começar.'],
      ['contato', `Veja o ${NOME_PRODUTO} com os equipamentos do seu hospital.`],
    ]) {
      const section = screen.getByRole('region', { name: titulo })
      expect(section).toHaveAttribute('id', id)
      expect(within(section).getByRole('heading', { level: 2 })).toBeInTheDocument()
    }
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('tem skip link para o conteúdo', () => {
    renderLanding()
    const skip = screen.getByRole('link', { name: 'Ir para o conteúdo' })
    expect(skip).toHaveAttribute('href', '#conteudo')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo')
  })

  it('"Entrar" aponta para /login sem sessão', () => {
    renderLanding()
    for (const regiao of [screen.getByRole('banner'), screen.getByRole('contentinfo')]) {
      expect(within(regiao).getAllByRole('link', { name: 'Entrar' })[0]).toHaveAttribute('href', '/login')
    }
  })

  it('"Entrar" leva ao painel do papel quando há sessão', () => {
    act(() => {
      setAuthSession('token', { id: '1', name: 'Ana', email: 'a@b.c', roles: ['tecnico'], tenantId: 't' })
    })
    renderLanding()
    for (const regiao of [screen.getByRole('banner'), screen.getByRole('contentinfo')]) {
      expect(within(regiao).getAllByRole('link', { name: 'Ir para o painel' })[0]).toHaveAttribute('href', '/dashboard')
    }
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument()
  })

  it('"Agendar demonstração" é botão que abre o formulário (não link para #contato)', async () => {
    const user = userEvent.setup()
    renderLanding()
    expect(screen.queryByRole('link', { name: 'Agendar demonstração' })).not.toBeInTheDocument()
    await user.click(within(screen.getByRole('region', { name: /A engenharia clínica/ })).getByRole('button', { name: 'Agendar demonstração' }))
    expect(await screen.findByRole('dialog', { name: /Quero conhecer o/ }, { timeout: 5000 })).toBeInTheDocument()
  })

  it('links de navegação e rodapé existem', () => {
    renderLanding()
    const banner = within(screen.getByRole('banner'))
    expect(banner.getAllByRole('link', { name: 'Para quem', hidden: true })[0]).toHaveAttribute('href', '#para-quem')
    for (const [nome, href] of [['Recursos', '#recursos'], ['Conformidade', '#conformidade'], ['Contato', '#contato'], ['Perguntas frequentes', '#faq']] as const) {
      expect(banner.getAllByRole('link', { name: new RegExp(nome), hidden: true })[0]).toHaveAttribute('href', href)
    }
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('link', { name: 'Privacidade' })).toHaveAttribute('href', '/privacidade')
    expect(footer.getByRole('link', { name: 'Termos de uso' })).toHaveAttribute('href', '/termos')
    expect(footer.getByRole('link', { name: 'Sobre nós' })).toHaveAttribute('href', '/sobre')
    const instagram = footer.getByRole('link', { name: 'Instagram' })
    expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/veron.system/')
    expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://br.linkedin.com/company/veron-system')
    expect(screen.getByText('Telas e números são exemplos ilustrativos.')).toBeInTheDocument()
  })

  it('usa o nome do produto vindo do módulo de marca', () => {
    renderLanding()
    expect(screen.getAllByText(new RegExp(NOME_PRODUTO)).length).toBeGreaterThanOrEqual(1)
  })

  it('o interruptor do topo alterna o tema claro/escuro', async () => {
    const user = userEvent.setup()
    renderLanding()
    const interruptor = screen.getByRole('switch', { name: 'Modo escuro' })
    expect(interruptor).toBeChecked()
    await user.click(interruptor)
    expect(document.documentElement).toHaveClass('light')
    expect(interruptor).not.toBeChecked()
    await user.click(interruptor)
    expect(document.documentElement).toHaveClass('dark')
    expect(interruptor).toBeChecked()
  })
})

describe('landing sem terceiros', () => {
  it('fontes e estilos não referenciam domínios externos', () => {
    const dir = path.resolve(import.meta.dirname, '..')
    const files = ['landing-v5.css', 'brand.ts', 'components/LandingLayout.tsx', 'components/Simbolo.tsx', 'pages/LandingPage.tsx']
    const external = /googleapis|gstatic|@import\s+url\(\s*['"]?https?:/i
    const offenders = files.filter((file) => external.test(readFileSync(path.join(dir, file), 'utf8')))
    expect(offenders).toEqual([])
    expect(readFileSync(path.resolve(dir, '../../../index.html'), 'utf8')).not.toMatch(/googleapis|gstatic/i)
  })

  it('nenhum arquivo da landing carrega URL externa (exceto github.com, linkedin.com, instagram.com, localhost e os namespaces SVG e schema.org)', () => {
    const dir = path.resolve(import.meta.dirname, '..')
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(
      (file) => /\.(tsx?|css)$/.test(file) && !file.includes('__tests__'),
    )
    expect(files.length).toBeGreaterThan(15)
    // linkedin.com e instagram.com: só links de perfil (hrefs, Sobre nós e rodapé); nenhum recurso é carregado de lá
    // anvisalegis e bvsms.saude.gov.br: só os links das fontes oficiais da página da RDC 509
    // schema.org: só o identificador do vocabulário da marcação estruturada do FAQ; nada é carregado de lá
    const allowed = /^https?:\/\/(www\.w3\.org|schema\.org|github\.com|(www|br)\.linkedin\.com|www\.instagram\.com|anvisalegis\.datalegis\.net|bvsms\.saude\.gov\.br|localhost)/
    const offenders = files.filter((file) => {
      const urls = readFileSync(path.join(dir, file), 'utf8').match(/https?:\/\/[^\s'"`)]+/g) ?? []
      return urls.some((url) => !allowed.test(url))
    })
    expect(offenders).toEqual([])
  })
})
