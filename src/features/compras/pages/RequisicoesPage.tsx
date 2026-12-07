import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Eye } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { useHospitals } from '@/features/assets/api/assets'
import { EstoqueNav } from '@/features/estoque/components/EstoqueNav'
import { useEhAdminEstoque } from '@/features/estoque/components/estoque-ui'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { formatBRL } from '@/lib/money'
import { SITUACAO_REQUISICAO, useRequisicoesPage, type Requisicao } from '../api/requisicoes'
import { RequisicaoFormModal } from '../components/RequisicaoFormModal'
import { SituacaoRequisicaoBadge } from '../components/SituacaoRequisicaoBadge'

const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const situacoes = [{ value: '', label: 'Todas as situações' }, ...Object.entries(SITUACAO_REQUISICAO).map(([value, s]) => ({ value, label: s.label }))]


/** Story 37.2: aba "Requisições" do Estoque. O administrador vê todas e os valores; o técnico, só as próprias e sem valores. */
export function RequisicoesPage() {
  const navigate = useNavigate()
  const isAdmin = useEhAdminEstoque()
  const [situacao, setSituacao] = useState('')
  const [solicitanteId, setSolicitanteId] = useState('')
  const [hospitalId, setHospitalId] = useState('')
  const [criando, setCriando] = useState(false)
  const pagination = usePaginationParams()
  const lista = useRequisicoesPage({ situacao, solicitanteId: isAdmin ? solicitanteId : '', hospitalId }, pagination.apiParams)
  usePageClamp(pagination, lista.data?.total, !lista.isPlaceholderData)
  const usuarios = useTenantUsers(isAdmin)
  const hospitais = useHospitals()
  const nomeHospital = useMemo(() => new Map((hospitais.data ?? []).map((h) => [h.id, h.nome])), [hospitais.data])
  const temFiltro = Boolean(situacao || solicitanteId || hospitalId)
  const abrir = (r: Requisicao) => navigate(`/estoque/requisicoes/${r.id}`)
  const mudar = (set: (v: string) => void) => (v: string) => { set(v); pagination.resetPage() }

  const columns: DataColumn<Requisicao>[] = [
    { key: 'codigo', header: 'Requisição', essential: true, cell: (r) => <span className="font-medium tabular-nums text-text-primary">{r.codigo}</span> },
    { key: 'situacao', header: 'Situação', cell: (r) => <SituacaoRequisicaoBadge situacao={r.situacao} /> },
    { key: 'itens', header: 'Itens', align: 'right', hideBelow: 'sm', cell: (r) => <span className="tabular-nums text-text-secondary">{r.itens.length}</span> },
    { key: 'solicitante', header: 'Solicitante', hideBelow: 'md', cell: (r) => <span className="text-text-secondary">{r.solicitanteNome || '—'}</span> },
    { key: 'hospital', header: 'Hospital', hideBelow: 'lg', cell: (r) => <span className="text-text-secondary">{(r.hospitalId && nomeHospital.get(r.hospitalId)) || '—'}</span> },
    ...(isAdmin ? [{ key: 'valor', header: 'Valor estimado', align: 'right' as const, hideBelow: 'md' as const, cell: (r: Requisicao) => <span className="tabular-nums text-text-secondary">{r.valorEstimado === null || r.valorEstimado === undefined ? '—' : formatBRL(r.valorEstimado)}</span> }] : []),
    { key: 'criada', header: 'Criada em', hideBelow: 'sm', cell: (r) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{data.format(new Date(r.criadoEm))}</span> },
  ]

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Requisições de compra" subtitle={isAdmin ? 'Pedidos de compra do que falta no estoque' : 'Seus pedidos de compra'} action={<PageAction onClick={() => setCriando(true)} collapseLabelOnMobile>Nova requisição</PageAction>}>
    <FilterBar label="Filtros de requisições" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={situacao} onChange={mudar(setSituacao)} options={situacoes} /></label>
      {isAdmin ? <label className="min-w-0"><span className="sr-only">Filtrar por solicitante</span><Select size="sm" aria-label="Filtrar por solicitante" value={solicitanteId} onChange={mudar(setSolicitanteId)} options={[{ value: '', label: 'Todos os solicitantes' }, ...(usuarios.data ?? []).map((u) => ({ value: u.id, label: u.nome }))]} /></label> : null}
      <label className="min-w-0"><span className="sr-only">Filtrar por hospital</span><Select size="sm" aria-label="Filtrar por hospital" value={hospitalId} onChange={mudar(setHospitalId)} options={[{ value: '', label: 'Todos os hospitais' }, ...(hospitais.data ?? []).map((h) => ({ value: h.id, label: h.nome }))]} /></label>
    </FilterBar>
    <DataTable
      label="Requisições de compra"
      columns={columns}
      rows={lista.data?.items ?? []}
      getRowId={(r) => r.id}
      rowLabel={(r) => r.codigo}
      onRowClick={abrir}
      rowActions={(r) => [{ label: 'Abrir', icon: <Eye size={14} />, onSelect: () => abrir(r) }]}
      mobileCard={(r) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold tabular-nums text-text-primary">{r.codigo}</span><SituacaoRequisicaoBadge situacao={r.situacao} /></p>
        <p className="mt-0.5 text-text-muted">{[`${r.itens.length} ${r.itens.length === 1 ? 'item' : 'itens'}`, r.solicitanteNome, data.format(new Date(r.criadoEm))].filter(Boolean).join(' · ')}</p>
      </>}
      isLoading={lista.isLoading}
      loadingLabel="Carregando requisições"
      pagination={{ page: pagination.page, size: pagination.size, total: lista.data?.total ?? 0, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
      minWidth="720px"
      error={lista.isError ? { message: 'Não foi possível carregar as requisições.', onRetry: () => void lista.refetch() } : null}
      empty={{
        icon: <ClipboardList />,
        title: temFiltro ? 'Nenhuma requisição encontrada' : 'Nenhuma requisição ainda',
        description: temFiltro ? 'Ajuste os filtros para ver outras requisições.' : 'Peça a compra do que falta: a partir de um item abaixo do mínimo, na aba Itens, ou escolhendo os itens à mão.',
        action: temFiltro ? <button type="button" onClick={() => { setSituacao(''); setSolicitanteId(''); setHospitalId(''); pagination.resetPage() }} className="text-xs font-semibold text-primary underline">Limpar filtros</button> : <PageAction onClick={() => setCriando(true)} fullWidthMobile>Nova requisição</PageAction>,
      }}
    />
    {criando && <RequisicaoFormModal onClose={() => setCriando(false)} onSaved={(r) => navigate(`/estoque/requisicoes/${r.id}`)} />}
  </AdminPageShell>
}
