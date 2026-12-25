import '@/lib/zod-config' // primeiro: precisa rodar antes de qualquer schema ser criado
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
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

createRoot(document.getElementById('root')!, {
  onCaughtError: reportRenderError,
  onUncaughtError: reportRenderError,
}).render(
  <StrictMode>
    <AppProviders>
      <AppRouter />
    </AppProviders>
  </StrictMode>,
)
