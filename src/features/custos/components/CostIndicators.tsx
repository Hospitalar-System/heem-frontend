import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatBRL } from '@/lib/money'
import type { CustoPorEquipamento, IndicadoresCustos } from '../api/custos'

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

function Stat({ label, value }: { label: string; value: string }) {
  return <div role="group" aria-label={label}><p className="text-xs text-text-secondary">{label}</p><p className="mt-1 text-2xl font-semibold text-text-primary">{value}</p></div>
}

function EquipmentList({ titulo, itens, vazio, comRazao }: { titulo: string; itens: CustoPorEquipamento[]; vazio: string; comRazao?: boolean }) {
  return <div>
    <h3 className="text-xs font-medium text-text-secondary">{titulo}</h3>
    {itens.length === 0 ? <p className="mt-2 text-xs text-text-muted">{vazio}</p>
      : <ol aria-label={titulo} className="mt-2 divide-y divide-border">{itens.map((item, index) => <li key={item.equipamentoId}>
        <Link to={`/assets/${item.equipamentoId}?aba=custos`} className="group flex items-center justify-between gap-3 rounded-md px-1 py-2 text-xs outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary">
          <span className="min-w-0"><span className="block truncate font-medium text-text-primary">{index + 1}. {item.codigo} · {item.nome}</span>{item.setorNome ? <span className="block truncate text-[11px] text-text-muted">{item.setorNome}</span> : null}</span>
          <span className="flex shrink-0 items-center gap-2 text-right"><span><span className="block font-semibold tabular-nums text-text-primary">{formatBRL(item.valor)}</span>{comRazao && item.razao !== null && item.razao !== undefined ? <span className="block text-[11px] text-text-muted">{numero.format(item.razao * 100)}% da aquisição</span> : item.valorAquisicao ? <span className="block text-[11px] text-text-muted">aquisição {formatBRL(item.valorAquisicao)}</span> : null}</span><ChevronRight aria-hidden="true" size={14} className="text-text-muted group-hover:text-text-primary" /></span>
        </Link>
      </li>)}</ol>}
  </div>
}

/** Story 32.6: indicadores de custo do período. Isolado, pronto para ser plugado no dashboard (Epic 31) se quiserem. */
export function CostIndicators({ data }: { data: IndicadoresCustos }) {
  return <section aria-labelledby="cost-indicators-title" className="rounded-lg border border-border bg-surface px-5 py-4">
    <h2 id="cost-indicators-title" className="text-sm font-semibold text-text-primary">Custos de manutenção no período</h2>
    <div className="mt-3 flex flex-wrap gap-x-8 gap-y-4">
      <Stat label="Custo no período" value={formatBRL(data.custoPeriodo)} />
      <Stat label="Equipamentos com custo" value={numero.format(data.equipamentosComCusto)} />
      <Stat label="Custo médio por equipamento" value={formatBRL(data.custoMedioPorEquipamento)} />
      <Stat label="Acima do limite" value={numero.format(data.acimaDoLimite)} />
    </div>
    <div className="mt-4 grid gap-x-10 gap-y-4 border-t border-border pt-4 lg:grid-cols-2">
      <EquipmentList titulo="Mais caros no período" itens={(data.maisCaros ?? []).slice(0, 10)} vazio="Nenhum custo lançado no período." />
      <EquipmentList titulo={`Acima do limite (custo maior que ${numero.format(data.razaoLimite * 100)}% da aquisição)`} itens={data.acimaDoLimiteLista ?? []} vazio="Nenhum equipamento acima do limite." comRazao />
    </div>
  </section>
}
