import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { assuntos } from '../content/assuntos'
import { LINKS_DE_ASSUNTO } from '../content/assuntos-links'
import { dadosDaRota, ROTAS_PUBLICAS } from '../content/seo'

const ler = (arquivo: string) => readFileSync(path.resolve(import.meta.dirname, '../../../..', arquivo), 'utf8').replaceAll('\r', '')

describe('páginas de assunto', () => {
  it.each(assuntos.map((a) => [a.path, a] as const))('%s está no roteador, na Vercel, no robots, no llms.txt, no sitemap e no monitoramento', (caminho) => {
    expect(ler('src/app/router.tsx')).toContain(`'${caminho}'`)
    expect(ler('vercel.json')).toContain(`"source": "${caminho}"`)
    expect(ler('public/llms.txt')).toContain(`https://veronsystem.com.br${caminho})`)
    expect(ler('src/lib/monitoring.ts')).toContain(`'${caminho}'`)
    expect(ROTAS_PUBLICAS.map((r) => r.path)).toContain(caminho)
    const grupos = ler('public/robots.txt').split('User-agent: ').slice(1)
    for (const grupo of grupos) expect(grupo).toContain(`Allow: ${caminho}\n`)
  })

  it('o rodapé lista as mesmas páginas, com os mesmos nomes', () => {
    expect(LINKS_DE_ASSUNTO.map((l) => ({ ...l }))).toEqual(assuntos.map((a) => ({ path: a.path, nome: a.nome })))
  })

  it('cada uma tem título e descrição próprios, dentro do que a busca mostra', () => {
    expect(new Set(assuntos.map((a) => a.title)).size).toBe(assuntos.length)
    expect(new Set(assuntos.map((a) => a.description)).size).toBe(assuntos.length)
    for (const a of assuntos) {
      expect(a.title.length).toBeLessThanOrEqual(65)
      expect(a.description.length).toBeLessThanOrEqual(170)
    }
  })

  it('não repetem parágrafo entre si', () => {
    const paragrafos = assuntos.flatMap((a) => a.secoes.flatMap((s) => [...s.paragrafos, ...(s.fecho ?? [])]))
    expect(new Set(paragrafos).size).toBe(paragrafos.length)
  })

  it('os dados estruturados têm a trilha e as mesmas perguntas da página', () => {
    for (const a of assuntos) {
      const dados = dadosDaRota(a.path, 'https://veronsystem.com.br') as { '@type': string; mainEntity?: { name: string }[] }[]
      expect(dados.map((d) => d['@type'])).toEqual(['Organization', 'WebSite', 'BreadcrumbList', 'FAQPage'])
      expect(dados[3].mainEntity!.map((q) => q.name)).toEqual(a.perguntas.map((q) => q.pergunta))
    }
  })

  it('a página da RDC 509 cita fonte oficial', () => {
    const rdc = assuntos.find((a) => a.path === '/rdc-509')!
    expect(rdc.fontes!.every((f) => /datalegis\.net|saude\.gov\.br|in\.gov\.br/.test(f.url))).toBe(true)
  })
})
