import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ClipboardList, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Pagination } from '@/components/ui/Pagination'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useListaServidor } from '@/hooks/useListaServidor'
import { caminhoDoLocal, estoqueKey, getEstoqueErrorMessage, STATUS_CONTAGEM_LABEL, TOM_CONTAGEM, useAbrirContagem, useLocaisEstoque } from '../api/estoque'
import { EstoqueNav } from '../components/EstoqueNav'
import { inputClass, primaryButton, secondaryButton, useEhAdminEstoque } from '../components/estoque-ui'
import type { Contagem, StatusContagem } from '../types'

const semTexto = () => ''
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })


/** Story 30.7: contagens de inventário por local (o Admin abre, fecha e aprova; os técnicos contam, também pelo app). */
export function EstoqueContagensPage() {
  const isAdmin = useEhAdminEstoque()
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  // Story 36.2: a ação rápida da visão geral abre a janela de nova contagem (?nova=1).
  const [params] = useSearchParams()
  const [abrindo, setAbrindo] = useState(isAdmin && params.get('nova') === '1')
  const pagination = usePaginationParams()
  // Página no servidor (pagina, tamanho); com backend antigo a tela pagina aqui mesmo, como a lista já vinha inteira.
  const contagens = useListaServidor<Contagem>({ queryKey: [...estoqueKey, 'contagens-pagina'], path: '/estoque/contagens', params: { status: status || undefined }, page: pagination.page, size: pagination.size, textoDe: semTexto })
  usePageClamp(pagination, contagens.total, contagens.pronto)
  const locais = useLocaisEstoque()
  const mapa = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])

  const columns: DataColumn<Contagem>[] = [
    { key: 'local', header: 'Local', essential: true, cell: (c) => <span className="text-sm font-medium text-text-primary">{caminhoDoLocal(c.localId, mapa)}</span> },
    { key: 'status', header: 'Situação', cell: (c) => <StatusBadge tone={TOM_CONTAGEM[c.status] ?? 'neutral'}>{STATUS_CONTAGEM_LABEL[c.status] ?? c.status}</StatusBadge> },
    { key: 'aberta', header: 'Aberta em', hideBelow: 'sm', cell: (c) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{dataHora.format(new Date(c.abertaEm))}</span> },
    { key: 'obs', header: 'Observação', hideBelow: 'lg', cell: (c) => <span className="text-xs text-text-muted">{c.observacao || '—'}</span> },
  ]

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Contagens de inventário" subtitle="Contar o que está na prateleira e acertar as diferenças" action={isAdmin ? <PageAction onClick={() => setAbrindo(true)} collapseLabelOnMobile>Nova contagem</PageAction> : null}>
    <FilterBar label="Filtros de contagens" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={status} onChange={(valor) => { setStatus(valor); pagination.resetPage() }} options={[{ value: '', label: 'Todas as situações' }, ...(Object.keys(STATUS_CONTAGEM_LABEL) as StatusContagem[]).map((s) => ({ value: s, label: STATUS_CONTAGEM_LABEL[s] }))]} /></label>
    </FilterBar>
    <DataTable
      label="Contagens de inventário"
      columns={columns}
      rows={contagens.itens}
      getRowId={(c) => c.id}
      rowLabel={(c) => caminhoDoLocal(c.localId, mapa)}
      onRowClick={(c) => navigate(`/estoque/contagens/${c.id}`)}
      rowActions={(c) => [{ label: 'Abrir contagem', icon: <Eye size={14} />, to: `/estoque/contagens/${c.id}` }]}
      mobileCard={(c) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{caminhoDoLocal(c.localId, mapa)}</span><StatusBadge tone={TOM_CONTAGEM[c.status] ?? 'neutral'}>{STATUS_CONTAGEM_LABEL[c.status] ?? c.status}</StatusBadge></p>
        <p className="mt-0.5 text-text-muted">Aberta em {dataHora.format(new Date(c.abertaEm))}{c.observacao ? ` · ${c.observacao}` : ''}</p>
      </>}
      isLoading={contagens.isLoading}
      loadingLabel="Carregando contagens"
      minWidth="560px"
      error={contagens.isError ? { message: 'Não foi possível carregar as contagens.', onRetry: () => void contagens.refetch() } : null}
      empty={{ icon: <ClipboardList />, title: 'Nenhuma contagem', description: 'Abra a contagem de um local para conferir o saldo do sistema com o que está na prateleira.', action: isAdmin ? <PageAction onClick={() => setAbrindo(true)} fullWidthMobile>Abrir contagem</PageAction> : undefined }}
    />
    <Pagination className="border-t border-border" page={pagination.page} size={pagination.size} total={contagens.total} onPageChange={pagination.setPage} onSizeChange={pagination.setSize} />
    {abrindo && <AbrirContagemModal onClose={() => setAbrindo(false)} onAberta={(c) => navigate(`/estoque/contagens/${c.id}`)} />}
  </AdminPageShell>
}

function AbrirContagemModal({ onClose, onAberta }: { onClose: () => void; onAberta: (c: Contagem) => void }) {
  const locais = useLocaisEstoque(true)
  const abrir = useAbrirContagem()
  const [localId, setLocalId] = useState('')
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState('')
  const mapa = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  async function salvar() {
    setErro('')
    if (!localId) { setErro('Escolha o local.'); return }
    try {
      const c = await abrir.mutateAsync({ localId, observacao: observacao.trim() || null })
      toast.success('Contagem aberta.')
      onClose()
      onAberta(c)
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível abrir a contagem.')
      setErro(message)
      toast.error(message)
    }
  }
  return <Modal title="Nova contagem" description="Durante a contagem, as movimentações do local continuam permitidas e entram na comparação pela data e hora." onClose={onClose} busy={abrir.isPending}>
    <div className="space-y-4">
      <Field label="Local"><Select aria-label="Local" value={localId} onChange={setLocalId} placeholder="Selecione o local" options={(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapa) }))} /></Field>
      <Field label="Observação (opcional)"><input className={inputClass} value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: inventário trimestral" /></Field>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={abrir.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={abrir.isPending} onClick={() => void salvar()} className={primaryButton}>{abrir.isPending ? 'Abrindo…' : 'Abrir contagem'}</button></div>
    </div>
  </Modal>
}
