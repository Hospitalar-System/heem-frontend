// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { renderInicio } from '../inicio'

/** Como no build: sem window nem document. */
describe('HTML da página inicial gerado no build', () => {
  it('traz a página pronta, sem cair no render de cliente', () => {
    const view = renderInicio()
    expect(view).toContain('id="hero-titulo"')
    expect(view).toContain('Agendar demonstração')
    expect(view).not.toContain('<!--$!-->')
  })

  it('declara o desenho do símbolo uma vez só', () => {
    const view = renderInicio()
    expect(view.match(/id="veron-simbolo"/g)).toHaveLength(1)
    expect(view.match(/<use href="#veron-simbolo"/g)?.length).toBeGreaterThan(0)
  })
})
