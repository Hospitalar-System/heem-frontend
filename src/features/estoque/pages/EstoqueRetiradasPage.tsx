import { useSearchParams } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { PackageMinus, Undo2 } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { AvisoDeLocal } from '../components/AvisoDeLocal'
import { Pagination } from '@/components/ui/Pagination'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useListaServidor } from '@/hooks/useListaServidor'
import { caminhoDoLocal, estoqueKey, formatQtd, useItensEstoque, useLocaisEstoque } from '../api/estoque'
import { EstoqueNav } from '../components/EstoqueNav'
import { useEhAdminEstoque } from '../components/estoque-ui'
import { DevolucaoModal, RetiradaModal } from '../components/RetiradaModals'
import { FinalidadeLink } from '../components/MovimentacoesTabela'
import type { Retirada } from '../types'

const semTexto = () => ''
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/** Story 30.4: retiradas e o que está com cada técnico até a devolução. Admin vê todas; o técnico, as dele e as do escopo. */
export function EstoqueRetiradasPage() {
  const isAdmin = useEhAdminEstoque()
  const [soPendentes, setSoPendentes] = useState(true)
  const [tecnicoId, setTecnicoId] = useState('')
  const [nova, setNova] = useState(false)
  const [devolvendo, setDevolvendo] = useState<Retirada | null>(null)
  const [params] = useSearchParams()
  const localId = params.get('localId') ?? ''
  const pagination = usePaginationParams()
  // Página no servidor (pagina, tamanho); com backend antigo a tela pagina aqui mesmo, como a lista já vinha inteira.
  const retiradas = useListaServidor<Retirada>({ queryKey: [...estoqueKey, 'retiradas-pagina'], path: '/estoque/retiradas', params: { pendentes: soPendentes ? true : undefined, tecnicoId: tecnicoId || undefined, localId: localId || undefined }, page: pagination.page, size: pagination.size, textoDe: semTexto })
  usePageClamp(pagination, retiradas.total, retiradas.pronto)
  const itens = useItensEstoque()
  const locais = useLocaisEstoque()
  const usuarios = useTenantUsers()
  const itemPorId = useMemo(() => new Map((itens.data ?? []).map((i) => [i.id, i])), [itens.data])
  const mapaLocais = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const nomeDe = useMemo(() => new Map((usuarios.data ?? []).map((u) => [u.id, u.nome])), [usuarios.data])
  const tecnicos = (usuarios.data ?? []).filter((u) => u.role === 'tecnico')

  const columns: DataColumn<Retirada>[] = [
    { key: 'quando', header: 'Quando', cell: (r) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{dataHora.format(new Date(r.ocorridoEm))}</span> },
    { key: 'item', header: 'Item', essential: true, cell: (r) => <span className="block min-w-0"><span className="block text-sm font-medium text-text-primary">{itemPorId.get(r.itemId)?.nome ?? 'Item indisponível'}</span><span className="block text-[11px] text-text-muted">{`${formatQtd(r.unidadeId ? 1 : r.quantidade)} ${itemPorId.get(r.itemId)?.unidade ?? 'un'}`} · de {caminhoDoLocal(r.localOrigemId, mapaLocais)}</span></span> },
    { key: 'tecnico', header: 'Com quem', hideBelow: 'md', cell: (r) => <span className="text-text-secondary">{(r.autorId && nomeDe.get(r.autorId)) || 'Técnico'}</span> },
    { key: 'finalidade', header: 'Para quê', hideBelow: 'lg', cell: (r) => <span className="text-text-secondary"><FinalidadeLink m={r} /></span> },
    { key: 'pendente', header: 'Falta devolver', align: 'right', cell: (r) => !r.voltaAoEstoque ? <span className="text-xs text-text-muted">Consumível</span> : Number(r.pendente) > 0 ? <StatusBadge tone="warning">{formatQtd(r.pendente)} {itemPorId.get(r.itemId)?.unidade ?? ''}</StatusBadge> : <StatusBadge tone="success">Devolvida</StatusBadge> },
  ]

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Retiradas" subtitle="O que saiu do estoque, com quem está e para quê" action={<PageAction onClick={() => setNova(true)} collapseLabelOnMobile>Nova retirada</PageAction>}>
    <AvisoDeLocal localId={localId} mapa={mapaLocais} />
    <FilterBar label="Filtros de retiradas" className="mb-4">
      {isAdmin ? <label className="min-w-0"><span className="sr-only">Filtrar por técnico</span><Select size="sm" aria-label="Filtrar por técnico" value={tecnicoId} onChange={(valor) => { setTecnicoId(valor); pagination.resetPage() }} options={[{ value: '', label: 'Todos os técnicos' }, ...tecnicos.map((u) => ({ value: u.id, label: u.nome }))]} /></label> : null}
      <Checkbox label="Só pendentes de devolução" checked={soPendentes} onCheckedChange={(valor) => { setSoPendentes(valor); pagination.resetPage() }} containerClassName="h-9 justify-center whitespace-nowrap rounded-md border border-border bg-bg px-3 text-xs text-text-primary sm:col-span-2" />
    </FilterBar>
    <DataTable
      label="Retiradas do estoque"
      columns={columns}
      rows={retiradas.itens}
      getRowId={(r) => r.id}
      rowLabel={(r) => itemPorId.get(r.itemId)?.nome ?? 'Retirada'}
      rowActions={(r) => r.voltaAoEstoque && Number(r.pendente) > 0 ? [{ label: 'Devolver', icon: <Undo2 size={14} />, onSelect: () => setDevolvendo(r) }] : []}
      mobileCard={(r) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{itemPorId.get(r.itemId)?.nome ?? 'Item'}</span>{columns[4].cell(r)}</p>
        <p className="mt-0.5 text-text-secondary">{`${formatQtd(r.unidadeId ? 1 : r.quantidade)} ${itemPorId.get(r.itemId)?.unidade ?? 'un'}`} · {(r.autorId && nomeDe.get(r.autorId)) || 'Técnico'} · {dataHora.format(new Date(r.ocorridoEm))}</p>
        <p className="mt-0.5 text-text-muted">Para: <FinalidadeLink m={r} /></p>
      </>}
      isLoading={retiradas.isLoading}
      loadingLabel="Carregando retiradas"
      minWidth="720px"
      error={retiradas.isError ? { message: 'Não foi possível carregar as retiradas.', onRetry: () => void retiradas.refetch() } : null}
      empty={{ icon: <PackageMinus />, title: soPendentes ? 'Nada pendente de devolução' : 'Nenhuma retirada', description: soPendentes ? 'Peças provisórias e equipamentos reserva retirados aparecem aqui até voltarem ao estoque.' : 'As retiradas aparecem aqui com quem retirou e para quê.' }}
    />
    <Pagination className="border-t border-border" page={pagination.page} size={pagination.size} total={retiradas.total} onPageChange={pagination.setPage} onSizeChange={pagination.setSize} />
    {nova && <RetiradaModal onClose={() => setNova(false)} />}
    {devolvendo && <DevolucaoModal retirada={devolvendo} item={itemPorId.get(devolvendo.itemId)} onClose={() => setDevolvendo(null)} />}
  </AdminPageShell>
}
