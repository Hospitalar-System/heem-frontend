import { Gauge } from 'lucide-react'
import { formatCount, formatHours, formatPercent } from '@/features/dashboard/components/report-format'
import { useEquipmentIndicators } from '../api/assets'

function Indicator({ label, value, hint, wide = false }: { label: string; value: string; hint?: string; wide?: boolean }) {
  return <div className={`rounded-md border border-border bg-bg p-3 ${wide ? 'col-span-2' : ''}`}>
    <dt className="text-[11px] text-text-muted">{label}</dt>
    <dd className="mt-1">
      <span className="block text-lg font-semibold tabular-nums text-text-primary">{value}</span>
      {hint && <span className="block text-[11px] leading-4 text-text-muted">{hint}</span>}
    </dd>
  </div>
}

/** Story F3.4: MTBF, disponibilidade e OTs do equipamento nos últimos 12 meses (padrão do backend). */
export function EquipmentIndicatorsCard({ equipmentId, enabled }: { equipmentId: string; enabled: boolean }) {
  const indicators = useEquipmentIndicators(equipmentId, enabled)
  const data = indicators.data

  return <section aria-label="Indicadores" className="rounded-lg border border-border bg-surface p-5">
    <div className="flex items-center gap-2">
      <span className="grid size-8 place-items-center rounded-md bg-bg text-text-secondary"><Gauge aria-hidden="true" size={16} /></span>
      <h3 className="text-sm font-semibold">Indicadores</h3>
      {data && <span className="ml-auto text-[11px] text-text-muted">Últimos 12 meses</span>}
    </div>
    {!enabled
      ? <p className="mt-4 text-[11px] text-text-muted">Os indicadores não estão disponíveis para o seu perfil.</p>
      : indicators.isPending
        ? <div role="status" aria-label="Carregando indicadores" className="mt-4 h-28 animate-pulse rounded-md bg-bg" />
        : !data
          ? <div role="alert" className="mt-4 text-xs text-text-secondary">
              Não foi possível carregar os indicadores.{' '}
              <button type="button" onClick={() => void indicators.refetch()} className="rounded font-medium text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Tentar novamente</button>
            </div>
          : <dl className="mt-4 grid grid-cols-2 gap-2">
              <Indicator wide label="Disponibilidade" value={formatPercent(data.disponibilidadePercentual)} />
              <Indicator label="MTBF (tempo entre falhas)" value={formatHours(data.mtbfHoras)} hint={data.mtbfHoras == null ? 'Precisa de pelo menos 2 chamados.' : undefined} />
              <Indicator label="MTTR (tempo de resolução)" value={formatHours(data.mttrHoras)} hint={data.mttrHoras == null ? 'Nenhum chamado resolvido no período.' : undefined} />
              <Indicator label="OTs concluídas" value={formatCount(data.otsConcluidas)} />
              <Indicator label="Chamados" value={formatCount(data.chamados)} />
            </dl>}
  </section>
}
