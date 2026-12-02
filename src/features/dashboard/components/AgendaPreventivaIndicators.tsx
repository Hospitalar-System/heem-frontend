import { plural } from '@/lib/plural'
/** Story 27.1 (aditivo em /relatorios/indicadores): aderência e carga por semana da agenda das preventivas. */
export interface IndicadoresAgendaPreventiva {
  concluidas: number
  feitasNaDataPrevista: number
  percentualNaDataPrevista?: number | null
  cargaPorSemana: { inicio: string; agendadas: number; previstas: number }[]
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const dataCurta = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/')

/**
 * Story 27.1: aderência (preventivas concluídas no próprio dia previsto) e carga prevista por semana (OTs agendadas e
 * previsões dos planos). Componente isolado, fora do painel do Epic 31: pronto para o Leo plugar no dashboard.
 */
export function AgendaPreventivaIndicators({ data }: { data: IndicadoresAgendaPreventiva }) {
  const semanas = data.cargaPorSemana ?? []
  const maximo = Math.max(1, ...semanas.map((s) => s.agendadas + s.previstas))
  return <section aria-labelledby="agenda-indicators-title" className="rounded-lg border border-border bg-surface px-5 py-4">
    <h2 id="agenda-indicators-title" className="text-sm font-semibold text-text-primary">Agenda das preventivas</h2>
    <div className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
      <div role="group" aria-label="Aderência à data prevista"><p className="text-xs text-text-secondary">Aderência à data prevista</p><p className="mt-1 text-2xl font-semibold text-text-primary">{data.percentualNaDataPrevista === null || data.percentualNaDataPrevista === undefined ? '—' : `${numero.format(data.percentualNaDataPrevista)}%`}</p><p className="mt-0.5 text-[11px] text-text-muted">{data.feitasNaDataPrevista} de {data.concluidas} concluídas no dia previsto</p></div>
    </div>
    <div className="mt-4 border-t border-border pt-4">
      <h3 className="text-xs font-medium text-text-secondary">Carga por semana</h3>
      {semanas.length === 0 ? <p className="mt-2 text-xs text-text-muted">Sem preventivas nas próximas semanas.</p>
        : <ol aria-label="Carga por semana" className="mt-2 space-y-1.5">{semanas.map((s) => <li key={s.inicio} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-2 text-xs">
          <span className="text-text-secondary">Sem. {dataCurta(s.inicio)}</span>
          <span aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-bg"><span className="bg-primary" style={{ width: `${(s.agendadas / maximo) * 100}%` }} /><span className="bg-primary-soft" style={{ width: `${(s.previstas / maximo) * 100}%` }} /></span>
          <span className="tabular-nums text-text-primary">{plural(s.agendadas, 'agendada', 'agendadas')}{s.previstas ? ` + ${plural(s.previstas, 'prevista', 'previstas')}` : ''}</span>
        </li>)}</ol>}
    </div>
  </section>
}
