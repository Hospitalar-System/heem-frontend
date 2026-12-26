import { ROBOTS_INDEXAR, ROBOTS_NAO_INDEXAR, type MetaRota } from './seo.ts'

/** Troca de metas no HTML do build (usada pelo plugin do Vite em vite.config.ts e pelos testes). */
const escaparHtml = (texto: string) => texto.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

function trocarMeta(html: string, atributo: 'name' | 'property', chave: string, valor: string) {
  const padrao = new RegExp(`(<meta ${atributo}="${chave}" content=")[^"]*(")`)
  return html.replace(padrao, (_, antes: string, depois: string) => `${antes}${escaparHtml(valor)}${depois}`)
}

export function blocoJsonLd(dados: object[]) {
  const scripts = dados.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replaceAll('<', '\\u003c')}</script>`)
  return `<!--jsonld-->${scripts.join('')}<!--/jsonld-->`
}

/** Aplica título, descrição, canonical, robots, Open Graph e Twitter Card de uma rota sobre o index.html do build. */
export function paginaDaRota(base: string, meta: MetaRota, opcoes: { siteUrl: string; indexar: boolean; dados: object[] }) {
  const url = `${opcoes.siteUrl}${meta.path}`
  let html = base.replace(/<title>[^<]*<\/title>/, `<title>${escaparHtml(meta.title)}</title>`)
  html = trocarMeta(html, 'name', 'description', meta.description)
  html = trocarMeta(html, 'name', 'robots', opcoes.indexar ? ROBOTS_INDEXAR : ROBOTS_NAO_INDEXAR)
  for (const chave of ['og:title', 'twitter:title']) html = trocarMeta(html, chave.startsWith('og') ? 'property' : 'name', chave, meta.title)
  for (const chave of ['og:description', 'twitter:description']) html = trocarMeta(html, chave.startsWith('og') ? 'property' : 'name', chave, meta.description)
  html = trocarMeta(html, 'property', 'og:url', url)
  html = opcoes.indexar
    ? html.replace(/(<link rel="canonical" href=")[^"]*(")/, (_, a: string, d: string) => `${a}${escaparHtml(url)}${d}`)
    : html.replace(/\s*<link rel="canonical"[^>]*>/, '')
  return html.replace(/<!--jsonld-->[\s\S]*?<!--\/jsonld-->/, blocoJsonLd(opcoes.dados))
}
