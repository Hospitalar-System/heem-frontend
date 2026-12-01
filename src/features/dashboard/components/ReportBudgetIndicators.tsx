import { formatBRL } from '@/lib/money'

/** Story 28.3 (aditivo em /relatorios/indicadores): orçamentos no período. */
export interface IndicadoresOrcamentos {
  aguardandoAprovacao: number
  decididosNoPeriodo: number
  horasMediaAteDecisao?: number | null
  taxaAprovacaoPercentual?: number | null
  valorAprovadoNoPeriodo: number
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div role="group" aria-label={label}><p className="text-xs text-text-secondary">{label}</p><p className="mt-1 text-2xl font-semibold text-text-primary">{value}</p>{hint ? <p className="mt-0.5 text-[11px] text-text-muted">{hint}</p> : null}</div>
}

/**
 * Story 28.3: indicadores de orçamentos. Componente isolado (fora do painel do Epic 31), pronto para o Leo plugar no
 * dashboard se quiser.
 */
export function ReportBudgetIndicators({ data }: { data: IndicadoresOrcamentos }) {
  return <section aria-labelledby="budget-indicators-title" className="rounded-lg border border-border bg-surface px-5 py-4">
    <h2 id="budget-indicators-title" className="text-sm font-semibold text-text-primary">Orçamentos</h2>
    <div className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
      <Stat label="Aguardando aprovação" value={numero.format(data.aguardandoAprovacao)} hint="agora" />
      <Stat label="Decididos no período" value={numero.format(data.decididosNoPeriodo)} />
      <Stat label="Taxa de aprovação" value={data.taxaAprovacaoPercentual === null || data.taxaAprovacaoPercentual === undefined ? '—' : `${numero.format(data.taxaAprovacaoPercentual)}%`} />
      <Stat label="Tempo médio até a decisão" value={data.horasMediaAteDecisao === null || data.horasMediaAteDecisao === undefined ? '—' : `${numero.format(data.horasMediaAteDecisao)} h`} />
      <Stat label="Valor aprovado no período" value={formatBRL(data.valorAprovadoNoPeriodo)} />
    </div>
  </section>
}
