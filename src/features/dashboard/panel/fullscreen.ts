import { useCallback, useEffect, useState, type RefObject } from 'react'

/** A Fullscreen API existe neste navegador? (o botão some quando não.) */
export const fullscreenSupported = () => typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen) && document.fullscreenEnabled !== false

/** Tela cheia de um elemento, sincronizada com `fullscreenchange` (Esc sai e o estado acompanha). */
export function useFullscreen(target: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(() => typeof document !== 'undefined' && document.fullscreenElement !== null)
  useEffect(() => {
    const onChange = () => setActive(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const enter = useCallback(async () => { try { await target.current?.requestFullscreen() } catch { /* o navegador recusou: segue no modo normal */ } }, [target])
  const exit = useCallback(async () => { try { if (document.fullscreenElement) await document.exitFullscreen() } catch { /* já saiu */ } }, [])
  return { active, enter, exit, supported: fullscreenSupported() }
}
