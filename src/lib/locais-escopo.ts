/** O local escolhido e os que estão dentro dele: o mesmo escopo que o servidor usa no filtro por local. */
export function locaisDoEscopo(localId: string, locais: { id: string; paiId?: string | null }[]) {
  const escopo = new Set<string>()
  const fila = [localId]
  while (fila.length) {
    const atual = fila.pop() as string
    if (escopo.has(atual)) continue
    escopo.add(atual)
    locais.filter((l) => l.paiId === atual).forEach((l) => fila.push(l.id))
  }
  return escopo
}
