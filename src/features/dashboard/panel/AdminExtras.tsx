import type { UseQueryResult } from '@tanstack/react-query'
import { useDashboardExtras } from '../api/panel'
import type { ReportIndicators } from '../api/reports'
import type { DashboardSummary } from '../types'
import { avisosDoAdmin } from './avisos'
import { AgendaCard, AvisosCard, CostsCard, ParkCard, ProductivityCard, StockCard } from './ExtraCards'

/**
 * Linhas novas do dashboard do administrador (Epic 31), abaixo do conteúdo existente: grade de duas colunas iguais em xl
 * (como os gráficos), uma coluna abaixo disso, cartões da mesma linha com a mesma altura e altura que acompanha o conteúdo.
 */
export function AdminExtras({ summary, indicators }: { summary: DashboardSummary; indicators: Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError' | 'refetch'> }) {
  const extras = useDashboardExtras(true)
  return <section aria-label="Indicadores adicionais" className="grid gap-4 xl:grid-cols-2 xl:gap-5">
    <StockCard query={indicators} />
    <CostsCard query={indicators} />
    <AgendaCard query={indicators} />
    <ParkCard query={indicators} />
    <ProductivityCard query={indicators} />
    <AvisosCard avisos={avisosDoAdmin(summary, indicators, extras)} />
  </section>
}
