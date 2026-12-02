import { Link } from 'react-router-dom'
import { Info } from 'lucide-react'
import type { DashboardSummary, TicketSeverity } from '../types'

const severityLabels: Record<TicketSeverity, string> = {
  critical: 'Crítica',
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
}

const severityColors: Record<TicketSeverity, string> = {
  critical: 'var(--danger)',
  high: 'var(--warning)',
  medium: 'var(--severity-medium)',
  low: 'var(--text-secondary)',
}

const severityOrder: TicketSeverity[] = ['critical', 'high', 'medium', 'low']

export function DashboardAttention({ data }: { data: DashboardSummary }) {
  const severities = severityOrder.map((severity) => ({
    severity,
    count: data.emergenciesBySeverity.find((item) => item.severity === severity)?.count ?? 0,
  }))
  const totalOpen = severities.reduce((sum, item) => sum + item.count, 0)
  const maxCount = Math.max(...severities.map((item) => item.count), 1)

  const alerts = [
    {
      label: 'SLAs vencidos',
      count: data.overdueSla,
      detail: data.overdueSla > 0 ? 'Priorize os chamados fora do prazo' : 'Nenhum chamado com SLA vencido',
      tone: data.overdueSla > 0 ? 'danger' : 'success',
      to: undefined,
    },
    {
      label: 'Preventivas atrasadas',
      count: data.overduePreventiveWorkOrders,
      detail: data.overduePreventiveWorkOrders > 0 ? 'Agende as preventivas pendentes' : 'Preventivas em dia',
      tone: data.overduePreventiveWorkOrders > 0 ? 'warning' : 'success',
      to: undefined,
    },
    {
      label: `Documentos vencendo em ${data.expiringDocumentsWithinDays} dias`,
      count: data.expiringDocuments,
      detail: data.expiringDocuments > 0 ? 'Revise a validade antes do vencimento' : `Nenhum documento vencendo em ${data.expiringDocumentsWithinDays} dias`,
      tone: data.expiringDocuments > 0 ? 'warning' : 'success',
      to: '/assets?documentos=vencendo',
    },
  ]
  const alertTone = { danger: 'badge-danger', warning: 'badge-warning', success: 'badge-success' } as const
  const alertDot = { danger: 'bg-danger', warning: 'bg-warning', success: 'bg-primary' } as const

  return (
    <section aria-label="Chamados por severidade e itens que exigem atenção" className="grid items-stretch gap-3 xl:grid-cols-2">
      <article aria-label="Chamados por severidade" className="rounded-xl border border-border bg-surface p-4 xl:p-5">
        <header className="mb-2 flex items-center justify-between gap-3">
          <h2 id="dashboard-severity-title" className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            Chamados por severidade
            <span className="group relative inline-flex">
              <button
                type="button"
                aria-label="Sobre chamados por severidade"
                aria-describedby="dashboard-severity-hint"
                className="grid size-5 place-items-center rounded-md text-text-muted outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Info aria-hidden="true" className="size-4" />
              </button>
              <span id="dashboard-severity-hint" role="tooltip" className="pointer-events-none absolute right-0 top-7 z-20 w-56 sm:left-0 sm:right-auto rounded-md border border-border bg-surface p-2 text-[11px] font-normal leading-4 text-text-primary opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                Distribuição dos chamados abertos por severidade. As barras comparam cada quantidade com a severidade que tem mais chamados.
              </span>
            </span>
          </h2>
          <span className="shrink-0 text-xs text-text-secondary">{totalOpen.toLocaleString('pt-BR')} em aberto</span>
        </header>
        <ul>
          {severities.map(({ severity, count }, index) => {
            const severityColor = severityColors[severity]
            const percentage = count === 0 ? 0 : (count / maxCount) * 100

            return (
              <li key={severity} className={`${index < severities.length - 1 ? 'border-b border-border' : ''} py-2.5 last:pb-0`}>
                <div className="flex items-center gap-2.5">
                  <span aria-hidden="true" data-testid={`severity-marker-${severity}`} className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: severityColor }} />
                  <span className="min-w-0 flex-1 text-[13px] text-text-secondary">{severityLabels[severity]}</span>
                  <span className="text-sm font-semibold tabular-nums" style={{ color: severityColor }}>{count.toLocaleString('pt-BR')}</span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Chamados ${severityLabels[severity]}`}
                  aria-valuemin={0}
                  aria-valuemax={maxCount}
                  aria-valuenow={count}
                  aria-valuetext={`${count.toLocaleString('pt-BR')} chamados ${severityLabels[severity].toLocaleLowerCase('pt-BR')}`}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg"
                >
                  <div aria-hidden="true" role="presentation" data-testid={`severity-bar-${severity}`} className="h-full rounded-full transition-[width] motion-reduce:transition-none" style={{ width: `${percentage}%`, backgroundColor: severityColor }} />
                </div>
              </li>
            )
          })}
        </ul>
      </article>

      <div role="group" aria-label="Itens que exigem atenção" className="grid gap-3 sm:grid-cols-2 xl:h-full xl:grid-rows-2">
        {alerts.map(({ label, count, detail, tone, to }, index) => {
          const cardClass = `flex min-h-[150px] flex-col items-start rounded-lg border border-border bg-surface p-4 xl:h-full xl:p-5 ${index === 2 ? 'sm:col-span-2' : ''}`
          const content = (
            <>
              <h2 className="text-xs font-medium leading-5 text-text-secondary">{label}</h2>
              <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{count.toLocaleString('pt-BR')}</p>
              <p role="note" aria-label={detail} className={`mt-auto inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ${alertTone[tone]}`}>
                <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${alertDot[tone]}`} />
                <span className="truncate">{detail}</span>
              </p>
            </>
          )
          return to
            ? <Link key={label} to={to} aria-label={label} className={`${cardClass} outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary`}>{content}</Link>
            : <article key={label} aria-label={label} className={cardClass}>{content}</article>
        })}
      </div>
    </section>
  )
}
