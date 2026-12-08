import { pauseReasonLabel } from '@/features/maintenance/utils/pausa'
import type { ReportIndicators } from '../api/reports'
import { formatCount, reportGlossary, formatHours, formatPercent } from './report-format'

function MetricCard({ label, hint, value }: { label: string; hint: string; value: string }) {
  return <article aria-label={label} title={hint} className="min-h-[110px] rounded-lg border border-border bg-surface p-5"><h2 className="text-xs font-medium text-text-secondary">{label}</h2><p className="mt-4 text-3xl font-semibold text-text-primary">{value}</p></article>
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div role="group" aria-label={label}><p className="text-xs text-text-secondary">{label}</p><p className="mt-1 text-2xl font-semibold text-text-primary">{value}</p></div>
}

type CartaoDeTempo = 'mtta' | 'mttr' | 'mtbf' | 'disponibilidade' | 'triagem' | 'espera' | 'slaAtendimento' | 'slaResolucao'

const TODOS_OS_CARTOES: CartaoDeTempo[] = ['mtta', 'mttr', 'mtbf', 'disponibilidade', 'triagem', 'espera', 'slaAtendimento', 'slaResolucao']

/** Story 39.3: cada aba mostra só os cartões do seu tema. */
export function CartoesDeTempo({ metrics, cartoes = TODOS_OS_CARTOES }: { metrics: ReportIndicators; cartoes?: CartaoDeTempo[] }) {
  const dados: Record<CartaoDeTempo, { label: string; hint: string; value: string }> = {
    mtta: { label: 'MTTA — tempo médio de atendimento', hint: reportGlossary[0].text, value: formatHours(metrics.mttaHoras) },
    mttr: { label: 'MTTR — tempo médio de resolução', hint: reportGlossary[1].text, value: formatHours(metrics.mttrHoras) },
    mtbf: { label: 'MTBF médio', hint: reportGlossary[2].text, value: formatHours(metrics.mtbfHoras) },
    disponibilidade: { label: 'Disponibilidade média', hint: 'Disponibilidade dos equipamentos no período, considerando as severidades indicadas na legenda.', value: formatPercent(metrics.disponibilidadePercentual) },
    triagem: { label: 'Tempo de triagem', hint: reportGlossary[3].text, value: formatHours(metrics.triagemHoras) },
    espera: { label: 'Espera de peça', hint: reportGlossary[4].text, value: formatHours(metrics.esperaPecaHoras) },
    slaAtendimento: { label: 'SLA de atendimento cumprido', hint: 'Percentual de chamados com o prazo de atendimento cumprido, entre os já decididos.', value: formatPercent(metrics.slaAtendimentoPct) },
    slaResolucao: { label: 'SLA de resolução cumprido', hint: 'Percentual de chamados com o prazo de resolução cumprido, entre os já decididos.', value: formatPercent(metrics.slaResolucaoPct) },
  }
  const colunas = cartoes.length === 2 ? '' : cartoes.length % 3 === 0 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'
  return <section aria-label="Indicadores do período" className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:gap-4 ${colunas}`}>
    {cartoes.map((id) => <MetricCard key={id} {...dados[id]} />)}
  </section>
}

const severidadeLabels: Record<string, string> = { BAIXA: 'Baixa', MEDIA: 'Média', ALTA: 'Alta', CRITICA: 'Crítica' }
const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** Cada aba explica só os termos que mostra; as severidades acompanham a disponibilidade. */
export function LegendaDosIndicadores({ metrics, termos, comSeveridades = true }: { metrics: ReportIndicators; termos?: string[]; comSeveridades?: boolean }) {
  const glossario = termos ? reportGlossary.filter(({ term }) => termos.includes(term)) : reportGlossary
  return <section aria-label="Legenda dos indicadores" className="rounded-lg border border-border bg-surface px-5 py-4">
        <h2 className="text-sm font-semibold text-text-primary">Como ler os indicadores</h2>
        <dl className="mt-2 grid gap-x-8 gap-y-1 text-xs text-text-secondary md:grid-cols-2">
          {glossario.map(({ term, text }) => <div key={term}><dt className="inline font-semibold text-text-primary">{term}: </dt><dd className="inline">{text}</dd></div>)}
        </dl>
        {comSeveridades && metrics.severidadesConsideradas?.length > 0 && <p className="mt-2 text-[11px] text-text-muted">Severidades consideradas na disponibilidade: {lista.format(metrics.severidadesConsideradas.map((severidade) => severidadeLabels[severidade] ?? severidade))}.</p>}
      </section>
}

export function OrdensNoPeriodo({ metrics }: { metrics: ReportIndicators }) {
  const preventive = metrics.preventiva
  return <section aria-label="Ordens de trabalho no período" className="flex flex-wrap items-center gap-6 rounded-lg border border-border bg-surface px-5 py-4">
        <Stat label="OT preventivas" value={formatCount(metrics.qtdOtsPreventivas)} />
        <Stat label="OT corretivas" value={formatCount(metrics.qtdOtsCorretivas)} />
        {preventive && <>
          <Stat label="Preventivas atrasadas" value={formatCount(preventive.atrasadas)} />
          <Stat label="Concluídas no prazo" value={formatCount(preventive.concluidasNoPrazo)} />
          <Stat label="Concluídas fora do prazo" value={formatCount(preventive.concluidasForaDoPrazo)} />
          <Stat label="Preventivas no prazo" value={formatPercent(preventive.percentualNoPrazo)} />
          <Stat label="Preventivas canceladas" value={formatCount(preventive.canceladas)} />
        </>}
      </section>
}

export function ResolucaoEAssinaturas({ metrics }: { metrics: ReportIndicators }) {
  if (!(typeof metrics.chamadosResolvidosComOt === 'number' || metrics.assinaturasPendentes || metrics.chamadosDePreventiva)) return null
  return <section aria-label="Resolução, assinaturas e chamados da preventiva" className="grid gap-x-10 gap-y-5 rounded-lg border border-border bg-surface px-5 py-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {(typeof metrics.chamadosResolvidosComOt === 'number' || metrics.assinaturasPendentes) && <div role="group" aria-labelledby="resolucao-title">
          <h2 id="resolucao-title" className="text-sm font-semibold text-text-primary">Resolução e assinaturas</h2>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
            {typeof metrics.chamadosResolvidosComOt === 'number' && <>
              <Stat label="Com OT" value={formatCount(metrics.chamadosResolvidosComOt)} />
              <Stat label="Sem OT" value={formatCount(metrics.chamadosResolvidosSemOt ?? 0)} />
              <Stat label="Sem OT (%)" value={formatPercent(metrics.resolvidosSemOtPct)} />
            </>}
          </div>
          {metrics.assinaturasPendentes && <div role="group" aria-label="Assinaturas pendentes" className="mt-4">
            <p className="text-xs font-medium text-text-secondary">Assinaturas pendentes</p>
            <div className="mt-2 flex flex-wrap gap-x-8 gap-y-4">
              <Stat label="OTs" value={formatCount(metrics.assinaturasPendentes.ots)} />
              <Stat label="Chamados" value={formatCount(metrics.assinaturasPendentes.chamados)} />
              <Stat label="Campanhas" value={formatCount(metrics.assinaturasPendentes.campanhas)} />
            </div>
          </div>}
        </div>}
        {metrics.chamadosDePreventiva && <div role="group" aria-labelledby="preventiva-chamados-title">
          <h2 id="preventiva-chamados-title" className="text-sm font-semibold text-text-primary">Chamados da preventiva Não apto</h2>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
            <Stat label="Abertos à mão" value={formatCount(metrics.chamadosDePreventiva.manuais)} />
            <Stat label="Automáticos" value={formatCount(metrics.chamadosDePreventiva.automaticos)} />
          </div>
        </div>}
      </section>
}

export function EsperaPorMotivo({ metrics }: { metrics: ReportIndicators }) {
  if (!Array.isArray(metrics.esperaPorMotivo)) return null
  return <section aria-labelledby="pause-wait-title" className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="border-b border-border px-5 py-4"><h2 id="pause-wait-title" className="text-sm font-semibold text-text-primary">Espera por motivo de pausa</h2><p className="mt-1 text-xs text-text-muted">Chamados pausados no período e o tempo parado por motivo. Aguardando orçamento e fornecedor externo não contam no prazo de resolução.</p></div>
        {metrics.esperaPorMotivo.length === 0 ? <p className="px-5 py-4 text-xs text-text-muted">Nenhum chamado pausado no período.</p> : <>
          <div className="hidden overflow-x-auto sm:block"><table className="w-full text-xs tabular-nums">
          <caption className="sr-only">Espera por motivo de pausa</caption>
          <thead className="text-text-secondary"><tr className="table-head">{['Motivo', 'Chamados', 'Média', 'Total'].map((label, index) => <th key={label} scope="col" className={`whitespace-nowrap px-4 py-2 font-medium ${index ? 'text-right' : 'text-left'}`}>{label}</th>)}</tr></thead>
          <tbody>{metrics.esperaPorMotivo.map((row) => <tr key={row.motivo} className="row-divider"><th scope="row" className="px-4 py-2 text-left font-medium text-text-primary">{pauseReasonLabel(row.motivo)}</th><td className="px-4 py-2 text-right text-text-secondary">{formatCount(row.chamados)}</td><td className="px-4 py-2 text-right text-text-secondary">{formatHours(row.horasMedias)}</td><td className="px-4 py-2 text-right text-text-secondary">{formatHours(row.horasTotais)}</td></tr>)}</tbody>
          </table></div>
          <ul aria-label="Espera por motivo de pausa" className="grid gap-2 p-3 sm:hidden">{metrics.esperaPorMotivo.map((row) => <li key={row.motivo} className="rounded-lg border border-border bg-bg px-3 py-2.5 text-xs tabular-nums">
            <p className="font-semibold text-text-primary">{pauseReasonLabel(row.motivo)}</p>
            <p className="mt-1 text-text-secondary">{formatCount(row.chamados)} {row.chamados === 1 ? 'chamado' : 'chamados'} · média {formatHours(row.horasMedias)} · total {formatHours(row.horasTotais)}</p>
          </li>)}</ul>
        </>}
      </section>
}

export function ReportIndicatorCards({ metrics }: { metrics: ReportIndicators }) {
  return (
    <>
      <CartoesDeTempo metrics={metrics} />
      <LegendaDosIndicadores metrics={metrics} />
      <OrdensNoPeriodo metrics={metrics} />
      <ResolucaoEAssinaturas metrics={metrics} />
      <EsperaPorMotivo metrics={metrics} />
    </>
  )
}
