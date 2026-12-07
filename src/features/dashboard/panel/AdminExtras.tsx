import type { UseQueryResult } from '@tanstack/react-query'
import { useDashboardExtras } from '../api/panel'
import type { ReportIndicators } from '../api/reports'
import { avisosDoAdmin } from './avisos'
import { AgendaCard, AvisosCard, ComprasCard, ContratosCard, CostsCard, ParkCard, ProductivityCard, StockCard } from './ExtraCards'

/**
 * Linhas novas do dashboard do administrador (Epic 31), abaixo do conteúdo existente: grade de duas colunas iguais em xl
 * (como os gráficos), uma coluna abaixo disso, cartões da mesma linha com a mesma altura e altura que acompanha o conteúdo.
 */
export function AdminExtras({ indicators }: { indicators: Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError' | 'refetch'> }) {
  const extras = useDashboardExtras(true)
  // Cartões que só existem quando o backend manda o bloco. Com número ímpar deles, os Avisos ocupam a linha inteira
  // para nenhum cartão ficar sozinho.
  const opcionais = [indicators.data?.compras, indicators.data?.contratos].filter((bloco) => indicators.isPending || indicators.isError || bloco).length
  return <section aria-label="Indicadores adicionais" className="grid gap-4 xl:grid-cols-2 xl:gap-5">
    <StockCard query={indicators} />
    <CostsCard query={indicators} />
    <AgendaCard query={indicators} />
    <ProductivityCard query={indicators} />
    <ComprasCard query={indicators} />
    <ParkCard query={indicators} />
    <ContratosCard query={indicators} />
    <AvisosCard avisos={avisosDoAdmin(indicators, extras)} largo={opcionais % 2 === 1} />
  </section>
}
