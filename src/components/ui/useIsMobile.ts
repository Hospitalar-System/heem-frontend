import { useEffect, useState } from 'react'

/** Abaixo de `sm` (640 px). Sem `matchMedia` (testes, SSR) vale como desktop. */
const query = '(max-width: 639px)'

function matches(query: string) {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
}

export function useIsMobile() {
  return useMediaQuery(query)
}

/** Mesma regra para outras larguras. */
export function useMediaQuery(query: string) {
  const [mobile, setMobile] = useState(() => matches(query))
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(query)
    const onChange = () => setMobile(media.matches)
    onChange()
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [query])
  return mobile
}
