import { useEffect, useState } from 'react'

/** Busca com debounce local (sem URL), para campos dentro de modais: `entrada` é imediato; `termo` muda depois de 300 ms. */
export function useServerSearchValue(delay = 300) {
  const [entrada, setEntrada] = useState('')
  const [termo, setTermo] = useState('')
  useEffect(() => {
    const next = entrada.trim()
    const timer = setTimeout(() => setTermo(next), delay)
    return () => clearTimeout(timer)
  }, [entrada, delay])
  return { entrada, setEntrada, termo }
}
