import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { formatMoney, formatQtd } from '@/features/estoque/api/estoque'
import type { IndicadoresEstoque } from '@/features/estoque/types'

function Stat({ label, value, to }: { label: string; value: string; to?: string }) {
  const corpo = <><p className="text-xs text-text-secondary">{label}</p><p className="mt-1 text-2xl font-semibold text-text-primary">{value}</p></>
  if (!to) return <div role="group" aria-label={label}>{corpo}</div>
  return <div role="group" aria-label={label}>
    <Link to={to} aria-label={`${label}: ${value}. Ver`} className="group relative -m-2 block rounded-md p-2 pr-7 outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary">
      {corpo}<ChevronRight aria-hidden="true" size={16} className="absolute right-1.5 top-2 text-text-muted group-hover:text-text-primary" />
    </Link>
  </div>
}

const dataCurta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

/** Story 30.8: indicadores do estoque no escopo do hospital (o valor parado é saldo vezes o custo médio das entradas). */
export function ReportStockIndicators({ data }: { data: IndicadoresEstoque }) {
  const ultima = data.ultimaContagem
  const maisUsados = Array.isArray(data.maisUsados) ? data.maisUsados : []
  return <section aria-labelledby="stock-indicators-title" className="rounded-lg border border-border bg-surface px-5 py-4">
    <h2 id="stock-indicators-title" className="text-sm font-semibold text-text-primary">Estoque</h2>
    <div className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
      <Stat label="Abaixo do mínimo" value={formatQtd(data.itensAbaixoDoMinimo)} to="/estoque/alertas" />
      <Stat label="Lotes vencendo" value={formatQtd(data.lotesVencendo)} to="/estoque/alertas" />
      <Stat label="Pendentes de devolução" value={formatQtd(data.retiradasPendentes)} to="/estoque/retiradas" />
      <Stat label="Valor parado" value={formatMoney(data.valorParado)} />
    </div>
    <div className="mt-4 grid gap-x-10 gap-y-4 border-t border-border pt-4 lg:grid-cols-2">
      <div>
        <h3 className="text-xs font-medium text-text-secondary">Mais usados no período</h3>
        {maisUsados.length === 0 ? <p className="mt-2 text-xs text-text-muted">Nenhuma retirada ou baixa no período.</p>
          : <ol aria-label="Itens mais usados no período" className="mt-2 space-y-1 text-xs">{maisUsados.slice(0, 5).map((i, index) => <li key={i.itemId} className="flex justify-between gap-3"><span className="min-w-0 truncate text-text-primary">{index + 1}. {i.nome}</span><span className="whitespace-nowrap tabular-nums text-text-secondary">{formatQtd(i.quantidade)} {i.unidade}</span></li>)}</ol>}
      </div>
      <div>
        <h3 className="text-xs font-medium text-text-secondary">Última contagem aprovada</h3>
        {ultima ? <p className="mt-2 text-xs leading-5 text-text-primary"><Link to={`/estoque/contagens/${ultima.contagemId}`} className="font-medium underline decoration-dotted underline-offset-4">{ultima.localNome}</Link>, em {dataCurta.format(new Date(ultima.aprovadaEm))}: {ultima.itensContados} {ultima.itensContados === 1 ? 'item contado' : 'itens contados'}, {ultima.itensComDiferenca} com diferença, {ultima.ajustes} {ultima.ajustes === 1 ? 'ajuste' : 'ajustes'}.</p>
          : <p className="mt-2 text-xs text-text-muted">Nenhuma contagem aprovada ainda.</p>}
      </div>
    </div>
  </section>
}
