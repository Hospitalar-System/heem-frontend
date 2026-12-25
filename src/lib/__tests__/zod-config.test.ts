import { describe, expect, it } from 'vitest'

describe('zod-config', () => {
  it('liga o modo sem JIT no zod sem importá-lo', async () => {
    await import('../zod-config')
    const { z } = await import('zod')
    expect(z.config().jitless).toBe(true)
  })
})
