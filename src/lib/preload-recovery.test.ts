import { describe, expect, it, vi } from 'vitest'
import { PRELOAD_RELOAD_KEY, reloadOnceOnPreloadError } from './preload-recovery'

function fakeStorage() {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('reloadOnceOnPreloadError', () => {
  it('recarrega na primeira vez e não entra em loop na seguinte', () => {
    const storage = fakeStorage()
    const reload = vi.fn()
    const event = { preventDefault: vi.fn() }
    expect(reloadOnceOnPreloadError(event, { storage, reload, now: () => 1_000 })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(storage.getItem(PRELOAD_RELOAD_KEY)).toBe('1000')
    expect(reloadOnceOnPreloadError(event, { storage, reload, now: () => 5_000 })).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('permite nova recarga depois da janela (outro redeploy na mesma aba)', () => {
    const storage = fakeStorage()
    const reload = vi.fn()
    reloadOnceOnPreloadError({ preventDefault: vi.fn() }, { storage, reload, now: () => 1_000 })
    expect(reloadOnceOnPreloadError({ preventDefault: vi.fn() }, { storage, reload, now: () => 40_000 })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('sem storage gravável não recarrega (evita loop)', () => {
    const reload = vi.fn()
    const storage = { getItem: () => null, setItem: () => { throw new Error('bloqueado') } }
    expect(reloadOnceOnPreloadError({ preventDefault: vi.fn() }, { storage, reload })).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})
