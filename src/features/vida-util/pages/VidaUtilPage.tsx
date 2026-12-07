import { useState } from 'react'
import { Clock3, History, Pencil, Power, PowerOff, Search, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar, filterInputClass } from '@/components/ui/FilterBar'
import { Modal } from '@/components/ui/Modal'
import { useMediaQuery } from '@/components/ui/useIsMobile'
import { Select } from '@/components/ui/Select'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useServerSearch } from '@/hooks/useServerSearch'
import { fonteLabel, NIVEIS, nivelLabel, nivelLabels, rotuloDaReferencia, useAtivarReferencia, useReferenciasPage, vidaUtilErrorMessage, type ReferenciaVidaUtil } from '../api/vida-util'
import { ImportarReferenciasModal } from '../components/ImportarReferenciasModal'
import { ReferenciaFormModal } from '../components/ReferenciaFormModal'
import { ReferenciaHistoricoModal } from '../components/ReferenciaHistoricoModal'

const situacoes = [{ value: 'ativas', label: 'Ativas' }, { value: 'inativas', label: 'Desativadas' }, { value: '', label: 'Todas' }]
const niveis = [{ value: '', label: 'Todos os tipos' }, ...NIVEIS.map((n) => ({ value: n, label: nivelLabels[n] }))]
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const anosTexto = (n: number) => `${n} ${n === 1 ? 'ano' : 'anos'}`

/** Story 32.7: Configurações > Regras do cliente > Vida útil por marca e modelo (só o Admin do Cliente). */
export function VidaUtilPage() {
  const [situacao, setSituacao] = useState('ativas')
  const [nivel, setNivel] = useState('')
  const [criando, setCriando] = useState(false)
  const [importando, setImportando] = useState(false)
  const [editando, setEditando] = useState<ReferenciaVidaUtil | null>(null)
  const [historico, setHistorico] = useState<ReferenciaVidaUtil | null>(null)
  const [desativando, setDesativando] = useState<ReferenciaVidaUtil | null>(null)
  const ativar = useAtivarReferencia()
  const pagination = usePaginationParams()
  const search = useServerSearch(pagination)
  const lista = useReferenciasPage({ q: search.term, nivel: nivel || undefined, ativo: situacao === 'ativas' ? true : situacao === 'inativas' ? false : undefined }, pagination.apiParams)
  usePageClamp(pagination, lista.data?.total, !lista.isPlaceholderData)
  // abaixo desta largura os dois botões no cabeçalho cortam o título
  const semEspaco = useMediaQuery('(max-width: 1439px)')
  const temFiltro = Boolean(search.term || nivel || situacao !== 'ativas')

  async function reativar(r: ReferenciaVidaUtil) {
    try {
      await ativar.mutateAsync({ id: r.id, ativo: true })
      toast.success('Referência reativada.')
    } catch (error) {
      toast.error(vidaUtilErrorMessage(error, 'Não foi possível reativar a referência.'))
    }
  }

  const columns: DataColumn<ReferenciaVidaUtil>[] = [
    { key: 'referencia', header: 'Referência', essential: true, cell: (r) => <span className="block min-w-0"><span className="block truncate text-sm font-medium text-text-primary">{rotuloDaReferencia(r)}</span><span className="block truncate text-[11px] text-text-muted">{nivelLabel(r.nivel)}</span></span> },
    { key: 'anos', header: 'Vida útil', cell: (r) => <span className="whitespace-nowrap tabular-nums text-text-primary">{anosTexto(r.anos)}</span> },
    { key: 'fonte', header: 'Fonte', hideBelow: 'md', cell: (r) => <span className="text-text-secondary">{fonteLabel(r.fonte)}</span> },
    { key: 'observacao', header: 'Observação', hideBelow: 'lg', cell: (r) => <span className="line-clamp-2 text-text-secondary">{r.observacao || '—'}</span> },
    { key: 'situacao', header: 'Situação', hideBelow: 'sm', cell: (r) => <StatusBadge tone={r.ativo ? 'success' : 'neutral'}>{r.ativo ? 'Ativa' : 'Desativada'}</StatusBadge> },
  ]

  // Sem espaço no cabeçalho, as duas ações descem para o corpo da página.
  const acoes = <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => setImportando(true)} className={`${secondaryButton} inline-flex items-center justify-center gap-1.5 max-sm:flex-1`}><Upload size={14} aria-hidden="true" />Importar planilha</button><PageAction onClick={() => setCriando(true)} className="max-sm:flex-1">Nova referência</PageAction></div>

  return <AdminPageShell help="configuracoes" sideNav={<SettingsNav />} tituloEmDuasLinhas title="Vida útil por marca e modelo" subtitle="Referências que a depreciação usa quando o equipamento não tem a vida útil informada"
    action={semEspaco ? undefined : acoes}>
    {semEspaco ? <div className="mb-4">{acoes}</div> : null}
    <p className="mb-4 max-w-3xl text-xs leading-5 text-text-secondary">Ordem usada no cálculo: a vida útil informada no próprio equipamento, a de marca e modelo, a de marca e categoria, a da categoria e, por fim, o padrão de 10 anos. Quem decide é sempre o administrador: o sistema não sugere valores.</p>
    <FilterBar label="Filtros de referências" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por tipo</span><Select size="sm" aria-label="Filtrar por tipo" value={nivel} onChange={(next) => { setNivel(next); pagination.resetPage() }} options={niveis} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={situacao} onChange={(next) => { setSituacao(next); pagination.resetPage() }} options={situacoes} /></label>
      <label className="relative min-w-0"><span className="sr-only">Buscar referência</span><Search aria-hidden="true" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" /><input aria-label="Buscar referência" type="search" placeholder="Buscar referência" value={search.input} onChange={(event) => search.setInput(event.target.value)} className={`${filterInputClass} pl-8`} /></label>
    </FilterBar>
    <DataTable
      label="Referências de vida útil"
      columns={columns}
      rows={lista.data?.items ?? []}
      getRowId={(r) => r.id}
      rowLabel={(r) => rotuloDaReferencia(r)}
      onRowClick={(r) => setEditando(r)}
      rowActions={(r) => [
        { label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setEditando(r) },
        { label: 'Histórico', icon: <History size={14} />, onSelect: () => setHistorico(r) },
        r.ativo ? { label: 'Desativar', icon: <PowerOff size={14} />, destructive: true, onSelect: () => setDesativando(r) } : { label: 'Reativar', icon: <Power size={14} />, onSelect: () => void reativar(r) },
      ]}
      mobileCard={(r) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 break-words font-semibold text-text-primary">{rotuloDaReferencia(r)}</span><StatusBadge tone={r.ativo ? 'success' : 'neutral'}>{r.ativo ? 'Ativa' : 'Desativada'}</StatusBadge></p>
        <p className="mt-0.5 text-text-muted">{[nivelLabel(r.nivel), anosTexto(r.anos), fonteLabel(r.fonte)].join(' · ')}</p>
      </>}
      isLoading={lista.isLoading}
      loadingLabel="Carregando referências"
      pagination={{ page: pagination.page, size: pagination.size, total: lista.data?.total ?? 0, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
      minWidth="640px"
      error={lista.isError ? { message: 'Não foi possível carregar as referências.', onRetry: () => void lista.refetch() } : null}
      empty={{
        icon: <Clock3 />,
        title: temFiltro ? 'Nenhuma referência encontrada' : 'Nenhuma referência cadastrada',
        description: temFiltro ? 'Ajuste a busca ou os filtros para ver outras referências.' : 'Sem referências, a depreciação usa a vida útil informada no equipamento ou o padrão de 10 anos. Cadastre por marca e modelo, marca e categoria ou categoria, uma a uma ou por planilha.',
        action: temFiltro ? <button type="button" onClick={() => { setSituacao('ativas'); setNivel(''); search.clear(); pagination.setFilters({ q: undefined }) }} className="text-xs font-semibold text-primary underline">Limpar filtros</button> : <PageAction onClick={() => setCriando(true)} fullWidthMobile>Cadastrar referência</PageAction>,
      }}
    />
    {criando && <ReferenciaFormModal onClose={() => setCriando(false)} />}
    {editando && <ReferenciaFormModal referencia={editando} onClose={() => setEditando(null)} />}
    {importando && <ImportarReferenciasModal onClose={() => setImportando(false)} />}
    {historico && <ReferenciaHistoricoModal referencia={historico} onClose={() => setHistorico(null)} />}
    {desativando && <DesativarReferencia referencia={desativando} onClose={() => setDesativando(null)} />}
  </AdminPageShell>
}

function DesativarReferencia({ referencia, onClose }: { referencia: ReferenciaVidaUtil; onClose: () => void }) {
  const ativar = useAtivarReferencia()
  async function confirmar() {
    try {
      await ativar.mutateAsync({ id: referencia.id, ativo: false })
      toast.success('Referência desativada.')
      onClose()
    } catch (error) {
      toast.error(vidaUtilErrorMessage(error, 'Não foi possível desativar a referência.'))
    }
  }
  return <Modal title="Desativar referência" description={`Desativar "${rotuloDaReferencia(referencia)}"? Ela deixa de valer no cálculo e os equipamentos passam para a próxima referência da ordem. Nada é apagado e dá para reativar.`} onClose={onClose} busy={ativar.isPending}>
    <div className="flex justify-end gap-2"><button type="button" disabled={ativar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={ativar.isPending} onClick={() => void confirmar()} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:opacity-50">{ativar.isPending ? 'Desativando…' : 'Desativar referência'}</button></div>
  </Modal>
}
