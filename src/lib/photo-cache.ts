/**
 * Fotos ficam guardadas no navegador (Cache Storage), pela versão da foto: trocar a foto muda a chave. Sem isso cada
 * visita pede uma URL assinada nova e o navegador baixa a mesma imagem outra vez.
 */
const CACHE = 'veron-fotos'
const memoria = new Map<string, string>()

/** Foto já aberta nesta sessão: permite desenhar sem estado de carregamento. */
export function fotoNaMemoria(chave: string) {
  return memoria.get(chave)
}

/**
 * Endereço para exibir a foto. Só pede a URL assinada quando a foto ainda não está guardada. Se o navegador não tiver
 * Cache Storage ou o download falhar, devolve a própria URL assinada (comportamento anterior).
 */
export async function obterFoto(chave: string, urlAssinada: () => Promise<string>): Promise<string> {
  const pronta = memoria.get(chave)
  if (pronta) return pronta
  const cache = await abrir()
  if (!cache) return urlAssinada()
  const endereco = `${window.location.origin}/__fotos/${chave}`
  const guardada = await cache.match(endereco).catch(() => undefined)
  if (guardada) return lembrar(chave, await guardada.blob())
  const url = await urlAssinada()
  try {
    const resposta = await fetch(url)
    if (!resposta.ok) return url
    await cache.put(endereco, resposta.clone()).catch(() => undefined)
    return lembrar(chave, await resposta.blob())
  } catch {
    return url
  }
}

/** Ao sair da conta: nada do cliente anterior fica no navegador. */
export async function limparFotos() {
  for (const url of memoria.values()) URL.revokeObjectURL(url)
  memoria.clear()
  if (typeof caches !== 'undefined') await caches.delete(CACHE).catch(() => false)
}

async function abrir() {
  if (typeof caches === 'undefined') return null
  return caches.open(CACHE).catch(() => null)
}

function lembrar(chave: string, imagem: Blob) {
  const url = URL.createObjectURL(imagem)
  memoria.set(chave, url)
  return url
}
