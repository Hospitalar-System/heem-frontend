import { useDashboardExtras } from '../api/panel'
import { useDashboardIndicators } from '../api/dashboard'
import type { DashboardSummary } from '../types'
import { AvailabilityGauge } from './AvailabilityGauge'
import { AvisosStrip } from './AvisosStrip'
import { avisosDoAdmin } from './avisos'
import { AgendaCard, MtbfCard, OtStatusCard, TimesCard } from './Band2'
import { AttentionCard, CostsCard, ParkCard, ProductivityCard, RecentTicketsCard, StockCard } from './Band3'
import { KpiRow } from './KpiRow'
import { Slot } from './PanelCard'

/**
 * Painel do administrador (Epic 31). Três níveis, sem nada que suma:
 * - TV (≥1536 x ≥900 px): grade de 24 colunas em quatro faixas que ocupam a altura da tela;
 * - 1024 a 1535 px: duas colunas, com rolagem;
 * - abaixo de 1024 px: uma coluna.
 * Cada faixa soma 24 colunas, então a grade nunca deixa buraco.
 */
export function AdminPanel({ summary, search, fullscreen }: { summary: DashboardSummary; search: string; fullscreen: boolean }) {
  const indicators = useDashboardIndicators(true)
  const extras = useDashboardExtras(true)
  // 68 px do cabeçalho + 56 de respiro; em tela cheia, a barra mínima de 48 px + 32 de respiro
  const height = fullscreen ? 'calc(100dvh - 5rem)' : 'calc(100dvh - 7.75rem)'
  return <div style={{ '--dash-h': height } as React.CSSProperties} className="grid grid-cols-1 gap-4 lg:grid-cols-2 dash:h-[var(--dash-h)] dash:grid-cols-[repeat(24,minmax(0,1fr))] dash:grid-rows-[150px_minmax(0,1fr)_minmax(0,1fr)_84px]">
    <Slot span={6} wide><AvailabilityGauge percent={summary.availabilityPercent} weeklyChangePp={summary.availabilityWeeklyChangePp} /></Slot>
    <KpiRow data={summary} indicators={indicators} />

    <Slot span={5}><OtStatusCard data={summary.workOrdersByStatus} /></Slot>
    <Slot span={6}><MtbfCard query={indicators} /></Slot>
    <Slot span={7} wide><TimesCard query={indicators} /></Slot>
    <Slot span={6}><AgendaCard query={indicators} /></Slot>

    <Slot span={4}><AttentionCard data={summary} /></Slot>
    <Slot span={4}><StockCard query={indicators} /></Slot>
    <Slot span={4}><CostsCard query={indicators} /></Slot>
    <Slot span={4}><ProductivityCard query={indicators} /></Slot>
    <Slot span={3}><ParkCard query={indicators} /></Slot>
    <Slot span={5} wide><RecentTicketsCard tickets={summary.recentTickets} query={search} /></Slot>

    <Slot span={24} wide><AvisosStrip avisos={avisosDoAdmin(summary, indicators, extras)} /></Slot>
  </div>
}
