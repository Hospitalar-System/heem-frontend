import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReportGrouping } from '../api/reports'
import { ExportBuilder, type ExportFiltersSummary } from './ExportBuilder'
import { CATALOGO } from './reports-catalog'
import { RELATORIOS_DO_TEMA, temaLabel, type TemaId } from './reports-themes'

const CARTOES = CATALOGO.flatMap((grupo) => grupo.cartoes)

/** Story 39.3: exportar os indicadores da aba com os filtros da tela e os atalhos para os relatórios do mesmo assunto. */
export function ThemeActions({ tema, filters, agrupar }: { tema: TemaId; filters: ExportFiltersSummary; agrupar?: ReportGrouping }) {
  const atalhos = RELATORIOS_DO_TEMA[tema].flatMap((id) => CARTOES.filter((cartao) => cartao.id === id))
  return <section aria-label={`Exportar e relatórios de ${temaLabel(tema)}`} className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-surface px-4 py-3 xl:px-5">
    <div className="min-w-0">
      <p className="text-xs font-medium text-text-secondary">Relatórios deste assunto</p>
      <ul className="mt-2 flex flex-wrap gap-2">{atalhos.map((cartao) => <li key={cartao.id}>
        <Link to={cartao.to} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-bg px-3 text-xs font-medium text-text-primary outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary">{cartao.titulo}<ArrowRight aria-hidden="true" size={12} className="text-primary" /></Link>
      </li>)}</ul>
    </div>
    <div className="min-w-0 max-[479px]:w-full">
      <ExportBuilder key={tema} filters={filters} conteudos={['indicadores']} semSeletorDeConteudo extra={{ tema, ...(agrupar ? { agrupar } : {}) }} />
    </div>
  </section>
}
