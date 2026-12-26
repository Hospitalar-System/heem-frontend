import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { faq } from '../content/faq'
import { dadosEstruturadosBase, dadosEstruturadosInicio, metaDaRota, ROTAS_PUBLICAS, ROTAS_SEM_INDEXAR } from '../content/seo'
import { paginaDaRota } from '../content/seo-html'

const raiz = path.resolve(import.meta.dirname, '../../../..')
const base = readFileSync(path.join(raiz, 'index.html'), 'utf8').replaceAll('__SITE_URL__', 'https://veronsystem.com.br')
const SITE = 'https://veronsystem.com.br'

const metaDe = (html: string, chave: string) => new RegExp(`<meta (?:name|property)="${chave}" content="([^"]*)"`).exec(html)?.[1]
const jsonLd = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]) as Record<string, unknown>)

describe('cópias estáticas das rotas (rastreadores que não executam JavaScript)', () => {
  it.each(ROTAS_PUBLICAS.filter((m) => m.path !== '/'))('$path leva título, descrição, canonical e Open Graph próprios, e é index, follow', (meta) => {
    const html = paginaDaRota(base, meta, { siteUrl: SITE, indexar: true, dados: dadosEstruturadosBase(SITE) })
    expect(html).toContain(`<title>${meta.title}</title>`)
    expect(metaDe(html, 'description')).toBe(meta.description)
    expect(metaDe(html, 'og:title')).toBe(meta.title)
    expect(metaDe(html, 'twitter:title')).toBe(meta.title)
    expect(metaDe(html, 'og:description')).toBe(meta.description)
    expect(metaDe(html, 'og:url')).toBe(`${SITE}${meta.path}`)
    expect(html).toContain(`<link rel="canonical" href="${SITE}${meta.path}" />`)
    expect(metaDe(html, 'robots')).toBe('index, follow')
    expect(metaDe(html, 'og:image')).toBe(`${SITE}/og-landing.png`)
    expect(jsonLd(html).map((d) => d['@type'])).toEqual(['Organization', 'WebSite'])
  })

  it.each(ROTAS_SEM_INDEXAR)('$path é noindex, sem canonical nem dados estruturados', (meta) => {
    const html = paginaDaRota(base, meta, { siteUrl: SITE, indexar: false, dados: [] })
    expect(metaDe(html, 'robots')).toBe('noindex, nofollow')
    expect(html).not.toContain('rel="canonical"')
    expect(jsonLd(html)).toHaveLength(0)
    expect(html).toContain(`<title>${meta.title}</title>`)
  })

  it('escapa aspas e sinais nos valores', () => {
    const html = paginaDaRota(base, { path: '/x', title: 'A "B" & <C>', description: 'd' }, { siteUrl: SITE, indexar: true, dados: [] })
    expect(html).toContain('<title>A &quot;B&quot; &amp; &lt;C></title>')
  })
})

describe('consistência de marca', () => {
  it('a home usa "VERON, gestão de engenharia clínica hospitalar" no título e na descrição; as internas, "Título | VERON"', () => {
    const [home, ...internas] = ROTAS_PUBLICAS
    expect(home.title).toBe('VERON, gestão de engenharia clínica hospitalar')
    expect(home.description).toMatch(/^VERON, gestão de engenharia clínica hospitalar:.*equipamentos, chamados e ordens de serviço/)
    for (const meta of internas) expect(meta.title).toMatch(/ \| VERON$/)
  })
})

describe('dados estruturados (JSON-LD)', () => {
  const inicio = dadosEstruturadosInicio(SITE) as Record<string, unknown>[]

  it('a página inicial tem Organization, WebSite, SoftwareApplication e FAQPage', () => {
    expect(inicio.map((d) => d['@type'])).toEqual(['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage'])
  })

  it('Organization traz nome, url, logo e as redes; o produto não inventa preço', () => {
    const org = inicio[0]
    expect(org).toMatchObject({ name: 'VERON', alternateName: 'VERON, gestão de engenharia clínica hospitalar', url: `${SITE}/`, logo: `${SITE}/simbolo-128.png` })
    expect(org.sameAs).toEqual(['https://www.instagram.com/veron.system/', 'https://br.linkedin.com/company/veron-system'])
    expect(inicio[2]).toMatchObject({ name: 'VERON, gestão de engenharia clínica hospitalar', applicationCategory: 'BusinessApplication' })
    expect(inicio[1]).toMatchObject({ name: 'VERON, gestão de engenharia clínica hospitalar' })
    expect(JSON.stringify(inicio)).not.toMatch(/offers|price/i)
  })

  it('o FAQPage nasce do mesmo conteúdo do FAQ da landing (fonte única)', () => {
    const entidades = (inicio[3].mainEntity as { name: string }[]).map((q) => q.name)
    expect(entidades).toEqual(faq.map((i) => i.pergunta))
  })

  it('o HTML da landing usa só o domínio configurado, sem hosts antigos', () => {
    const html = paginaDaRota(base, metaDaRota('/'), { siteUrl: SITE, indexar: true, dados: inicio })
    expect(html).not.toMatch(/vercel\.app|onrender|heem/i)
    expect(html).toContain(`<link rel="canonical" href="${SITE}/" />`)
  })
})
