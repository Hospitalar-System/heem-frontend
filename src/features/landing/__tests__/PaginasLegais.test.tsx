/* eslint-disable testing-library/no-node-access, testing-library/no-container -- as metas ficam em document.head, fora da árvore acessível */
import { act, configure, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NOME_PRODUTO } from '../brand'
import { AVISO_PROVISORIO, VERSAO_POLITICA, politicaPrivacidade, termosDeUso } from '../legais/conteudo'

// Cada teste importa o roteador e os trechos lazy do zero (vi.resetModules): em máquina lenta o padrão de 1 s não basta.
configure({ asyncUtilTimeout: 5000 })

/** Renderiza o roteador REAL do app em `caminho` (o router é criado na importação, então reiniciamos os módulos). */
async function abrir(caminho: string) {
  window.history.pushState({}, '', caminho)
  vi.resetModules()
  const { AppRouter } = await import('@/app/router')
  const { ThemeProvider } = await import('@/app/theme-provider')
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <AppRouter />
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  document.head.innerHTML = '<title>Sistema</title><meta name="description" content="Descrição do sistema">'
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  document.head.innerHTML = ''
})

describe.each([
  ['/privacidade', politicaPrivacidade],
  ['/termos', termosDeUso],
] as const)('rota %s', (caminho, documento) => {
  it('existe e renderiza o título (a página não exibe mais o aviso provisório); a versão segue no conteúdo', async () => {
    await abrir(caminho)
    expect(await screen.findByRole('heading', { level: 1, name: documento.titulo })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(AVISO_PROVISORIO).toContain(`Versão: ${VERSAO_POLITICA}.`)
    expect(VERSAO_POLITICA).toBe('provisoria-1')
    expect(screen.queryByText(/ainda está em desenvolvimento/)).not.toBeInTheDocument()
  })

  it('destaca todo [PENDENTE] que existir e não deixa nenhum fora do realce', async () => {
    const { container } = await abrir(caminho)
    await screen.findByRole('heading', { level: 1, name: documento.titulo })
    const destacados = Array.from(container.querySelectorAll('mark.pendente'))
    const esperados = JSON.stringify(documento).match(/\[PENDENTE[^\]]*\]/g) ?? []
    expect(destacados.map((el) => el.textContent)).toEqual(esperados)
    expect((container.textContent ?? '').match(/\[PENDENTE/g) ?? []).toHaveLength(esperados.length)
  })

  it('traz a data de atualização, o responsável e o contato aprovados em 09/11/2026', async () => {
    const { container } = await abrir(caminho)
    await screen.findByRole('heading', { level: 1, name: documento.titulo })
    const texto = container.textContent ?? ''
    expect(texto).toContain('09/11/2026')
    expect(texto).toContain('Pedro Widholzer')
    expect(texto).toContain('contato@veronsystem.com.br')
    expect(texto).not.toContain('gmail.com')
  })

  it('tem uma seção com âncora por item do índice e hierarquia h1 > h2', async () => {
    await abrir(caminho)
    await screen.findByRole('heading', { level: 1, name: documento.titulo })
    const indice = screen.getByRole('navigation', { name: 'Nesta página' })
    const prefixo = caminho === '/privacidade' ? 'pv' : 'tu'
    for (const secao of documento.secoes) {
      expect(within(indice).getByRole('link', { name: secao.titulo })).toHaveAttribute('href', `#${prefixo}-${secao.id}`)
      expect(screen.getByRole('heading', { level: 2, name: secao.titulo }).closest('section')).toHaveAttribute('id', `${prefixo}-${secao.id}`)
    }
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
  })

  it('tem título, metas próprios e breadcrumb da página atual', async () => {
    await abrir(caminho)
    await screen.findByRole('heading', { level: 1, name: documento.titulo })
    expect(document.title).toBe(`${documento.titulo} | ${NOME_PRODUTO}`)
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute('content', documento.descricao)
    expect(document.head.querySelector('meta[property="og:url"]')).toHaveAttribute('content', caminho)
    const breadcrumb = screen.getByRole('navigation', { name: 'Você está em' })
    expect(within(breadcrumb).getByRole('link', { name: 'Página inicial' })).toHaveAttribute('href', '/')
    expect(within(breadcrumb).getByText(documento.titulo)).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('Voltar à página inicial')).not.toBeInTheDocument()
  })

  it('mantém nav e rodapé da landing, apontando as âncoras para a landing', async () => {
    await abrir(caminho)
    await screen.findByRole('heading', { level: 1, name: documento.titulo })
    const topo = screen.getByRole('banner')
    expect(within(topo).getAllByRole('link', { name: /Recursos/, hidden: true })[0]).toHaveAttribute('href', '/#recursos')
    expect(within(topo).getAllByRole('link', { name: 'Para quem', hidden: true })[0]).toHaveAttribute('href', '/#para-quem')
    const rodape = screen.getByRole('contentinfo')
    expect(within(rodape).getByRole('link', { name: 'Privacidade' })).toHaveAttribute('href', '/privacidade')
    expect(within(rodape).getByRole('link', { name: 'Termos de uso' })).toHaveAttribute('href', '/termos')
  })
})

describe('ligações e vazamento de metas', () => {
  it('o rodapé da landing leva às duas páginas legais', async () => {
    const user = userEvent.setup()
    await abrir('/')
    const rodape = await screen.findByRole('contentinfo')
    await user.click(within(rodape).getByRole('link', { name: 'Termos de uso' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Termos de Uso' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/termos')
    await user.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Privacidade' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Política de Privacidade' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/privacidade')
  })

  it('o breadcrumb leva à página inicial', async () => {
    const user = userEvent.setup()
    await abrir('/privacidade')
    await user.click(await screen.findByRole('link', { name: 'Página inicial' }))
    expect(await screen.findByRole('heading', { level: 1, name: /em ordem/ })).toBeInTheDocument()
  })

  it('o consentimento do formulário aponta para /privacidade, que existe', async () => {
    const user = userEvent.setup()
    const view = await abrir('/')
    await user.click((await screen.findAllByRole('button', { name: 'Agendar demonstração' }))[0])
    const link = within(await screen.findByRole('dialog')).getByRole('link', { name: 'Política de Privacidade' })
    expect(link).toHaveAttribute('href', '/privacidade')
    view.unmount()
    await abrir('/privacidade')
    expect(await screen.findByRole('heading', { level: 1, name: 'Política de Privacidade' })).toBeInTheDocument()
  })

  it('a landing define as metas e sair para o sistema as restaura', async () => {
    const view = await abrir('/')
    await screen.findByRole('heading', { level: 1 })
    expect(document.title).toContain(NOME_PRODUTO)
    expect(document.head.querySelector('meta[property="og:title"]')).not.toBeNull()
    view.unmount()
    expect(document.title).toBe('Sistema')
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Descrição do sistema')
    expect(document.head.querySelector('meta[property="og:title"]')).toBeNull()
  })

  it('o sistema (/login) não carrega as metas da landing', async () => {
    await abrir('/login')
    await act(async () => {
      await Promise.resolve()
    })
    expect(document.title).toBe('Sistema')
    expect(document.head.querySelector('meta[property="og:title"]')).toBeNull()
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull()
  })
})

describe('conteúdo aprovado em 09/11/2026', () => {
  const texto = (doc: typeof politicaPrivacidade) => doc.secoes.flatMap((x) => [x.titulo, ...x.paragrafos, ...(x.itens ?? [])]).join('\n')

  it('a política traz as retenções, os prestadores e o papel de controlador e operador', () => {
    const t = texto(politicaPrivacidade)
    expect(t).toContain('dados do formulário: 60 dias')
    expect(t).toContain('dados de conta: removidos ou anonimizados em até 7 dias após o encerramento do contrato do Cliente, por procedimento operacional')
    for (const prestador of ['Render', 'Vercel', 'Supabase', 'Resend']) expect(t).toContain(prestador)
    expect(t).toContain('Somos controladores')
    expect(t).toContain('Somos operadores')
    expect(t).toContain('não deve receber dados de pacientes')
  })

  it('os termos proíbem dados de pacientes e explicam o uso offline e o encerramento', () => {
    const t = texto(termosDeUso)
    expect(t).toContain('não inserir dados de pacientes')
    expect(t).toContain('podem ser perdidos se o aparelho for danificado')
    expect(t).toContain('Suspensão e encerramento')
    expect(t).toContain('/privacidade')
  })
})
