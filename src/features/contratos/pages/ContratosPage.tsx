import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, FileText, Pencil, Search } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useHospitals } from '@/features/assets/api/assets'
import { useFornecedoresPage } from '@/features/fornecedores/api/fornecedores'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { contratoErrorMessage, dataBr, situacaoContratoLabel, situacaoTone, SITUACOES_CONTRATO, TIPOS_CONTRATO, tipoContratoLabel, useContratosPage, useEncerrarContrato, type Contrato } from '../api/contratos'
import { ContratoFormModal } from '../components/ContratoFormModal'

const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'

/** Story 38.1: Configurações > Cadastros > Contratos de manutenção (só o Admin do Cliente). */
export function ContratosPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tipo, setTipo] = useState('')
  const [situacao, setSituacao] = useState(params.get('situacao') ?? '')
  const [hospitalId, setHospitalId] = useState(params.get('hospitalId') ?? '')
  const [fornecedorId, setFornecedorId] = useState('')
  const [criando, setCriando] = useState(false)
  const [editando, setEditando] = useState<Contrato | null>(null)
  const pagination = usePaginationParams()
  const hospitais = useHospitals()
  const fornecedores = useFornecedoresPage({}, { pagina: 0, tamanho: 200 })
  const lista = useContratosPage({ tipo, situacao, hospitalId, fornecedorId }, pagination.apiParams)
  usePageClamp(pagination, lista.data?.total, !lista.isPlaceholderData)
  const temFiltro = Boolean(tipo || situacao || hospitalId || fornecedorId)
  const abrir = (c: Contrato) => navigate(`/settings/cadastros/contratos/${c.id}`)
  const mudar = (set: (v: string) => void) => (v: string) => { set(v); pagination.resetPage() }

  const columns: DataColumn<Contrato>[] = [
    { key: 'identificacao', header: 'Contrato', essential: true, cell: (c) => <span className="block min-w-0"><span className="block truncate text-sm font-medium text-text-primary">{c.identificacao}</span><span className="block truncate text-[11px] text-text-muted">{c.hospitalNome ?? '—'}</span></span> },
    { key: 'tipo', header: 'Tipo', hideBelow: 'md', cell: (c) => <span className="text-text-secondary">{tipoContratoLabel(c.tipo)}</span> },
    { key: 'fornecedor', header: 'Fornecedor', hideBelow: 'lg', cell: (c) => <span className="text-text-secondary">{c.fornecedorNome ?? '—'}</span> },
    { key: 'vigencia', header: 'Vigência', hideBelow: 'sm', cell: (c) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{dataBr(c.vigenciaInicio)} a {dataBr(c.vigenciaFim)}</span> },
    { key: 'situacao', header: 'Situação', cell: (c) => <StatusBadge tone={situacaoTone(c.situacao)}>{situacaoContratoLabel(c.situacao)}</StatusBadge> },
  ]

  return <AdminPageShell help="configuracoes" sideNav={<SettingsNav />} title="Contratos de manutenção" subtitle="O que está coberto, por quem e até quando" action={<PageAction onClick={() => setCriando(true)} collapseLabelOnMobile>Novo contrato</PageAction>}>
    <FilterBar label="Filtros de contratos" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por tipo</span><Select size="sm" aria-label="Filtrar por tipo" value={tipo} onChange={mudar(setTipo)} options={[{ value: '', label: 'Todos os tipos' }, ...TIPOS_CONTRATO.map((t) => ({ value: t.value, label: t.label.split(' (')[0] }))]} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={situacao} onChange={mudar(setSituacao)} options={[{ value: '', label: 'Todas as situações' }, ...SITUACOES_CONTRATO]} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por hospital</span><Select size="sm" aria-label="Filtrar por hospital" value={hospitalId} onChange={mudar(setHospitalId)} options={[{ value: '', label: 'Todos os hospitais' }, ...(hospitais.data ?? []).map((h) => ({ value: h.id, label: h.nome }))]} /></label>
      <label className="relative min-w-0"><span className="sr-only">Filtrar por fornecedor</span><Search aria-hidden="true" size={14} className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-text-muted" /><Select size="sm" aria-label="Filtrar por fornecedor" className="pl-6" value={fornecedorId} onChange={mudar(setFornecedorId)} options={[{ value: '', label: 'Todos os fornecedores' }, ...(fornecedores.data?.items ?? []).map((f) => ({ value: f.id, label: f.nomeFantasia || f.razaoSocial }))]} /></label>
    </FilterBar>
    <DataTable
      label="Contratos de manutenção"
      columns={columns}
      rows={lista.data?.items ?? []}
      getRowId={(c) => c.id}
      rowLabel={(c) => c.identificacao}
      onRowClick={abrir}
      rowActions={(c) => [
        { label: 'Abrir contrato', icon: <Eye size={14} />, onSelect: () => abrir(c) },
        ...(c.situacao !== 'encerrado' ? [{ label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setEditando(c) }] : []),
      ]}
      mobileCard={(c) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 break-words font-semibold text-text-primary">{c.identificacao}</span><StatusBadge tone={situacaoTone(c.situacao)}>{situacaoContratoLabel(c.situacao)}</StatusBadge></p>
        <p className="mt-0.5 text-text-muted">{[c.hospitalNome, c.fornecedorNome].filter(Boolean).join(' · ')}</p>
        <p className="mt-0.5 tabular-nums text-text-muted">{dataBr(c.vigenciaInicio)} a {dataBr(c.vigenciaFim)}</p>
      </>}
      isLoading={lista.isLoading}
      loadingLabel="Carregando contratos"
      pagination={{ page: pagination.page, size: pagination.size, total: lista.data?.total ?? 0, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
      minWidth="720px"
      error={lista.isError ? { message: 'Não foi possível carregar os contratos.', onRetry: () => void lista.refetch() } : null}
      empty={{
        icon: <FileText />,
        title: temFiltro ? 'Nenhum contrato encontrado' : 'Nenhum contrato cadastrado',
        description: temFiltro ? 'Ajuste os filtros para ver outros contratos.' : 'Cadastre os contratos de manutenção para saber o que está coberto, por quem e até quando.',
        action: temFiltro ? <button type="button" onClick={() => { setTipo(''); setSituacao(''); setHospitalId(''); setFornecedorId('') }} className="text-xs font-semibold text-primary underline">Limpar filtros</button> : <PageAction onClick={() => setCriando(true)} fullWidthMobile>Cadastrar contrato</PageAction>,
      }}
    />
    {criando && <ContratoFormModal hospitalInicial={hospitalId || undefined} onClose={() => setCriando(false)} onSaved={(c) => navigate(`/settings/cadastros/contratos/${c.id}`)} />}
    {editando && <ContratoFormModal contrato={editando} onClose={() => setEditando(null)} />}
  </AdminPageShell>
}

export function EncerrarContrato({ contrato, onClose }: { contrato: Contrato; onClose: () => void }) {
  const encerrar = useEncerrarContrato()
  async function confirmar() {
    try {
      await encerrar.mutateAsync(contrato.id)
      toast.success(`Contrato "${contrato.identificacao}" encerrado.`)
      onClose()
    } catch (error) {
      toast.error(contratoErrorMessage(error, 'Não foi possível encerrar o contrato.'))
    }
  }
  return <Modal title="Encerrar contrato" description={`Encerrar "${contrato.identificacao}"? Ele deixa de cobrir os equipamentos. Nada é apagado: o contrato, a cobertura e o histórico continuam consultáveis.`} onClose={onClose} busy={encerrar.isPending}>
    <div className="flex justify-end gap-2"><button type="button" disabled={encerrar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={encerrar.isPending} onClick={() => void confirmar()} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:opacity-50">{encerrar.isPending ? 'Encerrando…' : 'Encerrar contrato'}</button></div>
  </Modal>
}
