import { Building2, Pencil, Rows3, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar, filterInputClass } from '@/components/ui/FilterBar'
import { Pagination } from '@/components/ui/Pagination'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useListaServidor } from '@/hooks/useListaServidor'
import { termoDeBuscaComCnpj } from '@/lib/busca-cnpj'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import type { Hospital } from '../types'
import { hospitalKey } from '../api/assets'
import { useHospitalMetrics } from '../api/hospital-metrics'
import { HospitalForm, formatCnpj } from '../components/HospitalForm'

const textoDoHospital = (h: Hospital) => `${h.nome} ${h.cnpj ?? ''} ${h.contratoNumero ?? ''}`

export function HospitalsPage() {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const pagination = usePaginationParams()
  // Busca (q) e página no servidor (CNPJ com máscara vai só com os dígitos, como fica guardado); com backend antigo a tela filtra e pagina aqui, como a lista já vinha inteira.
  const { itens: data, total, pronto, isLoading, isError, refetch } = useListaServidor<Hospital>({ queryKey: [...hospitalKey, 'pagina'], path: '/hospitais', busca: termoDeBuscaComCnpj(busca), page: pagination.page, size: pagination.size, textoDe: textoDoHospital })
  usePageClamp(pagination, total, pronto)
  const metrics = useHospitalMetrics(data)
  const [editing, setEditing] = useState<Hospital | null>(null)
  const [creating, setCreating] = useState(false)
  const startCreate = () => setCreating(true)
  const detailPath = (hospital: Hospital, tab?: string) => `/hospitals/${encodeURIComponent(hospital.id)}${tab ? `?aba=${tab}` : ''}`
  const metricValue = (value: number | null | undefined) => (metrics.isLoading ? '—' : value ?? '—')

  const columns: DataColumn<Hospital>[] = [
    { key: 'nome', header: 'Hospital', className: 'max-w-[320px]', cell: (hospital) => <Link to={detailPath(hospital)} className="block min-h-6 truncate rounded py-0.5 text-sm font-medium text-text-primary outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary">{hospital.nome}</Link> },
    { key: 'cnpj', header: 'CNPJ', cell: (hospital) => <span className="text-text-secondary">{formatCnpj(hospital.cnpj) || '—'}</span> },
    { key: 'setores', header: 'Setores', cell: (hospital) => <span className="tabular-nums">{metricValue(metrics.data?.[hospital.id]?.setores)}</span> },
    { key: 'equipamentos', header: 'Equipamentos', cell: (hospital) => <span className="tabular-nums">{metricValue(metrics.data?.[hospital.id]?.equipamentos)}</span> },
    { key: 'ordens', header: 'OT devidas', cell: (hospital) => { const value = metrics.data?.[hospital.id]?.ordensDevidas; return <span className={`tabular-nums ${(value ?? 0) > 0 ? 'font-semibold text-warning' : ''}`}>{metricValue(value)}</span> } },
  ]

  return <AdminPageShell title="Hospitais" subtitle="Hospitais do tenant" action={<PageAction onClick={startCreate} collapseLabelOnMobile>Novo hospital</PageAction>}>
    <FilterBar label="Filtros de hospitais" className="mb-4">
      <label className="relative min-w-0 sm:col-span-2"><span className="sr-only">Buscar hospital</span><Search aria-hidden="true" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" /><input aria-label="Buscar hospital" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); pagination.resetPage() }} placeholder="Nome, CNPJ ou contrato" className={`${filterInputClass} pl-8`} /></label>
    </FilterBar>
    <DataTable
      label="Hospitais"
      columns={columns}
      rows={data}
      getRowId={(hospital) => hospital.id}
      rowLabel={(hospital) => hospital.nome}
      onRowClick={(hospital) => navigate(detailPath(hospital))}
      rowActions={(hospital) => [{ label: 'Editar hospital', icon: <Pencil size={14} />, onSelect: () => setEditing(hospital) }, { label: 'Ver setores', icon: <Rows3 size={14} />, to: detailPath(hospital, 'setores') }]}
      isLoading={isLoading}
      loadingLabel="Carregando hospitais"
      minWidth="760px"
      error={isError ? { message: 'Não foi possível carregar os hospitais.', onRetry: () => void refetch() } : null}
      empty={busca.trim()
        ? { icon: <Building2 />, title: 'Nenhum hospital encontrado', description: 'Ajuste a busca para ver outros hospitais.', action: <button type="button" onClick={() => { setBusca(''); pagination.resetPage() }} className="text-xs font-semibold text-primary underline">Limpar busca</button> }
        : { icon: <Building2 />, title: 'Nenhum hospital cadastrado', description: 'Cadastre um hospital para organizar seus setores.', action: <PageAction onClick={startCreate} fullWidthMobile>Cadastrar hospital</PageAction> }}
    />
    <Pagination className="border-t border-border" page={pagination.page} size={pagination.size} total={total} onPageChange={pagination.setPage} onSizeChange={pagination.setSize} />
    {data.length > 0 && metrics.isError && <p role="alert" className="mt-3 flex items-center justify-between gap-3 text-xs text-text-muted"><span>Não foi possível carregar algumas contagens dos hospitais.</span><button type="button" onClick={() => void metrics.refetch()} className="shrink-0 text-primary underline">Tentar novamente</button></p>}
    {data.length > 0 && metrics.data && Object.values(metrics.data).some((item) => item.ordensDevidas === null) && <p className="mt-3 text-[11px] text-text-muted">A contagem de OTs não está disponível para o perfil atual.</p>}
    {creating && <HospitalForm onClose={() => setCreating(false)} onSaved={() => setCreating(false)} />}
    {editing && <HospitalForm hospital={editing} onClose={() => setEditing(null)} onSaved={() => setEditing(null)} />}
  </AdminPageShell>
}
