import { useSyncExternalStore } from 'react'

const semAssinatura = () => () => {}

/**
 * Falso só enquanto o React assume o HTML que veio pronto do build (hidratação da página inicial); o primeiro render no
 * navegador precisa ser igual ao do build. Em render normal (createRoot) já começa verdadeiro.
 */
export function useHidratado() {
  return useSyncExternalStore(semAssinatura, () => true, () => false)
}
