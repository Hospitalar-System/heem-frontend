import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { backoffDelaySeconds, useLoginBackoff } from '../hooks/useLoginBackoff'

describe('backoffDelaySeconds', () => {
  it('livre até a 2ª falha; 5 s, 15 s e 60 s a partir da 3ª', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 20].map(backoffDelaySeconds)).toEqual([0, 0, 0, 5, 15, 60, 60, 60])
  })
})

describe('useLoginBackoff', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('bloqueia depois de 3 falhas seguidas, libera com o tempo e zera ao acertar', () => {
    const { result } = renderHook(() => useLoginBackoff())
    act(() => { result.current.registerFailure(); result.current.registerFailure() })
    expect(result.current.blocked).toBe(false)

    act(() => result.current.registerFailure())
    expect(result.current.blocked).toBe(true)
    expect(result.current.remainingSeconds).toBe(5)

    act(() => { vi.advanceTimersByTime(5_250) })
    expect(result.current.blocked).toBe(false)

    act(() => result.current.registerFailure())
    expect(result.current.remainingSeconds).toBe(15)

    act(() => result.current.reset())
    expect(result.current.blocked).toBe(false)
    act(() => { result.current.registerFailure(); result.current.registerFailure() })
    expect(result.current.blocked).toBe(false)
  })
})
