import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FILTRO_LOCAL_DEBOUNCE_MS, LISTA_VAZIA, semAcentoMinusculo, soMinusculo, useFiltroLocal } from '../useFiltroLocal'

interface Item { id: number; nome: string }
const itens: Item[] = [{ id: 1, nome: 'Bomba de Infusão' }, { id: 2, nome: 'Monitor' }, { id: 3, nome: 'Ventilador pulmonar' }]
const textoDe = (item: Item) => item.nome

describe('useFiltroLocal', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('termo vazio devolve todos os itens', () => {
    const { result } = renderHook(() => useFiltroLocal(itens, textoDe, ''))
    expect(result.current.map((i) => i.id)).toEqual([1, 2, 3])
  })

  it('aplica o filtro só depois do atraso e ignora acento e caixa', () => {
    const { result, rerender } = renderHook(({ busca }) => useFiltroLocal(itens, textoDe, busca), { initialProps: { busca: '' } })
    rerender({ busca: 'INFUSAO' })
    expect(result.current).toHaveLength(3) // ainda dentro do atraso
    act(() => { vi.advanceTimersByTime(FILTRO_LOCAL_DEBOUNCE_MS) })
    expect(result.current.map((i) => i.id)).toEqual([1])
  })

  it('com soMinusculo mantém o acento significativo', () => {
    const { result } = renderHook(() => useFiltroLocal(itens, textoDe, 'infusao', soMinusculo))
    act(() => { vi.advanceTimersByTime(FILTRO_LOCAL_DEBOUNCE_MS) })
    expect(result.current).toEqual([])
  })

  it('calcula o texto de cada item uma vez por conjunto de dados, não a cada tecla', () => {
    const texto = vi.fn(textoDe)
    const { rerender } = renderHook(({ busca }) => useFiltroLocal(itens, texto, busca), { initialProps: { busca: '' } })
    expect(texto).toHaveBeenCalledTimes(3)
    for (const busca of ['m', 'mo', 'mon']) {
      rerender({ busca })
      act(() => { vi.advanceTimersByTime(FILTRO_LOCAL_DEBOUNCE_MS) })
    }
    expect(texto).toHaveBeenCalledTimes(3)
  })

  it('lista vazia estável e normalização', () => {
    expect(LISTA_VAZIA).toHaveLength(0)
    expect(semAcentoMinusculo('Ábaco Ção')).toBe('abaco cao')
  })
})
