import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { contagemExibida, haQuantoTempo, rotaDaNotificacao, useContagemNotificacoes, useMarcarLida, useMarcarTodasLidas, useNotificacoes, type Notificacao } from '../api/notifications'
import { apresentacaoNotificacao } from './notification-presentation'

/** Story 33.2: sininho do topo com as notificações do usuário (contagem a cada minuto e ao voltar o foco). */
export function NotificationsPopover() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const contagem = useContagemNotificacoes()
  const lista = useNotificacoes(open)
  const marcarLida = useMarcarLida()
  const marcarTodas = useMarcarTodasLidas()
  const naoLidas = contagem.data ?? 0

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function abrir(n: Notificacao) {
    if (!n.lidaEm) marcarLida.mutate(n.id)
    const rota = rotaDaNotificacao(n)
    setOpen(false)
    if (rota) navigate(rota)
  }

  const itens = lista.data ?? []
  const algumaNaoLida = naoLidas > 0 || itens.some((n) => !n.lidaEm)

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={naoLidas > 0 ? `Notificações, ${naoLidas} não ${naoLidas === 1 ? 'lida' : 'lidas'}` : 'Notificações'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative grid size-[38px] place-items-center rounded-md border border-border bg-surface text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Bell aria-hidden="true" size={15} />
        {naoLidas > 0 ? <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white">{contagemExibida(naoLidas)}</span> : null}
      </button>

      {open && (
        <section
          role="dialog"
          aria-labelledby="notifications-title"
          className="absolute right-0 top-[calc(100%+10px)] z-40 w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-surface shadow-xl"
        >
          <header className="flex h-12 items-center justify-between gap-3 border-b border-border px-4">
            <h2 id="notifications-title" className="text-sm font-semibold text-text-primary">Notificações</h2>
            {algumaNaoLida ? <button type="button" disabled={marcarTodas.isPending} onClick={() => marcarTodas.mutate()} className="text-xs font-semibold text-primary hover:underline disabled:opacity-50">Marcar todas como lidas</button> : null}
          </header>
          {lista.isLoading ? (
            <div aria-busy="true" aria-label="Carregando notificações" className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-md bg-bg" />)}</div>
          ) : lista.isError ? (
            <p role="alert" className="px-4 py-6 text-center text-xs text-text-secondary">Não foi possível carregar as notificações. <button type="button" onClick={() => void lista.refetch()} className="font-medium text-primary underline">Tentar de novo</button></p>
          ) : itens.length === 0 ? (
            <div className="grid min-h-48 place-items-center px-6 py-8 text-center">
              <div className="flex max-w-xs flex-col items-center">
                <span className="mb-3 grid size-10 place-items-center rounded-full bg-bg text-text-muted">
                  <Bell aria-hidden="true" size={18} />
                </span>
                <p className="text-sm font-medium text-text-primary">Nenhuma notificação</p>
                <p className="mt-1 text-xs leading-5 text-text-secondary">Os avisos que dizem respeito a você aparecem aqui.</p>
              </div>
            </div>
          ) : (
            <ul aria-label="Notificações" className="max-h-[min(28rem,70vh)] divide-y divide-border overflow-y-auto">
              {itens.map((n) => {
                const { Icon: Icone } = apresentacaoNotificacao(n.tipo)
                const lida = Boolean(n.lidaEm)
                return <li key={n.id}>
                  <button type="button" onClick={() => abrir(n)} className={`flex w-full gap-3 px-4 py-3 text-left outline-none hover:bg-bg focus-visible:bg-bg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${lida ? '' : 'bg-primary-soft'}`}>
                    <span aria-hidden="true" className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-bg ${lida ? 'text-text-muted' : 'text-primary'}`}><Icone size={15} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`min-w-0 truncate text-sm ${lida ? 'font-medium text-text-secondary' : 'font-semibold text-text-primary'}`}>{n.titulo}</span>
                        <span className="shrink-0 whitespace-nowrap text-[11px] text-text-muted">{haQuantoTempo(n.criadaEm)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-text-secondary">{n.texto}</span>
                    </span>
                    {!lida ? <span className="sr-only">Não lida</span> : null}
                  </button>
                </li>
              })}
            </ul>
          )}
          <footer className="border-t border-border p-2">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="flex min-h-9 items-center justify-center rounded-md px-3 text-xs font-semibold text-primary outline-none hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-primary"
            >
              Ver todas as notificações
            </Link>
          </footer>
        </section>
      )}
    </div>
  )
}
