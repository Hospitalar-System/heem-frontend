import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv, type Plugin, type UserConfig } from 'vite'

/** Rotas públicas indexáveis (landing e páginas legais). */
const rotasPublicas = ['/', '/sobre', '/privacidade', '/termos']

/**
 * SEO sem renderização no servidor (Story L4): troca __SITE_URL__ no index.html por VITE_SITE_URL (sem barra final;
 * vazio = URLs relativas) e, só quando ela existe, emite sitemap.xml (URLs relativas não são válidas em sitemap).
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
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    generateBundle() {
      if (!siteUrl) return
      const urls = rotasPublicas.map((rota) => `  <url><loc>${siteUrl}${rota}</loc></url>`).join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
    },
    // robots.txt vem de public/ (copiado pelo Vite); com VITE_SITE_URL acrescenta a linha Sitemap (URL absoluta).
    closeBundle() {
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
