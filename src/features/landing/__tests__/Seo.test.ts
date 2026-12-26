import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const raiz = path.resolve(import.meta.dirname, '../../../..')
const ler = (arquivo: string) => readFileSync(path.join(raiz, arquivo), 'utf8')

describe('arquivos de SEO', () => {
  const html = ler('index.html')

  it('index.html tem lang, ícone, theme-color, Open Graph e Twitter Card neutros de produto', () => {
    expect(html).toContain('<html lang="pt-BR">')
    expect(html).toContain('rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"')
    expect(html).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-180.png"')
    expect(html).toContain('name="theme-color"')
    for (const meta of ['og:title', 'og:description', 'og:type" content="website', 'og:locale" content="pt_BR', 'og:url', 'og:image']) {
      expect(html).toContain(`property="${meta}`)
    }
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toMatch(/og:image" content="__SITE_URL__\/og-landing\.png"/)
    expect(html).toContain('<title>VERON, gestão de engenharia clínica hospitalar</title>')
    expect(html).toContain('name="robots" content="index, follow"')
    expect(html).not.toMatch(/Veron|vercel\.app|onrender|heem-/)
    expect(html).not.toContain('Painel de gestão operacional')
  })

  it('favicon e imagem OG existem; a imagem é PNG 1200x630', () => {
    for (const arquivo of ['favicon.ico', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon-180.png', 'simbolo-64.png', 'simbolo-128.png']) {
      expect(existsSync(path.join(raiz, 'public', arquivo))).toBe(true)
    }
    const png = readFileSync(path.join(raiz, 'public/og-landing.png'))
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  })

  it('robots.txt libera landing e páginas legais e bloqueia as rotas autenticadas', () => {
    const robots = ler('public/robots.txt')
    for (const regra of ['Allow: /$', 'Allow: /sobre', 'Allow: /privacidade', 'Allow: /termos', 'Disallow: /dashboard', 'Disallow: /tickets', 'Disallow: /work-orders', 'Disallow: /platform']) {
      expect(robots).toContain(regra)
    }
    // As telas de acesso levam noindex; com Disallow o buscador não rastrearia a página e nunca veria o noindex.
    expect(robots).not.toMatch(/^Disallow:\s*\/(login|esqueci-senha|redefinir-senha)/m)
    expect(robots).not.toMatch(/^Disallow:\s*\/\s*$/m)
    expect(robots).not.toMatch(/^Disallow:\s*\/assets\s*$/m)
    expect(robots).not.toMatch(/^Disallow:\s*\/(privacidade|termos)/m)
  })

  it('robots.txt tem blocos explícitos para buscadores e rastreadores de IA, com as mesmas regras do bloco geral', () => {
    const grupos = ler('public/robots.txt').replaceAll('\r', '').split(/\n\s*\n/).filter((g) => /^User-agent:/m.test(g))
    const regrasDe = (g: string) => g.split('\n').filter((l) => /^(Allow|Disallow):/.test(l))
    const geral = grupos.find((g) => /^User-agent: \*$/m.test(g)) as string
    for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot']) {
      const grupo = grupos.find((g) => new RegExp(`^User-agent: ${bot}$`, 'm').test(g))
      expect(grupo !== undefined).toBe(true)
      expect(regrasDe(grupo as string)).toEqual(regrasDe(geral))
    }
    expect(regrasDe(geral)).toEqual(expect.arrayContaining(['Allow: /$', 'Allow: /sobre', 'Allow: /privacidade', 'Allow: /termos', 'Disallow: /dashboard']))
  })

  it('a Vercel devolve a casca vazia (app.html) para as rotas da SPA; index.html pronto fica só para "/"', () => {
    const { rewrites } = JSON.parse(ler('vercel.json')) as { rewrites: { source: string; destination: string }[] }
    expect(rewrites).toContainEqual({ source: '/(.*)', destination: '/app.html' })
    expect(ler('package.json')).toContain('node scripts/prerender.mjs')
  })

  it('o sitemap só é gerado com VITE_SITE_URL e lista as rotas públicas', () => {
    const config = ler('vite.config.ts')
    expect(config).toContain('ROTAS_PUBLICAS.map')
    expect(config).toMatch(/if \(!siteUrl\) return/)
    expect(existsSync(path.join(raiz, 'public/sitemap.xml'))).toBe(false)
  })
})
