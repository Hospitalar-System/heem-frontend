import { Suspense, type ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { assuntos } from '@/features/landing/content/assuntos'
import { AssuntoPage } from '@/features/landing/pages/AssuntoPage'
import { LandingPage } from '@/features/landing/pages/LandingPage'

interface RotaPronta {
  path: string
  /** Chave da página no manifesto do Vite (de onde sai o CSS). */
  modulo: string
  /** Trecho que o HTML precisa ter. */
  contem: string
  elemento: ReactNode
}

export const ROTAS_PRONTAS: RotaPronta[] = [
  { path: '/', modulo: 'src/features/landing/pages/LandingPage.tsx', contem: 'id="hero-titulo"', elemento: <LandingPage /> },
  ...assuntos.map((a) => ({ path: a.path, modulo: 'src/features/landing/pages/AssuntoPage.tsx', contem: 'id="as-texto"', elemento: <AssuntoPage /> })),
]

/**
 * HTML das páginas geradas no build (scripts/prerender.mjs), com os mesmos componentes do app: o React o assume no
 * navegador (hydrateRoot, em main.tsx) sem recriar os elementos, então a animação de entrada não recomeça.
 */
export function renderPagina(path: string): string {
  const rota = ROTAS_PRONTAS.find((r) => r.path === path)
  if (!rota) throw new Error(`rota sem página pronta: ${path}`)
  const router = createMemoryRouter([{ path, element: <Suspense fallback={null}>{rota.elemento}</Suspense> }], { initialEntries: [path] })
  return renderToString(<AppProviders><RouterProvider router={router} /></AppProviders>)
}
