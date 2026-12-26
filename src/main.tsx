import '@/lib/zod-config' // primeiro: precisa rodar antes de qualquer schema ser criado
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import { AppProviders } from '@/app/providers'
import { AppRouter } from '@/app/router'
import { startRefreshScheduler } from '@/features/auth/api/refresh-scheduler'
import { restoreSession } from '@/features/auth/api/restore-session'
import { reloadOnceOnPreloadError } from '@/lib/preload-recovery'
import { reportRenderError } from '@/lib/monitoring'
import { readStoredRefreshToken } from '@/features/auth/session'

// Chunk antigo depois de redeploy: recarrega uma única vez (guarda em sessionStorage).
window.addEventListener('vite:preloadError', (event) => { reloadOnceOnPreloadError(event) })

// Inicia a restauração antes do primeiro render: rotas protegidas aguardam em vez de ir ao login.
void restoreSession()
// Sessão guardada = o painel é o destino provável: baixa a moldura dele em paralelo, sem esperar o roteador.
if (readStoredRefreshToken()) void import('@/components/layout/RouteContentFallback')
startRefreshScheduler()

const raiz = document.getElementById('root')!
const opcoes = { onCaughtError: reportRenderError, onUncaughtError: reportRenderError }
const app = (
  <StrictMode>
    <AppProviders>
      <AppRouter />
    </AppProviders>
  </StrictMode>
)

// A página inicial e as de assunto vêm prontas no HTML (scripts/prerender.mjs): o React assume os elementos que já
// estão na tela, depois de ter o código da página em mãos. Nas demais rotas (e no servidor de desenvolvimento) a raiz
// começa vazia.
const caminho = window.location.pathname.replace(/(.)\/+$/, '$1')
if (raiz.dataset.prerender === caminho) {
  // Cada import() numa instrução própria: num ternário o Vite junta os dois preloads e a home baixa as duas páginas.
  let pagina: Promise<unknown>
  if (caminho === '/') pagina = import('@/features/landing/pages/LandingPage')
  else pagina = import('@/features/landing/pages/AssuntoPage')
  void pagina.then(() => hydrateRoot(raiz, app, opcoes))
} else {
  raiz.textContent = ''
  document.documentElement.removeAttribute('data-pre')
  createRoot(raiz, opcoes).render(app)
}
