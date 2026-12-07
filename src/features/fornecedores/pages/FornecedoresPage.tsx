import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Eye, Pencil, PowerOff, Search } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar, filterInputClass } from '@/components/ui/FilterBar'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useServerSearch } from '@/hooks/useServerSearch'
import { maskCnpj } from '@/lib/br-documents'
import { fornecedorErrorMessage, nomeDoFornecedor, useDesativarFornecedor, useFornecedoresPage, type Fornecedor } from '../api/fornecedores'
import { FornecedorFormModal } from '../components/FornecedorFormModal'

const situacoes = [{ value: 'ativos', label: 'Ativos' }, { value: 'inativos', label: 'Inativos' }, { value: '', label: 'Todos' }]
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'

/** Story 37.1: Configurações > Cadastros > Fornecedores (só o Admin do Cliente). */
export function FornecedoresPage() {
  const navigate = useNavigate()
  const [situacao, setSituacao] = useState('ativos')
  const [criando, setCriando] = useState(false)
  const [editando, setEditando] = useState<Fornecedor | null>(null)
  const [desativando, setDesativando] = useState<Fornecedor | null>(null)
  const pagination = usePaginationParams()
  const search = useServerSearch(pagination)
  const lista = useFornecedoresPage({ busca: search.term, ativo: situacao === 'ativos' ? true : situacao === 'inativos' ? false : undefined }, pagination.apiParams)
  usePageClamp(pagination, lista.data?.total, !lista.isPlaceholderData)
  const temFiltro = Boolean(search.term || situacao !== 'ativos')
  const abrir = (f: Fornecedor) => navigate(`/settings/cadastros/fornecedores/${f.id}`)

  const columns: DataColumn<Fornecedor>[] = [
    { key: 'nome', header: 'Fornecedor', essential: true, cell: (f) => <span className="block min-w-0"><span className="block truncate text-sm font-medium text-text-primary">{nomeDoFornecedor(f)}</span>{f.nomeFantasia ? <span className="block truncate text-[11px] text-text-muted">{f.razaoSocial}</span> : null}</span> },
    { key: 'cnpj', header: 'CNPJ', cell: (f) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{maskCnpj(f.cnpj)}</span> },
    { key: 'categoria', header: 'Categoria', hideBelow: 'md', cell: (f) => <span className="text-text-secondary">{f.categoria || '—'}</span> },
    { key: 'contato', header: 'Contato', hideBelow: 'lg', cell: (f) => <span className="text-text-secondary">{[f.contatoNome, f.contatoTelefone].filter(Boolean).join(' · ') || '—'}</span> },
    { key: 'situacao', header: 'Situação', hideBelow: 'sm', cell: (f) => <StatusBadge tone={f.ativo ? 'success' : 'neutral'}>{f.ativo ? 'Ativo' : 'Desativado'}</StatusBadge> },
  ]

  return <AdminPageShell help="configuracoes" sideNav={<SettingsNav />} title="Fornecedores" subtitle="Quem fornece peças e serviços; escolha-os nos orçamentos e nas notas" action={<PageAction onClick={() => setCriando(true)} collapseLabelOnMobile>Novo fornecedor</PageAction>}>
    <FilterBar label="Filtros de fornecedores" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={situacao} onChange={(next) => { setSituacao(next); pagination.resetPage() }} options={situacoes} /></label>
      <label className="relative min-w-0 sm:col-span-2"><span className="sr-only">Buscar fornecedor</span><Search aria-hidden="true" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" /><input aria-label="Buscar fornecedor" type="search" placeholder="Nome ou CNPJ" value={search.input} onChange={(event) => search.setInput(event.target.value)} className={`${filterInputClass} pl-8`} /></label>
    </FilterBar>
    <DataTable
      label="Fornecedores"
      columns={columns}
      rows={lista.data?.items ?? []}
      getRowId={(f) => f.id}
      rowLabel={(f) => nomeDoFornecedor(f)}
      onRowClick={abrir}
      rowActions={(f) => [
        { label: 'Abrir ficha', icon: <Eye size={14} />, onSelect: () => abrir(f) },
        { label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setEditando(f) },
        ...(f.ativo ? [{ label: 'Desativar', icon: <PowerOff size={14} />, destructive: true, onSelect: () => setDesativando(f) }] : []),
      ]}
      mobileCard={(f) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 break-words font-semibold text-text-primary">{nomeDoFornecedor(f)}</span><StatusBadge tone={f.ativo ? 'success' : 'neutral'}>{f.ativo ? 'Ativo' : 'Desativado'}</StatusBadge></p>
        <p className="mt-0.5 text-text-muted">{[maskCnpj(f.cnpj), f.categoria].filter(Boolean).join(' · ')}</p>
      </>}
      isLoading={lista.isLoading}
      loadingLabel="Carregando fornecedores"
      pagination={{ page: pagination.page, size: pagination.size, total: lista.data?.total ?? 0, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
      minWidth="640px"
      error={lista.isError ? { message: 'Não foi possível carregar os fornecedores.', onRetry: () => void lista.refetch() } : null}
      empty={{
        icon: <Building2 />,
        title: temFiltro ? 'Nenhum fornecedor encontrado' : 'Nenhum fornecedor cadastrado',
        description: temFiltro ? 'Ajuste a busca ou o filtro para ver outros fornecedores.' : 'Cadastre os fornecedores para escolhê-los nos orçamentos e nas notas fiscais em vez de digitar o nome.',
        action: temFiltro ? <button type="button" onClick={() => { setSituacao('ativos'); search.clear(); pagination.setFilters({ q: undefined }) }} className="text-xs font-semibold text-primary underline">Limpar filtros</button> : <PageAction onClick={() => setCriando(true)} fullWidthMobile>Cadastrar fornecedor</PageAction>,
      }}
    />
    {criando && <FornecedorFormModal onClose={() => setCriando(false)} />}
    {editando && <FornecedorFormModal fornecedor={editando} onClose={() => setEditando(null)} />}
    {desativando && <DesativarFornecedor fornecedor={desativando} onClose={() => setDesativando(null)} />}
  </AdminPageShell>
}

export function DesativarFornecedor({ fornecedor, onClose }: { fornecedor: Fornecedor; onClose: () => void }) {
  const desativar = useDesativarFornecedor()
  async function confirmar() {
    try {
      await desativar.mutateAsync(fornecedor.id)
      toast.success(`Fornecedor "${nomeDoFornecedor(fornecedor)}" desativado.`)
      onClose()
    } catch (error) {
      toast.error(fornecedorErrorMessage(error, 'Não foi possível desativar o fornecedor.'))
    }
  }
  return <Modal title="Desativar fornecedor" description={`Desativar "${nomeDoFornecedor(fornecedor)}"? Ele some das escolhas novas. Nada é apagado: orçamentos, notas e o histórico continuam ligados a ele.`} onClose={onClose} busy={desativar.isPending}>
    <div className="flex justify-end gap-2"><button type="button" disabled={desativar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={desativar.isPending} onClick={() => void confirmar()} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:opacity-50">{desativar.isPending ? 'Desativando…' : 'Desativar fornecedor'}</button></div>
  </Modal>
}
