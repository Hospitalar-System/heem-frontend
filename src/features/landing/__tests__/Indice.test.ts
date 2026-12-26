import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { iniciarMotor, type Motor, type Pagina } from '../motor/motor'

/** Página de 4 seções numa janela de 800: a linha de leitura fica em 320 e a rolagem vai até 1200. */
const ALTURA = 800
const TOTAL = 2000
const TOPOS = [300, 900, 1500, 1700]
const IDS = ['a', 'b', 'c', 'd']

let rolagem = 0
let motor: Motor

const marcado = () => Array.from(document.querySelectorAll('.ind li.on a'), (a) => a.getAttribute('href'))
const rola = (y: number) => {
  rolagem = y
  window.dispatchEvent(new Event('scroll'))
}
const clica = (id: string) => document.querySelector<HTMLElement>(`.ind a[href="#${id}"]`)!.click()

async function montar(pagina: Pagina) {
  document.body.innerHTML = `<div id="raiz"><main class="pg"><div class="lei">
    <nav class="ind"><ul>${IDS.map((id) => `<li><a href="#${id}">${id}</a></li>`).join('')}</ul></nav>
    <div>${IDS.map((id) => `<section id="${id}"></section>`).join('')}</div></div></main></div>`
  document.querySelectorAll('.lei section').forEach((s, i) => {
    s.getBoundingClientRect = () => ({ top: TOPOS[i] - rolagem, bottom: (TOPOS[i + 1] ?? 1900) - rolagem }) as DOMRect
  })
  motor = iniciarMotor({ raiz: document.getElementById('raiz')!, pagina, calmo: true })
  await document.fonts?.ready
}

beforeEach(() => {
  rolagem = 0
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => rolagem)
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(ALTURA)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(TOTAL)
})

afterEach(() => {
  motor.destruir()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe.each(['assunto', 'privacidade', 'termos'] as const)('índice da página (%s)', (pagina) => {
  it('acompanha a rolagem nos dois sentidos e passa por todas as seções, até as que não sobem à linha', async () => {
    await montar(pagina)
    const percurso = (ys: number[]) => {
      const vistos: string[] = []
      for (const y of ys) {
        rola(y)
        const [m] = marcado()
        if (vistos.at(-1) !== m) vistos.push(m!)
      }
      return vistos
    }
    const desce = Array.from({ length: 61 }, (_, i) => i * 20)
    expect(percurso(desce)).toEqual(['#a', '#b', '#c', '#d'])
    expect(percurso([...desce].reverse())).toEqual(['#d', '#c', '#b', '#a'])
  })

  it('mantém o item clicado marcado até a pessoa rolar por conta própria', async () => {
    await montar(pagina)
    clica('c')
    expect(marcado()).toEqual(['#c'])
    rola(400) // a caminho, a seção ainda fora da tela
    expect(marcado()).toEqual(['#c'])
    rola(1200) // fim da página: "c" não chega ao topo
    expect(marcado()).toEqual(['#c'])
    window.dispatchEvent(new Event('wheel'))
    rola(0)
    expect(marcado()).toEqual(['#a'])
  })
})
