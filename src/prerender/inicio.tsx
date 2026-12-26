import { Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { LandingPage } from '@/features/landing/pages/LandingPage'

/**
 * HTML da página inicial gerado no build (scripts/prerender.mjs), com os mesmos componentes do app: o React o assume
 * no navegador (hydrateRoot, em main.tsx) sem recriar os elementos, então a animação de entrada não recomeça.
 */
export function renderInicio(): string {
  const router = createMemoryRouter([{ path: '/', element: <Suspense fallback={null}><LandingPage /></Suspense> }])
  return renderToString(<AppProviders><RouterProvider router={router} /></AppProviders>)
}
