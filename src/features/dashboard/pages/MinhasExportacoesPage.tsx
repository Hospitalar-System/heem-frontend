import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { ListaDeExportacoes } from '../components/ListaDeExportacoes'
import { ROTA_RELATORIOS } from '../components/reports-routes'

/** Story 39.2: tudo o que o usuário gerou. */
export function MinhasExportacoesPage() {
  return (
    <AdminPageShell help="relatorios" tituloEmDuasLinhas title="Relatórios & Indicadores" subtitle="Minhas exportações">
      <div className="max-w-5xl space-y-4">
        <Link to={ROTA_RELATORIOS} className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft aria-hidden="true" size={14} />Todos os relatórios</Link>
        <h2 className="text-base font-semibold text-text-primary">Minhas exportações</h2>
        <ListaDeExportacoes />
      </div>
    </AdminPageShell>
  )
}
