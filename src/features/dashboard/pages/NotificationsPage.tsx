import { CheckCheck, ChevronDown, Inbox, LoaderCircle } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { contagemExibida, haQuantoTempo, rotaDaNotificacao, useCentralNotificacoes, useContagemNotificacoes, useMarcarLida, useMarcarTodasLidas, type Notificacao } from '../api/notifications'
import { apresentacaoNotificacao } from '../components/notification-presentation'

type FiltroLeitura = 'all' | 'unread' | 'read'

const filtrosLeitura: Array<{ value: FiltroLeitura; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'unread', label: 'Não lidas' },
  { value: 'read', label: 'Lidas' },
]

function dataCompleta(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Data indisponível' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

export function NotificationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = useCentralNotificacoes()
  const countQuery = useContagemNotificacoes()
  const markRead = useMarcarLida()
  const markAllRead = useMarcarTodasLidas()
  const filterParam = searchParams.get('filter')
  const filter: FiltroLeitura = filterParam === 'unread' || filterParam === 'read' ? filterParam : 'all'
  const typeFilter = searchParams.get('type')
  const notifications = useMemo(() => query.data?.pages.flatMap((page) => page) ?? [], [query.data])
  const visibleNotifications = notifications.filter((item) => {
    const matchesRead = filter === 'all' || (filter === 'unread' ? !item.lidaEm : Boolean(item.lidaEm))
    return matchesRead && (!typeFilter || item.tipo === typeFilter)
  })
  const types = [...new Set(notifications.map(({ tipo }) => tipo))].sort((a, b) => apresentacaoNotificacao(a).label.localeCompare(apresentacaoNotificacao(b).label, 'pt-BR'))
  const unreadCount = countQuery.data

  function setFilter(next: FiltroLeitura) {
    const params = new URLSearchParams(searchParams)
    if (next === 'all') params.delete('filter')
    else params.set('filter', next)
    setSearchParams(params)
  }

  function setType(next: string | null) {
    const params = new URLSearchParams(searchParams)
    if (next === null || next === typeFilter) params.delete('type')
    else params.set('type', next)
    setSearchParams(params)
  }

  return (
    <AdminPageShell
      title="Notificações"
      subtitle={countQuery.isError ? 'Contagem de não lidas indisponível' : countQuery.isPending ? 'Carregando notificações…' : unreadCount === 0 ? 'Tudo lido por aqui.' : `${contagemExibida(unreadCount ?? 0)} ${unreadCount === 1 ? 'não lida' : 'não lidas'}.`}
    >
      <div className="space-y-5">
        <section aria-label="Filtros de notificações" className="flex flex-wrap items-center gap-2">
          {filtrosLeitura.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`inline-flex h-8 items-center rounded-full border px-3 text-xs transition-colors ${filter === value ? 'border-primary bg-primary/10 font-semibold text-primary' : 'border-border bg-surface text-text-secondary hover:bg-surface-hi hover:text-text-primary'}`}
            >
              {label}{value === 'unread' && unreadCount !== undefined ? ` (${contagemExibida(unreadCount)})` : ''}
            </button>
          ))}

          {types.length > 0 && <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-border sm:block" />}
          {types.map((type) => {
            const { label } = apresentacaoNotificacao(type)
            return (
              <button
                key={type}
                type="button"
                aria-pressed={typeFilter === type}
                onClick={() => setType(type)}
                className={`inline-flex h-8 items-center rounded-full border px-3 text-xs transition-colors ${typeFilter === type ? 'border-primary bg-primary/10 font-semibold text-primary' : 'border-border bg-surface text-text-secondary hover:bg-surface-hi hover:text-text-primary'}`}
              >
                {label}
              </button>
            )
          })}

          {unreadCount !== undefined && unreadCount > 0 && (
            <button
              type="button"
              disabled={markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
              className="ml-auto inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-semibold text-text-secondary outline-none hover:bg-surface hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-wait disabled:opacity-60"
            >
              {markAllRead.isPending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <CheckCheck aria-hidden="true" className="size-4" />}
              Marcar todas como lidas
            </button>
          )}
        </section>

        {query.isPending ? (
          <div aria-label="Carregando notificações" aria-busy="true" className="space-y-2 rounded-lg border border-border bg-surface p-4">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-[76px] animate-pulse rounded-md bg-bg" />)}
          </div>
        ) : query.isError ? (
          <section role="alert" className="rounded-lg border border-border bg-surface p-6 text-center text-sm text-text-secondary">
            <p>Não foi possível carregar as notificações.</p>
            <button type="button" onClick={() => void query.refetch()} className="mt-3 font-semibold text-primary underline">Tentar novamente</button>
          </section>
        ) : notifications.length === 0 ? (
          <section className="grid min-h-64 place-items-center rounded-lg border border-dashed border-border bg-surface p-8 text-center">
            <div className="flex max-w-sm flex-col items-center">
              <span className="mb-3 grid size-11 place-items-center rounded-full bg-bg text-text-muted"><Inbox aria-hidden="true" size={19} /></span>
              <h2 className="text-sm font-semibold text-text-primary">Nenhuma notificação</h2>
              <p className="mt-1 text-xs leading-5 text-text-secondary">Os avisos relacionados à sua conta aparecerão aqui.</p>
            </div>
          </section>
        ) : visibleNotifications.length === 0 ? (
          <section className="rounded-lg border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
            Nenhuma notificação encontrada com estes filtros.
          </section>
        ) : (
          <ul aria-label="Lista de notificações" className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
            {visibleNotifications.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} pending={markRead.isPending} onMarkRead={(id) => markRead.mutate(id)} />
            ))}
          </ul>
        )}

        {query.hasNextPage && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-4 text-xs font-medium text-text-secondary outline-none hover:bg-surface-hi hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-wait disabled:opacity-60"
            >
              {query.isFetchingNextPage ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <ChevronDown aria-hidden="true" className="size-4" />}
              Carregar notificações anteriores
            </button>
          </div>
        )}
      </div>
    </AdminPageShell>
  )
}

function NotificationRow({ notification, pending, onMarkRead }: { notification: Notificacao; pending: boolean; onMarkRead: (id: string) => void }) {
  const isUnread = !notification.lidaEm
  const { Icon, label } = apresentacaoNotificacao(notification.tipo)
  const destination = rotaDaNotificacao(notification)
  const absoluteDate = dataCompleta(notification.criadaEm)
  const details = (
    <>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className={`min-w-0 flex-1 truncate text-sm ${isUnread ? 'font-semibold text-text-primary' : 'font-medium text-text-secondary'}`}>{notification.titulo}</span>
        <span className="shrink-0 rounded-full bg-bg px-2 py-0.5 text-[10px] font-medium text-text-muted">{label}</span>
        <time dateTime={notification.criadaEm} title={absoluteDate} className="shrink-0 text-[11px] text-text-muted">{haQuantoTempo(notification.criadaEm)}</time>
      </span>
      {notification.texto && <span className="mt-1 block text-xs leading-5 text-text-secondary">{notification.texto}</span>}
    </>
  )

  return (
    <li>
      <div className={`group flex items-start gap-3 px-4 py-4 transition-colors hover:bg-bg ${isUnread ? 'bg-primary-soft' : ''}`}>
        {isUnread ? (
          <button type="button" disabled={pending} aria-label="Marcar como lida" title="Não lida · marcar como lida" onClick={() => onMarkRead(notification.id)} className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50" />
        ) : (
          <span role="img" aria-label="Lida" className="mt-1.5 size-2.5 shrink-0 rounded-full border border-border" />
        )}
        <span aria-hidden="true" className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-bg ${isUnread ? 'text-primary' : 'text-text-muted'}`}><Icon size={15} /></span>
        {destination ? (
          <Link to={destination} onClick={() => { if (isUnread) onMarkRead(notification.id) }} className="min-w-0 flex-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary">{details}</Link>
        ) : (
          <div className="min-w-0 flex-1">{details}</div>
        )}
      </div>
    </li>
  )
}
