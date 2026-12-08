import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useNotDoneVisits, useQualityAnalysis, useRecurrentEquipments, useReportBacklog, useReportPartReplacements, useReportTopEquipment, useRiskCompliance, useTicketRatings } from '../api/reports'
import type { ReportFilters } from '../api/reports'
import { formatPercent, getErrorMessage } from './report-format'
import { SectionError, SectionSkeleton } from './report-ui'
import { ReportBacklog } from './ReportBacklog'
import { ReportNotDoneVisits } from './ReportNotDoneVisits'
import { ReportPartReplacements } from './ReportPartReplacements'
import { ReportQualityAnalysis } from './ReportQualityAnalysis'
import { ReportRecurrentEquipment } from './ReportRecurrentEquipment'
import { ReportTicketRatings } from './ReportTicketRatings'
import { ReportTopEquipment } from './ReportTopEquipment'

// Cada seção busca o próprio dado: a aba só pede o que mostra.

function Secao<T>({ query, carregando, erro, children }: { query: UseQueryResult<T>; carregando: string; erro: string; children: (data: T) => ReactNode }) {
  if (query.isLoading) return <SectionSkeleton label={carregando} />
  if (query.isError) return <SectionError message={getErrorMessage(query.error, erro)} onRetry={() => void query.refetch()} />
  return query.data === undefined ? null : <>{children(query.data)}</>
}

type Escopo = Pick<ReportFilters, 'hospitalId' | 'setorId'>

export function SecaoBacklog({ escopo }: { escopo: Escopo }) {
  const backlog = useReportBacklog(escopo)
  return <Secao query={backlog} carregando="Carregando backlog" erro="Não foi possível carregar o backlog.">{(data) => <ReportBacklog backlog={data} hospitalId={escopo.hospitalId} setorId={escopo.setorId} />}</Secao>
}

export function SecaoMaisChamados({ filters, desde, ate }: { filters: ReportFilters; desde?: string; ate?: string }) {
  const top = useReportTopEquipment(filters)
  return <Secao query={top} carregando="Carregando equipamentos com mais chamados" erro="Não foi possível carregar os equipamentos com mais chamados.">{(data) => <ReportTopEquipment items={data} desde={desde} ate={ate} />}</Secao>
}

export function SecaoAvaliacoes({ filters }: { filters: ReportFilters }) {
  const ratings = useTicketRatings(filters)
  return <Secao query={ratings} carregando="Carregando avaliações" erro="Não foi possível carregar as avaliações.">{(data) => typeof data.quantidade === 'number' && <ReportTicketRatings data={data} />}</Secao>
}

export function SecaoVisitasNaoRealizadas({ filters }: { filters: ReportFilters }) {
  const notDone = useNotDoneVisits(filters)
  return <Secao query={notDone} carregando="Carregando visitas não realizadas" erro="Não foi possível carregar as visitas não realizadas.">{(data) => typeof data.encerradas === 'number' && <ReportNotDoneVisits data={data} />}</Secao>
}

export function SecaoReincidentes({ escopo }: { escopo: Escopo }) {
  const recurrent = useRecurrentEquipments(escopo)
  return <Secao query={recurrent} carregando="Carregando equipamentos reincidentes" erro="Não foi possível carregar os equipamentos reincidentes.">{(data) => typeof data.chamadosMinimos === 'number' && <ReportRecurrentEquipment data={data} />}</Secao>
}

export function SecaoTrocasDePeca({ filters }: { filters: ReportFilters }) {
  const parts = useReportPartReplacements(filters)
  return <Secao query={parts} carregando="Carregando trocas de peça" erro="Não foi possível carregar as trocas de peça.">{(data) => <ReportPartReplacements items={data} />}</Secao>
}

export function SecaoQualidade({ filters }: { filters: ReportFilters }) {
  const quality = useQualityAnalysis(filters)
  return <Secao query={quality} carregando="Carregando qualidade da análise" erro="Não foi possível carregar a qualidade da análise.">{(data) => typeof data.janelaDias === 'number' && <ReportQualityAnalysis data={data} />}</Secao>
}

const riskLabels: Record<string, string> = {
  CRITICO: 'Crítico',
  ALTO: 'Alto',
  MEDIO: 'Médio',
  BAIXO: 'Baixo',
  SEMI_CRITICO: 'Semicrítico',
  NAO_CRITICO: 'Não crítico',
}

/** Quatro níveis ficam 2x2 ou em uma linha; nunca três em cima e um sozinho. */
const colunasDeRisco = (total: number) => (total === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : total === 2 ? 'sm:grid-cols-2' : total === 1 ? '' : 'md:grid-cols-3')

export function SecaoConformidade({ filters }: { filters: ReportFilters }) {
  const compliance = useRiskCompliance(filters)
  return <Secao query={compliance} carregando="Carregando conformidade" erro="Não foi possível carregar a conformidade.">{(data) => <section aria-labelledby="compliance-title" className="rounded-lg border border-border bg-surface p-4 xl:p-5">
    <div className="mb-4"><h2 id="compliance-title" className="text-sm font-semibold text-text-primary">Conformidade por nível de risco</h2><p className="mt-1 text-xs text-text-muted">Percentual conforme e medições no período</p></div>
    {data.length ? <div className={`grid gap-x-8 gap-y-4 ${colunasDeRisco(data.length)}`}>
      {data.map((item) => <div key={item.nivelRisco}>
        <div className="mb-2 flex items-baseline justify-between gap-2"><span className="text-xs font-medium text-text-secondary">{riskLabels[item.nivelRisco] ?? item.nivelRisco}</span><span className="text-sm font-semibold text-text-primary">{formatPercent(item.percentualConforme)}</span></div>
        <div role="progressbar" aria-label={`Conformidade ${riskLabels[item.nivelRisco] ?? item.nivelRisco}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.percentualConforme ?? 0} className="h-2 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, item.percentualConforme ?? 0))}%` }} /></div>
        <p className="mt-1.5 text-[11px] text-text-muted">{item.totalMedicoes.toLocaleString('pt-BR')} medições</p>
      </div>)}
    </div> : <p className="rounded-md border border-dashed border-border px-4 py-6 text-center text-xs text-text-muted">Nenhuma medição encontrada para os filtros selecionados.</p>}
  </section>}</Secao>
}
