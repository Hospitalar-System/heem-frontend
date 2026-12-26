import { useEffect, useRef, type RefObject } from 'react'
import { iniciarMotor, type Motor, type Pagina } from '../motor/motor'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * Liga o motor de animação (linha que se traça com a rolagem, varal de recursos, cor do topo, revelação por rolagem,
 * cartões empilhados, índice dos documentos legais) à página montada, e leva a tela à seção do endereço (`/#recursos`).
 */
export function useMotor(raiz: RefObject<HTMLElement | null>, pagina: Pagina) {
  const motor = useRef<Motor | null>(null)
  const calmo = usePrefersReducedMotion()

  useEffect(() => {
    const el = raiz.current
    if (!el) return undefined
    motor.current = iniciarMotor({ raiz: el, pagina, calmo })
    const alvo = decodeURIComponent(window.location.hash.slice(1))
    let cancelado = false
    const irParaASecao = () => {
      if (cancelado) return
      const secao = alvo ? document.getElementById(alvo) : null
      window.setTimeout(() => {
        if (cancelado) return
        // Página que veio pronta no HTML pode já ter sido rolada antes de o React assumir: não puxa a pessoa de volta.
        if (el.closest('[data-prerender]') && (window.scrollY > 0 || !secao)) return
        if (secao) secao.scrollIntoView({ behavior: 'instant' as ScrollBehavior })
        else window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      }, 60)
    }
    if (document.fonts?.ready) void document.fonts.ready.then(irParaASecao)
    else irParaASecao()
    return () => {
      cancelado = true
      motor.current?.destruir()
      motor.current = null
    }
  }, [raiz, pagina, calmo])

  return motor
}
