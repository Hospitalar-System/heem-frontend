import { useEffect, useMemo, useRef, useState } from 'react'

/** Atraso entre a última tecla e a aplicação do filtro local (o campo continua imediato). */
export const FILTRO_LOCAL_DEBOUNCE_MS = 200

/** Texto de comparação sem acento e sem caixa (busca tolerante, como a do servidor). */
export function semAcentoMinusculo(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
}

/** Só minúsculas, sem tirar acento (as buscas que nunca foram tolerantes a acento mantêm o comportamento). */
export function soMinusculo(valor: string): string {
  return valor.toLocaleLowerCase('pt-BR')
}

/** Lista vazia estável: `dados ?? LISTA_VAZIA` não refaz a indexação a cada render enquanto os dados não chegam. */
export const LISTA_VAZIA: readonly never[] = Object.freeze([] as never[])

export function useDebouncedValue<T>(valor: T, atrasoMs = FILTRO_LOCAL_DEBOUNCE_MS): T {
  const [atrasado, setAtrasado] = useState(valor)
  useEffect(() => {
    const timer = setTimeout(() => setAtrasado(valor), atrasoMs)
    return () => clearTimeout(timer)
  }, [valor, atrasoMs])
  return atrasado
}

/**
 * Filtro de lista em memória por digitação. O texto de cada item é calculado e normalizado UMA vez por conjunto de
 * dados (não a cada tecla), o termo é normalizado uma vez por mudança e só é aplicado ~200 ms depois da última tecla.
 * `textoDe` e `normalizar` devem depender só do item (a indexação refaz apenas quando `itens` muda). Termo vazio
 * devolve a própria lista.
 */
export function useFiltroLocal<T>(
  itens: readonly T[],
  textoDe: (item: T) => string,
  busca: string,
  normalizar: (valor: string) => string = semAcentoMinusculo,
): T[] {
  const textoRef = useRef(textoDe)
  textoRef.current = textoDe
  const normalizarRef = useRef(normalizar)
  normalizarRef.current = normalizar

  const indexados = useMemo(
    () => itens.map((item) => ({ item, texto: normalizarRef.current(textoRef.current(item)) })),
    [itens],
  )
  const termo = normalizar(useDebouncedValue(busca).trim())
  return useMemo(
    () => (termo ? indexados.filter((entrada) => entrada.texto.includes(termo)).map((entrada) => entrada.item) : [...itens]),
    [indexados, termo, itens],
  )
}
