/* eslint-disable testing-library/no-node-access -- o teste compara os próprios elementos antes e depois da hidratação */
import { act, configure, screen, waitFor } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderPagina } from '../inicio'

configure({ asyncUtilTimeout: 5000 })

let raiz: Root | null = null

afterEach(() => {
  act(() => raiz?.unmount())
  raiz = null
  document.body.innerHTML = ''
  localStorage.clear()
  vi.restoreAllMocks()
})

/** O HTML do build e o app de verdade (roteador e provedores de main.tsx) precisam produzir a mesma árvore. */
describe.each(['light', 'dark'])('o React assume o HTML do build (tema salvo: %s)', (tema) => {
  it('sem divergência e sem recriar os elementos', async () => {
    localStorage.setItem('heem-theme-mode', tema)
    window.history.pushState({}, '', '/')
    const container = document.createElement('div')
    container.innerHTML = renderPagina('/')
    document.body.append(container)
    const titulo = container.querySelector('#hero-titulo')
    const heroDoBuild = container.querySelector('.hero')!.innerHTML

    vi.resetModules()
    const [{ AppRouter }, { AppProviders }] = await Promise.all([import('@/app/router'), import('@/app/providers')])
    await import('@/features/landing/pages/LandingPage')
    const erros = vi.spyOn(console, 'error')
    const recuperaveis: unknown[] = []
    await act(async () => {
      raiz = hydrateRoot(container, <AppProviders><AppRouter /></AppProviders>, { onRecoverableError: (e) => recuperaveis.push(e) })
    })

    const interruptor = screen.getByRole('switch', { name: 'Modo escuro' })
    await waitFor(() => expect(interruptor).toHaveProperty('checked', tema === 'dark'))
    expect(recuperaveis).toEqual([])
    expect(erros).not.toHaveBeenCalled()
    expect(container.querySelector('#hero-titulo')).toBe(titulo)
    expect(container.querySelector('.hero')!.innerHTML).toBe(heroDoBuild)
  })
})
