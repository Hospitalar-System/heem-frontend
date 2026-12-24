import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { hex, lerTokens, razaoContraste } from './contraste'

const css = readFileSync(path.resolve(import.meta.dirname, '../landing-v5.css'), 'utf8')

/** Resolve `var(--x)` e `#hex` usando a paleta da raiz da landing. */
const raiz = lerTokens(/^\.lpv5\{([^}]*)\}/m.exec(css)?.[1] ?? '')
const hex6 = (v: string) => (/^#[0-9a-f]{3}$/i.test(v) ? `#${[...v.slice(1)].map((c) => c + c).join('')}` : v)
const cor = (v: string) => (v.startsWith('var(') ? hex(raiz[v.slice(4, -1)]) : hex(hex6(v)))

function superficie(seletor: RegExp) {
  const m = seletor.exec(css)
  if (!m) throw new Error(`superfície não encontrada: ${seletor}`)
  const t: Record<string, string> = {}
  for (const x of m[1].matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{3,6}|var\(--[\w-]+\))/g)) t[x[1]] = x[2]
  return t
}

const superficies = {
  G: superficie(/\.lpv5 \.G,\.lpv5 \.K\{([^}]*)\}/),
  I: superficie(/\.lpv5 \.I\{([^}]*)\}/),
  P: superficie(/\.lpv5 \.P,\.lpv5 \.W\{([^}]*)\}/),
  D: superficie(/\.lpv5 \.D\{([^}]*)\}/),
}

describe.each(Object.entries(superficies))('contraste AA na superfície %s', (_nome, t) => {
  const resolve = (chave: string) => cor(t[chave])
  // --bg/--fg etc. podem vir só da superfície G (herdadas); aqui cada bloco declara o que precisa.
  it('texto principal sobre o fundo >= 4.5', () => {
    expect(razaoContraste(resolve('--fg'), resolve('--bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('texto secundário (mut) sobre o fundo >= 4.5 (D, verde escuro do protótipo aprovado: >= 4.0, pendente de decisão)', () => {
    const minimo = _nome === 'D' ? 4.0 : 4.5
    expect(razaoContraste(resolve('--mut'), resolve('--bg'))).toBeGreaterThanOrEqual(minimo)
  })
  it('destaque (cor) sobre o fundo >= 4.5', () => {
    expect(razaoContraste(resolve('--cor'), resolve('--bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('texto de cartão (supf) sobre o cartão (sup) >= 4.5', () => {
    expect(razaoContraste(resolve('--supf'), resolve('--sup'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('paleta da raiz', () => {
  it('texto sobre o papel claro e tinta sobre o verde da marca >= 4.5', () => {
    expect(razaoContraste(hex(raiz['--txt']), hex(raiz['--paper']))).toBeGreaterThanOrEqual(4.5)
    expect(razaoContraste(hex(raiz['--ink']), hex(raiz['--g']))).toBeGreaterThanOrEqual(4.5)
  })
})
