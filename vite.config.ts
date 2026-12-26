import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv, type Plugin, type UserConfig } from 'vite'
import { dadosDaRota } from './src/features/landing/content/seo-assuntos.ts'
import { dadosEstruturadosInicio, ROTAS_PUBLICAS, ROTAS_SEM_INDEXAR, type MetaRota } from './src/features/landing/content/seo.ts'
import { blocoJsonLd, paginaDaRota } from './src/features/landing/content/seo-html.ts'

/**
 * SEO sem renderização no servidor (Story L4): troca __SITE_URL__ no index.html por VITE_SITE_URL (sem barra final;
 * vazio = URLs relativas), acrescenta os dados estruturados e o preload da fonte e, só quando a URL existe, emite
 * sitemap.xml (URLs relativas não são válidas em sitemap). No pós-build gera cópias estáticas do index.html para
 * /sobre, /privacidade, /termos e as telas de acesso (dist/<rota>/index.html), com as metas de cada rota: rastreadores
 * de compartilhamento (WhatsApp, LinkedIn) não executam JavaScript. A Vercel serve o arquivo existente antes do rewrite.
 */
function siteUrlPlugin(): Plugin {
  let siteUrl = ''
  let outDir = 'dist'
  return {
    name: 'heem-site-url',
    config(_, { mode }) {
      siteUrl = (loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')
    },
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const fonte = Object.keys(ctx.bundle ?? {}).find((nome) => /(^|\/)mona-[^/]*\.woff2$/.test(nome))
        const preload = fonte ? `<link rel="preload" href="/${fonte}" as="font" type="font/woff2" crossorigin />` : ''
        return html
          .replace('<!--preload-fonte-->', preload)
          .replace(/<!--jsonld--><!--\/jsonld-->/, blocoJsonLd(dadosEstruturadosInicio(siteUrl)))
          .replaceAll('__SITE_URL__', siteUrl)
      },
    },
    // O preview imita o rewrite da Vercel: rota sem arquivo recebe a casca vazia (app.html), não a página inicial.
    configurePreviewServer(server) {
      const raiz = path.resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use((req, _res, next) => {
        const caminho = decodeURIComponent((req.url ?? '/').split('?')[0])
        if (caminho !== '/' && !path.extname(caminho) && fs.existsSync(path.join(raiz, 'app.html'))) {
          const copia = `${caminho.replace(/\/+$/, '')}/index.html`
          req.url = fs.existsSync(path.join(raiz, copia)) ? copia : '/app.html'
        }
        next()
      })
    },
    generateBundle() {
      if (!siteUrl) return
      const urls = ROTAS_PUBLICAS.map((rota) => `  <url><loc>${siteUrl}${rota.path}</loc></url>`).join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
    },
    // robots.txt vem de public/ (copiado pelo Vite); com VITE_SITE_URL acrescenta a linha Sitemap (URL absoluta).
    closeBundle() {
      const indice = path.join(outDir, 'index.html')
      if (fs.existsSync(indice)) {
        const base = fs.readFileSync(indice, 'utf8')
        const copias: [MetaRota, boolean][] = [
          ...ROTAS_PUBLICAS.filter((m) => m.path !== '/').map((m): [MetaRota, boolean] => [m, true]),
          ...ROTAS_SEM_INDEXAR.map((m): [MetaRota, boolean] => [m, false]),
        ]
        for (const [meta, indexar] of copias) {
          const pasta = path.join(outDir, meta.path)
          fs.mkdirSync(pasta, { recursive: true })
          fs.writeFileSync(path.join(pasta, 'index.html'), paginaDaRota(base, meta, { siteUrl, indexar, dados: indexar ? dadosDaRota(meta.path, siteUrl) : [] }))
        }
      }
      if (!siteUrl) return
      const file = path.join(outDir, 'robots.txt')
      if (!fs.existsSync(file)) return
      const current = fs.readFileSync(file, 'utf8')
      if (/^Sitemap:/im.test(current)) return
      fs.writeFileSync(file, `${current.replace(/\s*$/, '\n')}\nSitemap: ${siteUrl}/sitemap.xml\n`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
  build: {
    // Usado por scripts/prerender.mjs para achar o CSS e os trechos da página inicial (apagado depois).
    manifest: true,
    rollupOptions: {
      output: {
        // Vendors em chunks estáveis (cache entre deploys do app). O recharts e suas dependências ficam num chunk à
        // parte, carregado só pelas páginas com gráfico (todas lazy); o resto cai no chunk de cada rota.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          const pacote = /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?((?:@[^\\/]+[\\/])?[^\\/]+)/.exec(id)?.[1]
          if (!pacote) return undefined
          if (['react', 'react-dom', 'scheduler', 'react-router', 'react-router-dom', '@remix-run/router'].includes(pacote)) {
            return 'vendor-react'
          }
          if (['recharts', 'recharts-scale', 'react-smooth', 'lodash', 'decimal.js-light', 'fast-equals', 'eventemitter3',
            'react-transition-group', 'prop-types', 'react-is', 'victory-vendor', 'tiny-invariant', 'clsx', 'internmap'].includes(pacote)
            || pacote.startsWith('d3-')) {
            return 'vendor-charts'
          }
          if (pacote.startsWith('@tanstack/') || pacote === 'axios') return 'vendor-data'
          if (pacote === 'react-hook-form' || pacote.startsWith('@hookform/') || pacote === 'zod') return 'vendor-forms'
          return undefined
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
} as UserConfig & {
  test: {
    environment: 'happy-dom'
    globals: boolean
    setupFiles: string
  }
})
