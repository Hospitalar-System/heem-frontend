import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { endOfSystemDay, startOfSystemDay } from '@/lib/system-day'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { useHospitals, useSectors } from '@/features/assets/api/assets'
import { useReportIndicators } from '../api/reports'
import type { ReportFilters, ReportGrouping, ReportIndicators } from '../api/reports'
import { ReportsNav } from '../components/ReportsNav'
import { periodoDoMes } from '../components/report-period'
import { ReportGroups } from '../components/ReportGroups'
import { CartoesDeTempo, EsperaPorMotivo, LegendaDosIndicadores, OrdensNoPeriodo, ResolucaoEAssinaturas } from '../components/ReportIndicatorCards'
import { ReportBudgetIndicators } from '../components/ReportBudgetIndicators'
import { ReportStockIndicators } from '../components/ReportStockIndicators'
import { SecaoAvaliacoes, SecaoBacklog, SecaoConformidade, SecaoMaisChamados, SecaoQualidade, SecaoReincidentes, SecaoTrocasDePeca, SecaoVisitasNaoRealizadas } from '../components/ReportSections'
import { ThemeActions } from '../components/ThemeActions'
import { ThemeNav } from '../components/ThemeNav'
import { ThemeOverview } from '../components/ThemeOverview'
import { temaComSetor, TEMAS, type TemaId } from '../components/reports-themes'
import { AgendaCard, ComprasCard, ContratosCard, CostsCard, ParkCard, ProductivityCard, type IndicatorsQuery } from '../panel/ExtraCards'
import { getErrorMessage } from '../components/report-format'
import { SectionError } from '../components/report-ui'
import { Select } from '@/components/ui/Select'
import { FilterBar } from '@/components/ui/FilterBar'
import { DatePicker } from '@/components/ui/DatePicker'

const JANELA = 'Período filtrado'

export function ReportsPage() {
  const { tema: slug } = useParams()
  const tema: TemaId = TEMAS.find((item) => item.slug === slug)?.id ?? 'visao_geral'
  const comSetor = temaComSetor(tema)
  const comAgrupamento = tema === 'visao_geral'
  const inicial = useMemo(() => periodoDoMes(), [])
  const [desde, setDesde] = useState(inicial.desde)
  const [ate, setAte] = useState(inicial.ate)
  const [hospitalId, setHospitalId] = useState('')
  const [setorId, setSetorId] = useState('')
  const [agrupar, setAgrupar] = useState<ReportGrouping>('hospital')
  const hospitals = useHospitals()
  const sectors = useSectors(hospitalId)
  // O setor continua escolhido entre as abas, mas só vale onde o filtro aparece.
  const setorAplicado = comSetor ? setorId : ''
  const escopo = { ...(hospitalId ? { hospitalId } : {}), ...(setorAplicado ? { setorId: setorAplicado } : {}) }
  const filters: ReportFilters = { desde: startOfSystemDay(desde), ate: endOfSystemDay(ate), ...escopo }
  const indicators = useReportIndicators(filters, agrupar)
  const invalidRange = !desde || !ate || desde > ate
  const metrics = indicators.data

  return (
    <AdminPageShell help="relatorios" tituloEmDuasLinhas title="Relatórios & Indicadores" subtitle="Indicadores de manutenção e conformidade">
      <ReportsNav />
      <div className="space-y-5">
        <ThemeNav />
        <FilterBar label="Filtros dos indicadores" className="items-end" dense>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Desde</span>
            <DatePicker size="sm" required aria-label="Data inicial" value={desde} max={ate || undefined} onChange={setDesde} />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Até</span>
            <DatePicker size="sm" required aria-label="Data final" value={ate} min={desde || undefined} onChange={setAte} />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Hospital</span>
            <Select size="sm" aria-label="Hospital" value={hospitalId} onChange={(next) => { setHospitalId(next); setSetorId('') }} options={[{ value: '', label: 'Todos' }, ...(hospitals.data ?? []).map((hospital) => ({ value: hospital.id, label: hospital.nome }))]} />
          </label>
          {comSetor && <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Setor</span>
            <Select size="sm" aria-label="Setor" value={setorId} disabled={!hospitalId} onChange={setSetorId} options={[{ value: '', label: 'Todos' }, ...(sectors.data ?? []).map((sector) => ({ value: sector.id, label: sector.nome }))]} />
          </label>}
          {comAgrupamento && <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Agrupar por</span>
            <Select size="sm" aria-label="Agrupar por" value={agrupar} onChange={(next) => setAgrupar(next as ReportGrouping)} options={[{ value: 'hospital', label: 'Hospital' }, { value: 'setor', label: 'Setor' }]} />
          </label>}
        </FilterBar>

        {invalidRange && <p role="alert" className="text-xs text-danger">Informe um período válido: a data inicial deve ser anterior ou igual à data final.</p>}

        <ThemeActions tema={tema} filters={{ desde, ate, hospitalId, setorId: setorAplicado, invalidRange }} agrupar={comAgrupamento ? agrupar : undefined} />

        {indicators.isLoading ? <ReportSkeleton /> : indicators.isError ? (
          <SectionError message={getErrorMessage(indicators.error, 'Não foi possível carregar os indicadores.')} onRetry={() => void indicators.refetch()} />
        ) : metrics && <NumerosDoTema tema={tema} metrics={metrics} filters={filters} query={indicators} agrupar={agrupar} />}

        {tema === 'chamados' && <>
          <SecaoBacklog escopo={escopo} />
          <SecaoMaisChamados filters={filters} desde={invalidRange ? undefined : desde} ate={invalidRange ? undefined : ate} />
          <SecaoAvaliacoes filters={filters} />
        </>}
        {tema === 'preventivas_ots' && <SecaoVisitasNaoRealizadas filters={filters} />}
        {tema === 'equipamentos' && <>
          <SecaoConformidade filters={filters} />
          <SecaoReincidentes escopo={escopo} />
        </>}
        {tema === 'estoque_compras' && <SecaoTrocasDePeca filters={filters} />}
        {tema === 'equipe' && <SecaoQualidade filters={filters} />}
      </div>
    </AdminPageShell>
  )
}

/** Os números que vêm da leitura de indicadores, só os da aba aberta. */
function NumerosDoTema({ tema, metrics, filters, query, agrupar }: { tema: TemaId; metrics: ReportIndicators; filters: ReportFilters; query: IndicatorsQuery; agrupar: ReportGrouping }) {
  switch (tema) {
    case 'visao_geral':
      return <>
        <ThemeOverview metrics={metrics} filters={filters} />
        <ReportGroups groups={metrics.grupos ?? []} grouping={agrupar} />
        <LegendaDosIndicadores metrics={metrics} termos={['MTTA', 'MTTR', 'MTBF']} />
      </>
    case 'chamados':
      return <>
        <CartoesDeTempo metrics={metrics} cartoes={['mtta', 'mttr', 'triagem', 'espera', 'slaAtendimento', 'slaResolucao']} />
        <LegendaDosIndicadores metrics={metrics} termos={['MTTA', 'MTTR', 'MTBF', 'Triagem', 'Espera de peça']} comSeveridades={false} />
        <ResolucaoEAssinaturas metrics={metrics} />
        <EsperaPorMotivo metrics={metrics} />
      </>
    case 'preventivas_ots':
      return <>
        <OrdensNoPeriodo metrics={metrics} />
        {metrics.agendaPreventiva ? <AgendaCard query={query} /> : null}
      </>
    case 'equipamentos':
      return <>
        <CartoesDeTempo metrics={metrics} cartoes={['disponibilidade', 'mtbf']} />
        <LegendaDosIndicadores metrics={metrics} termos={['MTBF']} />
        {metrics.parquePorEstado?.length ? <ParkCard query={query} /> : null}
      </>
    case 'estoque_compras':
      return <>
        {metrics.estoque ? <ReportStockIndicators data={metrics.estoque} /> : null}
        <ComprasCard query={query} janela={JANELA} />
      </>
    case 'custos_contratos':
      return <>
        {metrics.orcamentos ? <ReportBudgetIndicators data={metrics.orcamentos} /> : null}
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <CostsCard query={query} janela={JANELA} />
          <ContratosCard query={query} hospitalId={filters.hospitalId} />
        </div>
      </>
    case 'equipe':
      return <ProductivityCard query={query} janela={JANELA} />
  }
}

function ReportSkeleton() {
  return <div aria-label="Carregando indicadores" aria-busy="true" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><span className="sr-only">Carregando indicadores do relatório.</span>{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-[126px] animate-pulse rounded-lg border border-border bg-surface" />)}</div>
}
