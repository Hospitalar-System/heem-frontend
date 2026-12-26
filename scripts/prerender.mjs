// Pós-build: dist/app.html fica como a casca vazia do app (destino do rewrite para as demais rotas) e dist/index.html
// (só a rota "/") ganha a página inicial pronta, o CSS dela e o tema aplicado antes do primeiro desenho.
/* global console, Buffer */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = path.resolve('dist')
const indice = path.join(dist, 'index.html')
const casca = fs.readFileSync(indice, 'utf8')
if (!casca.includes('<div id="root"></div>')) throw new Error('prerender: dist/index.html sem <div id="root"></div> (rode o vite build antes)')
fs.writeFileSync(path.join(dist, 'app.html'), casca)

// Cada página pronta parte da casca (ou da cópia com as metas da rota, feita pelo plugin do Vite) e ganha o HTML dos
// próprios componentes, o CSS dela e o script do tema antes do primeiro desenho.
const { renderPagina, ROTAS_PRONTAS } = await import(pathToFileURL(path.resolve('dist-ssr/inicio.js')).href)
const manifesto = JSON.parse(fs.readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8'))

function cssDaPagina(pagina) {
  if (!manifesto[pagina]) throw new Error(`prerender: ${pagina} fora do manifesto`)
  const css = new Set()
  const vistos = new Set()
  const juntar = (chave) => {
    if (vistos.has(chave)) return
    vistos.add(chave)
    const item = manifesto[chave]
    for (const arquivo of item.css ?? []) css.add(arquivo)
    for (const dep of item.imports ?? []) juntar(dep)
  }
  juntar(pagina)
  return [...css]
}

for (const { path: rota, modulo, contem } of ROTAS_PRONTAS) {
  const arquivo = path.join(dist, rota, 'index.html')
  const base = rota === '/' ? casca : fs.readFileSync(arquivo, 'utf8')
  const html = renderPagina(rota)
  for (const trecho of [contem, 'class="lpv5 js"']) {
    if (!html.includes(trecho)) throw new Error(`prerender: HTML de ${rota} sem ${trecho}`)
  }
  // Sem modulepreload dos trechos da página: com o HTML já pronto, eles só disputariam banda com o CSS, que é o que
  // segura o primeiro desenho (medido: o primeiro desenho piora cerca de 0,2 s com eles).
  const tags = [
    '<script src="/tema.js"></script>',
    ...cssDaPagina(modulo).filter((f) => !base.includes(f)).map((f) => `<link rel="stylesheet" crossorigin href="/${f}">`),
  ]
  fs.writeFileSync(arquivo, base.replace('</head>', `  ${tags.join('\n    ')}\n  </head>`).replace('<div id="root"></div>', () => `<div id="root" data-prerender="${rota}">${html}</div>`))
  console.log(`prerender: ${rota} com ${Math.round(Buffer.byteLength(html) / 1024)} KB de HTML`)
}
fs.rmSync(path.join(dist, '.vite'), { recursive: true, force: true })
fs.rmSync(path.resolve('dist-ssr'), { recursive: true, force: true })
