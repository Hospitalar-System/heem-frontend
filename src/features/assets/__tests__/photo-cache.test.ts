import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { limparFotos, obterFoto } from '@/lib/photo-cache'

const guardadas = new Map<string, Response>()
const cache = {
  match: vi.fn(async (chave: string) => guardadas.get(chave)?.clone()),
  put: vi.fn(async (chave: string, resposta: Response) => { guardadas.set(chave, resposta) }),
}

describe('fotos guardadas no navegador', () => {
  let numero = 0
  beforeEach(() => {
    vi.stubGlobal('caches', { open: async () => cache, delete: async () => { guardadas.clear(); return true } })
    vi.stubGlobal('fetch', vi.fn(async () => new Response('imagem')))
    URL.createObjectURL = vi.fn(() => `blob:foto-${++numero}`)
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(async () => { await limparFotos(); vi.unstubAllGlobals() })

  it('baixa uma vez só e não pede outra URL assinada', async () => {
    const assinar = vi.fn(async () => 'https://storage/foto?assinatura=1')
    const primeira = await obterFoto('eq/miniatura/v1', assinar)
    const segunda = await obterFoto('eq/miniatura/v1', assinar)
    expect(segunda).toBe(primeira)
    expect(assinar).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('download que falha devolve a URL assinada', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('cors') }))
    expect(await obterFoto('eq/miniatura/v2', async () => 'https://storage/x')).toBe('https://storage/x')
  })
})
