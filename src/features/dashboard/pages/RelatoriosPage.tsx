import { ChevronRight, Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { ReportsNav } from '../components/ReportsNav'
import { CATALOGO } from '../components/reports-catalog'
import { ROTA_RELATORIOS } from '../components/reports-routes'

/** Story 39.2: catálogo de relatórios, um cartão por relatório, agrupado por tema. */
export function RelatoriosPage() {
  return (
    <AdminPageShell help="relatorios" tituloEmDuasLinhas title="Relatórios & Indicadores" subtitle="Documentos para baixar">
      <ReportsNav />
      <div className="space-y-6">
        <div className="flex justify-end">
          <Link to={`${ROTA_RELATORIOS}/minhas`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-text-primary outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary"><Download aria-hidden="true" size={14} />Minhas exportações</Link>
        </div>
        {CATALOGO.map((grupo, index) => <section key={grupo.tema} aria-labelledby={`relatorios-tema-${index}`}>
          <h2 id={`relatorios-tema-${index}`} className="mb-3 text-sm font-semibold text-text-primary">{grupo.tema}</h2>
          <ul className="flex flex-wrap gap-3">
            {grupo.cartoes.map((cartao) => <li key={cartao.id} className="flex min-w-0 grow basis-full sm:basis-[17rem]">
              <Link to={cartao.to} className="flex w-full items-start justify-between gap-3 rounded-lg border border-border bg-surface p-4 outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-primary">
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-5 text-text-primary">{cartao.titulo}</span>
                  <span className="mt-1 block text-xs leading-5 text-text-secondary">{cartao.descricao}</span>
                </span>
                <ChevronRight aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-text-muted" />
              </Link>
            </li>)}
          </ul>
        </section>)}
      </div>
    </AdminPageShell>
  )
}
