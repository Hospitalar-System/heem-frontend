import { useCallback, useEffect, useRef, useState } from 'react'

/** Falhas seguidas toleradas antes de bloquear. */
export const BACKOFF_FREE_FAILURES = 3
/** Espera após a 3ª, 4ª e 5ª (ou mais) falha seguida, em segundos. */
const delays = [5, 15, 60] as const

/** Segundos de bloqueio depois de `failures` falhas seguidas (0 = livre). */
export function backoffDelaySeconds(failures: number): number {
  if (failures < BACKOFF_FREE_FAILURES) return 0
  return delays[Math.min(failures - BACKOFF_FREE_FAILURES, delays.length - 1)]
}

/**
 * Atrito no cliente contra tentativas em sequência: depois de 3 falhas de login seguidas o botão trava por tempo
 * crescente (5 s, 15 s, 60 s). Zera ao acertar. Só em memória (nada em localStorage/cookie): recarregar a página
 * reinicia a contagem, então a proteção real continua no servidor (rate limit e CAPTCHA do Supabase).
 */
export function useLoginBackoff() {
  const failures = useRef(0)
  const [blockedUntil, setBlockedUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (blockedUntil <= Date.now()) return
    const timer = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= blockedUntil) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [blockedUntil])

  const registerFailure = useCallback(() => {
    failures.current += 1
    const seconds = backoffDelaySeconds(failures.current)
    if (seconds > 0) { const start = Date.now(); setNow(start); setBlockedUntil(start + seconds * 1000) }
  }, [])
  const reset = useCallback(() => { failures.current = 0; setBlockedUntil(0) }, [])

  const remainingSeconds = Math.max(0, Math.ceil((blockedUntil - now) / 1000))
  return { blocked: remainingSeconds > 0, remainingSeconds, registerFailure, reset }
}
