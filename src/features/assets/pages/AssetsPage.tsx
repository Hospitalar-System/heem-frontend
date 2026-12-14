import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { EquipmentListTable } from '../components/EquipmentListTable'
import { EquipamentosPorContrato } from '@/features/contratos/components/EquipamentosPorContrato'
import { FILTROS_CONTRATO, type FiltroContrato } from '@/features/contratos/api/cobertura'
import { useEquipmentsPage, useHospitals, useSectorsForHospitals } from '../api/assets'
import { useCategories } from '../api/categories'
import { Select } from '@/components/ui/Select'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { addDays, isoOf, todayCivil } from '@/components/ui/civil-date'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useSortParams } from '@/hooks/useSortParams'
import { useServerSearch } from '@/hooks/useServerSearch'
import { lembrarLista } from '@/lib/ultima-lista'

const inputClass = 'h-9 w-full rounded-md border border-border bg-bg px-3 text-xs text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
/** Valores de `status` de GET /equipamentos: texto do banco em minúsculas (contrato #208). */
const lifecycleOptions = [
  { value: '', label: 'Todos os status' },
  { value: 'ativo', label: 'Apto' },
  { value: 'nao_apto', label: 'Não apto' },
  { value: 'em_manutencao', label: 'Em manutenção' },
  { value: 'desativado', label: 'Desativado' },
  { value: 'inativo', label: 'Inativo' },
  { value: 'descartado', label: 'Descartado' },
]
const parseStatus = (value: string | null) => (lifecycleOptions.some((option) => option.value && option.value === value) ? (value as string) : '')

const NO_CATEGORY = '__sem_categoria__'
/** Janela de "vencendo" do painel (documentosVencendo30d). */
const EXPIRING_WINDOW_DAYS = 30
type DocumentsFilter = '' | 'vencendo' | 'vencido'
const documentsOptions: Array<{ value: DocumentsFilter; label: string }> = [
  { value: '', label: 'Documentos: todos' },
  { value: 'vencendo', label: 'Vencendo em 30 dias' },
  { value: 'vencido', label: 'Documento vencido' },
]
const sortFields = ['nome', 'codigo', 'categoria'] as const
const parseDocumentsFilter = (value: string | null): DocumentsFilter => (value === 'vencendo' || value === 'vencido' ? value : '')
/** Story 24.6: emprestados ou em atraso (devolução prevista vencida), na URL como ?emprestimo=. */
type LoanFilter = '' | 'aberto' | 'atrasado'
const loanOptions: Array<{ value: LoanFilter; label: string }> = [
  { value: '', label: 'Empréstimo: todos' },
  { value: 'aberto', label: 'Emprestados' },
  { value: 'atrasado', label: 'Empréstimo em atraso' },
]
/** Story 38.2: equipamentos com, sem ou com contrato vencendo (só o administrador), na URL como ?contrato=. */
const parseContractFilter = (value: string | null): '' | FiltroContrato => (value === 'com' || value === 'sem' || value === 'vencendo' ? value : '')
const parseLoanFilter = (value: string | null): LoanFilter => (value === 'aberto' || value === 'atrasado' ? value : '')

export function AssetsPage() {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const isAdmin = auth.user?.roles.includes('admin_cliente') ?? false
  const hospitals = useHospitals()
  const pagination = usePaginationParams()
  const { sort, apiParams: sortParams, onSortChange } = useSortParams(sortFields)
  const categories = useCategories()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  // hospital, setor e categoria também ficam na URL: a página e os filtros sobrevivem à ida à ficha
  const hospitalId = searchParams.get('hospital') ?? ''
  const sectorId = searchParams.get('setor') ?? ''
  const categoryFilter = searchParams.get('categoria') ?? ''
  useEffect(() => lembrarLista('equipamentos', '/assets', searchParams.toString()), [searchParams])
  const search = useServerSearch(pagination)
  const [documentsFilter, setDocumentsFilter] = useState<DocumentsFilter>(() => parseDocumentsFilter(searchParams.get('documentos')))
  const changeDocumentsFilter = (next: DocumentsFilter) => {
    setDocumentsFilter(next)
    setSearchParams((current) => { const params = new URLSearchParams(current); if (next) params.set('documentos', next); else params.delete('documentos'); params.delete('pagina'); return params }, { replace: true })
  }
  const loanFilter = parseLoanFilter(searchParams.get('emprestimo'))
  const changeLoanFilter = (next: LoanFilter) => setSearchParams((current) => { const params = new URLSearchParams(current); if (next) params.set('emprestimo', next); else params.delete('emprestimo'); params.delete('pagina'); return params }, { replace: true })
  const contractFilter = isAdmin ? parseContractFilter(searchParams.get('contrato')) : ''
  const changeContractFilter = (next: '' | FiltroContrato) => setSearchParams((current) => { const params = new URLSearchParams(current); if (next) params.set('contrato', next); else params.delete('contrato'); params.delete('pagina'); return params }, { replace: true })
  const expiringUntil = documentsFilter === 'vencendo' ? isoOf(addDays(todayCivil(), EXPIRING_WINDOW_DAYS)) : undefined
  const equipment = useEquipmentsPage({
    // com o filtro de contrato ligado a lista vem de /contratos/equipamentos (a tabela abaixo troca)
    ...pagination.apiParams,
    ...sortParams,
    hospitalId: hospitalId || undefined,
    setorId: sectorId || undefined,
    categoriaId: categoryFilter && categoryFilter !== NO_CATEGORY ? categoryFilter : undefined,
    semCategoria: categoryFilter === NO_CATEGORY ? true : undefined,
    q: search.term,
    status: status || undefined,
    vencendoEm: expiringUntil,
    documentoVencido: documentsFilter === 'vencido' ? true : undefined,
    emprestimo: loanFilter || undefined,
  }, !contractFilter)
  const sectors = useSectorsForHospitals(hospitals.data?.map(({ id }) => id) ?? [])
  const sectorNameById = useMemo(() => new Map((sectors.data ?? []).map((sector) => [sector.id, sector.nome])), [sectors.data])
  const total = equipment.data?.total ?? 0
  usePageClamp(pagination, equipment.data?.total, !equipment.isPlaceholderData)
  // Com filtro ativo, lista vazia significa "nada encontrado" (o filtro agora é do servidor), não "nada cadastrado".
  const hasEquipment = (equipment.data?.items.length ?? 0) > 0 || Boolean(status || search.term || hospitalId || sectorId || categoryFilter || documentsFilter || loanFilter)
  const clearFilters = () => { search.clear(); setSearchParams((current) => { const params = new URLSearchParams(current); params.delete('documentos'); params.delete('emprestimo'); params.delete('contrato'); params.delete('status'); params.delete('hospital'); params.delete('setor'); params.delete('categoria'); params.delete('q'); params.delete('pagina'); return params }, { replace: true }); setDocumentsFilter('') }

  return <AdminPageShell help="equipamento" title="Equipamentos" subtitle="Ativos dos hospitais do tenant" action={isAdmin ? <PageAction to="/assets/new" collapseLabelOnMobile>Novo equipamento</PageAction> : undefined}>
    <FilterBar label="Filtros de equipamentos" className="mb-4">
        <label className="min-w-0">
          <span className="sr-only">Filtrar por hospital</span>
          <Select size="sm" aria-label="Filtrar por hospital" value={hospitalId} onChange={(next) => pagination.setFilters({ hospital: next, setor: undefined })} options={[{ value: '', label: 'Todos os hospitais' }, ...(hospitals.data ?? []).map((hospital) => ({ value: hospital.id, label: hospital.nome }))]} />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrar por setor</span>
          <Select size="sm" aria-label="Filtrar por setor" value={sectorId} onChange={(next) => pagination.setFilters({ setor: next })} options={[{ value: '', label: 'Todos os setores' }, ...(sectors.data ?? []).filter((sector) => !hospitalId || sector.hospitalId === hospitalId).map((sector) => ({ value: sector.id, label: sector.nome }))]} />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrar por status</span>
          <Select size="sm" aria-label="Filtrar por status" value={status} onChange={(next) => pagination.setFilters({ status: next })} options={lifecycleOptions} />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrar por categoria</span>
          <Select size="sm" aria-label="Filtrar por categoria" value={categoryFilter} onChange={(next) => pagination.setFilters({ categoria: next })} options={[{ value: '', label: 'Todas as categorias' }, { value: NO_CATEGORY, label: 'Sem categoria' }, ...(categories.data ?? []).map((category) => ({ value: category.id, label: category.ativa ? category.nome : `${category.nome} (inativa)` }))]} />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrar por documentos</span>
          <Select size="sm" aria-label="Filtrar por documentos" value={documentsFilter} onChange={(next) => changeDocumentsFilter(parseDocumentsFilter(next))} options={documentsOptions} />
        </label>
        <label className="min-w-0">
          <span className="sr-only">Filtrar por empréstimo</span>
          <Select size="sm" aria-label="Filtrar por empréstimo" value={loanFilter} onChange={(next) => changeLoanFilter(parseLoanFilter(next))} options={loanOptions} />
        </label>
        {isAdmin ? <label className="min-w-0">
          <span className="sr-only">Filtrar por contrato</span>
          <Select size="sm" aria-label="Filtrar por contrato" value={contractFilter} onChange={(next) => changeContractFilter(parseContractFilter(next))} options={FILTROS_CONTRATO} />
        </label> : null}
        <label className="relative min-w-0 sm:col-span-2">
          <span className="sr-only">Buscar equipamento</span>
          <Search aria-hidden="true" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input aria-label="Buscar equipamento" type="search" value={search.input} onChange={(event) => search.setInput(event.target.value)} placeholder="Código, nome, modelo, série…" title="Busca por código, nome, modelo, série ou categoria" className={`${inputClass} truncate pl-8`} />
        </label>
        <div id="equipamentos-colunas" className="flex min-w-0 items-center justify-end" />
      </FilterBar>

    {contractFilter ? <p className="mb-3 text-[11px] text-text-muted">Com o filtro de contrato valem só o hospital e o setor; os outros filtros ficam de fora.</p> : null}
    {hospitals.isError ? <ErrorState message="Não foi possível carregar os hospitais para os filtros." onRetry={() => void hospitals.refetch()} /> : null}
    {contractFilter ? <EquipamentosPorContrato situacao={contractFilter} hospitalId={hospitalId || undefined} setorId={sectorId || undefined} page={pagination.page} size={pagination.size} onPageChange={pagination.setPage} onSizeChange={pagination.setSize} onClear={() => changeContractFilter('')} /> : <EquipmentListTable
      items={equipment.data?.items ?? []}
      sort={sort}
      onSortChange={onSortChange}
      pagination={{ page: pagination.page, size: pagination.size, total, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
      sectorNameById={sectorNameById}
      isLoading={equipment.isLoading}
      error={equipment.isError ? { message: 'Não foi possível carregar os equipamentos.', onRetry: () => void equipment.refetch() } : null}
      empty={hasEquipment
        ? { title: 'Nenhum equipamento encontrado', description: 'Ajuste os filtros ou a busca para ver outros equipamentos.', action: <button type="button" onClick={clearFilters} className="text-xs font-semibold text-primary underline">Limpar filtros</button> }
        : { title: 'Nenhum equipamento cadastrado', description: 'Cadastre um equipamento para começar a acompanhar os ativos.', action: isAdmin ? <PageAction to="/assets/new" fullWidthMobile>Cadastrar equipamento</PageAction> : undefined }}
    />}
  </AdminPageShell>
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <section role="alert" className="mb-4 rounded-lg border border-danger/40 bg-surface p-4 text-sm"><p>{message}</p><button type="button" onClick={onRetry} className="mt-2 text-xs font-semibold text-primary underline">Tentar novamente</button></section>
}
