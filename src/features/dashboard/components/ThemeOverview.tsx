import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { formatBRL } from '@/lib/money'
import { useQualityAnalysis, useReportBacklog } from '../api/reports'
import type { ReportFilters, ReportIndicators } from '../api/reports'
import { ExtraCard, ExtraRow } from '../panel/ExtraCard'
import { formatCount, formatHours, formatPercent } from './report-format'
import { ROTA_INDICADORES } from './reports-routes'
import { rotaDoTema, TEMAS, type TemaId } from './reports-themes'

const numero = (value: number | null | undefined) => (value == null ? '—' : formatCount(value))
const dinheiro = (value: number | null | undefined) => (value == null ? '—' : formatBRL(value))

/** Story 39.3: os principais números de cada tema, com o atalho para a aba. */
export function ThemeOverview({ metrics, filters }: { metrics: ReportIndicators; filters: ReportFilters }) {
  const backlog = useReportBacklog({ ...(filters.hospitalId ? { hospitalId: filters.hospitalId } : {}), ...(filters.setorId ? { setorId: filters.setorId } : {}) })
  const quality = useQualityAnalysis(filters)
  const otsDosTecnicos = metrics.produtividadeTecnicos?.reduce((soma, tecnico) => soma + tecnico.otsConcluidas, 0)

  return <div className="grid items-stretch gap-3 md:grid-cols-2 xl:grid-cols-3 xl:gap-4">
    <Resumo tema="chamados">
      <ExtraRow label="Chamados em aberto" value={numero(backlog.data?.total)} />
      <ExtraRow label="MTTA" value={formatHours(metrics.mttaHoras)} />
      <ExtraRow label="MTTR" value={formatHours(metrics.mttrHoras)} />
      <ExtraRow label="SLA de atendimento" value={formatPercent(metrics.slaAtendimentoPct)} />
      <ExtraRow label="SLA de resolução" value={formatPercent(metrics.slaResolucaoPct)} />
    </Resumo>
    <Resumo tema="preventivas_ots">
      <ExtraRow label="OT preventivas" value={formatCount(metrics.qtdOtsPreventivas)} />
      <ExtraRow label="OT corretivas" value={formatCount(metrics.qtdOtsCorretivas)} />
      <ExtraRow label="Preventivas atrasadas" value={numero(metrics.preventiva?.atrasadas)} />
      <ExtraRow label="Preventivas no prazo" value={formatPercent(metrics.preventiva?.percentualNoPrazo ?? null)} />
    </Resumo>
    <Resumo tema="equipamentos">
      <ExtraRow label="Disponibilidade média" value={formatPercent(metrics.disponibilidadePercentual)} />
      <ExtraRow label="MTBF médio" value={formatHours(metrics.mtbfHoras)} />
    </Resumo>
    <Resumo tema="estoque_compras">
      <ExtraRow label="Abaixo do mínimo" value={numero(metrics.estoque?.itensAbaixoDoMinimo)} />
      <ExtraRow label="Valor parado" value={dinheiro(metrics.estoque?.valorParado)} />
      <ExtraRow label="Requisições abertas" value={numero(metrics.compras?.requisicoesAbertas)} />
    </Resumo>
    <Resumo tema="custos_contratos">
      <ExtraRow label="Custo no período" value={dinheiro(metrics.custos?.custoPeriodo)} />
      <ExtraRow label="Orçamentos aguardando" value={numero(metrics.orcamentos?.aguardandoAprovacao)} />
      <ExtraRow label="Contratos vigentes" value={numero(metrics.contratos?.vigentes)} />
    </Resumo>
    <Resumo tema="equipe">
      <ExtraRow label="OTs concluídas pelos técnicos" value={numero(otsDosTecnicos)} />
      <ExtraRow label="Aptos que viraram chamado" value={formatPercent(quality.data?.percentual ?? null)} />
    </Resumo>
  </div>
}

function Resumo({ tema, children }: { tema: TemaId; children: ReactNode }) {
  const dados = TEMAS.find((item) => item.id === tema)!
  return <ExtraCard id={`resumo-${dados.slug}`} title={dados.label} className="flex flex-col">
    <div>{children}</div>
    <Link to={rotaDoTema(ROTA_INDICADORES, dados)} className="mt-auto inline-flex min-h-9 items-center gap-1.5 self-start pt-3 text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary">Ver {dados.label}<ArrowRight aria-hidden="true" size={13} /></Link>
  </ExtraCard>
}
