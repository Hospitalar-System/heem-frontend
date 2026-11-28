import { useEffect, useState } from 'react'

/** Abaixo de `sm` (640 px). Sem `matchMedia` (testes, SSR) vale como desktop. */
const query = '(max-width: 639px)'

function matches() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
}

export function useIsMobile() {
  const [mobile, setMobile] = useState(matches)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(query)
    const onChange = () => setMobile(media.matches)
    onChange()
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])
  return mobile
}
