import { createContext, useContext, type MutableRefObject } from 'react'
import type { Agendar } from './content/origem'
import type { Motor } from './motor/motor'

export interface ContextoLanding {
  /** '' na página inicial (âncoras locais); '/' nas demais (âncoras levam à página inicial). */
  base: '' | '/'
  agendar: Agendar
  /** Motor de animação da página (linha, varal, topo). Nulo até a página montar ou sem suporte do navegador. */
  motor: MutableRefObject<Motor | null>
}

export const ContextoLandingCtx = createContext<ContextoLanding>({ base: '', agendar: () => undefined, motor: { current: null } })

export function useLanding() {
  return useContext(ContextoLandingCtx)
}
