// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { assuntos } from '@/features/landing/content/assuntos'
import { renderPagina } from '../inicio'

/** Como no build: sem window nem document. */
describe('HTML da página inicial gerado no build', () => {
  it('traz a página pronta, sem cair no render de cliente', () => {
    const view = renderPagina('/')
    expect(view).toContain('id="hero-titulo"')
    expect(view).toContain('Agendar demonstração')
    expect(view).not.toContain('<!--$!-->')
  })

  it('declara o desenho do símbolo uma vez só', () => {
    const view = renderPagina('/')
    expect(view.match(/id="veron-simbolo"/g)).toHaveLength(1)
    expect(view.match(/<use href="#veron-simbolo"/g)?.length).toBeGreaterThan(0)
  })
})

describe('páginas de assunto geradas no build', () => {
  it.each(assuntos.map((a) => [a.path, a] as const))('%s traz um h1, o texto e os links entre si', (path, assunto) => {
    const view = renderPagina(path)
    expect(view).not.toContain('<!--$!-->')
    expect(view.match(/<h1/g)).toHaveLength(1)
    expect(view).toContain(assunto.secoes[0].titulo)
    expect(view).toContain(assunto.perguntas[0].pergunta)
    for (const outro of assuntos.filter((a) => a.path !== path)) expect(view).toContain(`href="${outro.path}"`)
  })
})
