/**
 * Sentry no painel logado: só erros e desempenho, sem dado pessoal (sem replay e sem logs). O SDK só é baixado e ligado
 * quando há VITE_SENTRY_DSN e alguém entra numa rota protegida; a landing não faz pedido a terceiros.
 */
type Sdk = typeof import('./sentry-sdk')

/** Rotas públicas: nada delas é enviado, mesmo com o SDK já ligado por uma visita anterior ao painel. */
const ROTAS_PUBLICAS = ['/', '/sobre', '/gestao-de-equipamentos-hospitalares', '/manutencao-preventiva-hospitalar', '/software-de-engenharia-clinica', '/rdc-509', '/privacidade', '/termos', '/login', '/esqueci-senha', '/redefinir-senha']

let sdk: Sdk | null = null
let iniciando = false

const rotaPublica = () => ROTAS_PUBLICAS.includes(window.location.pathname)

/** Tira e-mail, token e a query string de endereços (URL assinada de foto, termo de busca) de um texto. */
export function limparTexto(texto: string): string {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]')
    .replace(/\?[^\s"'#]+/g, '')
}

interface Evento {
  request?: unknown
  user?: unknown
  extra?: unknown
  breadcrumbs?: unknown
  message?: string
  transaction?: string
  exception?: { values?: { value?: string }[] }
  spans?: { description?: string; data?: Record<string, unknown> }[]
}

export function limparEvento<T>(evento: T): T {
  const e = evento as Evento
  delete e.request
  delete e.user
  delete e.extra
  delete e.breadcrumbs
  if (e.message) e.message = limparTexto(e.message)
  if (e.transaction) e.transaction = limparTexto(e.transaction)
  for (const excecao of e.exception?.values ?? []) {
    if (excecao.value) excecao.value = limparTexto(excecao.value)
  }
  for (const span of e.spans ?? []) {
    if (span.description) span.description = limparTexto(span.description)
    delete span.data
  }
  return evento
}

export function startMonitoring(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN
  if (!dsn || iniciando) return
  iniciando = true
  void import('./sentry-sdk').then((Sentry) => {
    Sentry.init({
      dsn,
      environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
      sendDefaultPii: false,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: import.meta.env.DEV ? 1 : 0.1,
      // sem cabeçalhos de rastreamento para a API: o CORS dela não os aceita
      tracePropagationTargets: [],
      beforeBreadcrumb: () => null,
      beforeSend: (evento) => (rotaPublica() ? null : limparEvento(evento)),
      beforeSendTransaction: (evento) => (rotaPublica() ? null : limparEvento(evento)),
    })
    sdk = Sentry
  }).catch(() => { iniciando = false })
}

/** Erros de renderização: o React os entrega aqui, não ao tratador global do navegador. */
export function reportRenderError(erro: unknown): void {
  console.error(erro)
  sdk?.captureException(erro)
}
