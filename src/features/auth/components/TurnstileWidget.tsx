import { useEffect, useRef, useState } from 'react'
import { authConfig } from '@/lib/auth-config'

interface TurnstileApi {
  render: (element: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

declare global {
  interface Window { turnstile?: TurnstileApi }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<void> | null = null

/** Carrega o script do Cloudflare uma única vez, só quando um widget é montado (telas de login e recuperação). */
function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => { scriptPromise = null; script.remove(); reject(new Error('turnstile')) }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * CAPTCHA do Cloudflare Turnstile. Sem `VITE_TURNSTILE_SITE_KEY` não renderiza nada e não carrega script algum.
 * `onToken` recebe o token ao resolver o desafio e `null` quando expira, falha ou é reiniciado; `resetSignal`
 * (contador) pede um desafio novo, já que o token é de uso único.
 */
export function TurnstileWidget({ onToken, resetSignal = 0 }: { onToken: (token: string | null) => void; resetSignal?: number }) {
  const siteKey = authConfig.turnstileSiteKey
  const container = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const callback = useRef(onToken)
  const [failed, setFailed] = useState(false)
  useEffect(() => { callback.current = onToken })

  useEffect(() => {
    if (!siteKey) return
    let cancelled = false
    loadTurnstile().then(() => {
      if (cancelled || !container.current || !window.turnstile) return
      widgetId.current = window.turnstile.render(container.current, {
        sitekey: siteKey,
        callback: (token: string) => callback.current(token),
        'expired-callback': () => callback.current(null),
        'error-callback': () => callback.current(null),
        theme: 'auto',
        size: 'flexible',
      })
    }).catch(() => { if (!cancelled) setFailed(true) })
    return () => {
      cancelled = true
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current)
      widgetId.current = null
    }
  }, [siteKey])

  useEffect(() => {
    if (resetSignal > 0 && widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current)
      callback.current(null)
    }
  }, [resetSignal])

  if (!siteKey) return null
  return <div>
    <div ref={container} data-testid="turnstile" />
    {failed && <p role="alert" className="text-sm text-danger">Não foi possível carregar a verificação de segurança. Recarregue a página ou tente de outra rede.</p>}
  </div>
}
