import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Boxes, Eye, Pencil, Search, ShoppingCart } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar, filterInputClass } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { abaixoDoMinimo, caminhoDoLocal, CATEGORIA_LABEL, estoqueKey, formatQtd, MODO_LABEL, saldoTotalPorItem, textosAlertaItem, useAlertasEstoque, useLocaisEstoque, useSaldosEstoque } from '../api/estoque'
import { AlertaItemIcon } from '../components/AlertaItemIcon'
import { EstoqueNav } from '../components/EstoqueNav'
import { useEhAdminEstoque } from '../components/estoque-ui'
import { ItemForm } from '../components/ItemForm'
import { PedirCompraModal } from '@/features/compras/components/RequisicaoFormModal'
import { EntradaModal, TransferenciaModal } from '../components/MovimentoModals'
import { RetiradaModal } from '../components/RetiradaModals'
import type { CategoriaItem, ItemEstoque } from '../types'
import { Pagination } from '@/components/ui/Pagination'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useListaServidor } from '@/hooks/useListaServidor'

const textoDoItem = (i: ItemEstoque) => `${i.nome} ${i.codigoInterno ?? ''} ${i.fabricante ?? ''} ${i.modelo ?? ''}`
const situacoes = [{ value: 'ativos', label: 'Ativos' }, { value: 'inativos', label: 'Inativos' }, { value: '', label: 'Todos' }]

export function EstoqueItensPage() {
  const navigate = useNavigate()
  const isAdmin = useEhAdminEstoque()
  // Story 36.2: a visão geral leva para cá já filtrada (?localId=... e ?abaixoDoMinimo=true).
  const [params] = useSearchParams()
  const [categoria, setCategoria] = useState('')
  const [localId, setLocalId] = useState(params.get('localId') ?? '')
  const [situacao, setSituacao] = useState('ativos')
  const [soAbaixo, setSoAbaixo] = useState(params.get('abaixoDoMinimo') === 'true')
  const [busca, setBusca] = useState('')
  const [criando, setCriando] = useState(false)
  const [editando, setEditando] = useState<ItemEstoque | null>(null)
  const [entrada, setEntrada] = useState<ItemEstoque | 'nova' | null>(null)
  const [transferindo, setTransferindo] = useState<ItemEstoque | 'nova' | null>(null)
  const [retirando, setRetirando] = useState(false)
  const [pedindo, setPedindo] = useState<string | null>(null)
  const pagination = usePaginationParams()
  // Busca e página no servidor (q, pagina, tamanho); com backend antigo a tela filtra e pagina aqui, como antes.
  const itens = useListaServidor<ItemEstoque>({
    queryKey: [...estoqueKey, 'itens-pagina'],
    path: '/estoque/itens',
    params: { categoria: categoria || undefined, localId: localId || undefined, abaixoDoMinimo: soAbaixo ? true : undefined, ativo: situacao === 'ativos' ? true : situacao === 'inativos' ? false : undefined },
    busca,
    page: pagination.page,
    size: pagination.size,
    textoDe: textoDoItem,
  })
  usePageClamp(pagination, itens.total, itens.pronto)
  const locais = useLocaisEstoque()
  const saldos = useSaldosEstoque(localId ? { localId } : {})
  // Detalhe dos lotes no tooltip (os alertas são só do Admin; o técnico vê o sinal do servidor).
  const alertas = useAlertasEstoque(isAdmin)
  const avisoDe = (i: ItemEstoque, saldo: number) => {
    const abaixo = Boolean(i.abaixoDoMinimo ?? (!localId && abaixoDoMinimo(i, saldo)))
    const linhas = textosAlertaItem(i, saldo, abaixo, alertas.data ?? [])
    return <AlertaItemIcon linhas={linhas} temLote={linhas.length > (abaixo ? 1 : 0)} />
  }
  const mapaLocais = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const totais = useMemo(() => saldoTotalPorItem(saldos.data ?? []), [saldos.data])
  const linhas = itens.itens
  const filtrando = Boolean(categoria || localId || soAbaixo || busca || situacao !== 'ativos')
  const voltaAPrimeira = <V,>(definir: (valor: V) => void) => (valor: V) => { definir(valor); pagination.resetPage() }
  const limpar = () => { setCategoria(''); setLocalId(''); setSoAbaixo(false); setBusca(''); setSituacao('ativos'); pagination.resetPage() }

  const columns: DataColumn<ItemEstoque>[] = [
    { key: 'nome', header: 'Item', essential: true, cell: (i) => <span className="block min-w-0"><span className="block truncate text-sm font-medium text-text-primary">{i.nome}</span><span className="block truncate text-[11px] text-text-muted">{[i.codigoInterno, i.fabricante, i.modelo].filter(Boolean).join(' · ') || 'Sem código'}</span></span> },
    { key: 'categoria', header: 'Categoria', hideBelow: 'md', cell: (i) => <span className="text-text-secondary">{CATEGORIA_LABEL[i.categoria] ?? i.categoria}</span> },
    { key: 'controle', header: 'Controle', hideBelow: 'lg', cell: (i) => <span className="text-text-secondary">{MODO_LABEL[i.modoControle] ?? i.modoControle}</span> },
    { key: 'saldo', header: localId ? 'Saldo no local' : 'Saldo', align: 'right', cell: (i) => {
      const saldo = totais.get(i.id) ?? 0
      return <span className="inline-flex items-center justify-end gap-1.5"><span className={`whitespace-nowrap tabular-nums font-medium ${saldo < 0 ? 'text-danger' : 'text-text-primary'}`}>{formatQtd(saldo)} {i.unidade}</span>{avisoDe(i, saldo)}</span>
    } },
    { key: 'minimo', header: 'Mínimo', align: 'right', hideBelow: 'md', cell: (i) => <span className="tabular-nums text-text-secondary">{i.estoqueMinimo === null ? '—' : `${formatQtd(i.estoqueMinimo)} ${i.unidade}`}</span> },
    { key: 'situacao', header: 'Situação', hideBelow: 'sm', cell: (i) => <StatusBadge tone={i.ativo ? 'success' : 'neutral'}>{i.ativo ? 'Ativo' : 'Inativo'}</StatusBadge> },
  ]

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Estoque" subtitle="Peças, insumos, ferramentas e equipamentos reserva" action={isAdmin ? <PageAction onClick={() => setCriando(true)} collapseLabelOnMobile>Novo item</PageAction> : null}>
    <div className="mb-4 flex flex-wrap gap-2">
      <button type="button" onClick={() => setRetirando(true)} className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface"><ArrowUpFromLine size={14} aria-hidden="true" />Nova retirada</button>
      {isAdmin ? <button type="button" onClick={() => setEntrada('nova')} className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface"><ArrowDownToLine size={14} aria-hidden="true" />Nova entrada</button> : null}
      <button type="button" onClick={() => setTransferindo('nova')} className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface"><ArrowLeftRight size={14} aria-hidden="true" />Transferir</button>
    </div>
    <FilterBar label="Filtros de itens" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por categoria</span><Select size="sm" aria-label="Filtrar por categoria" value={categoria} onChange={voltaAPrimeira(setCategoria)} options={[{ value: '', label: 'Todas as categorias' }, ...(Object.keys(CATEGORIA_LABEL) as CategoriaItem[]).map((value) => ({ value, label: CATEGORIA_LABEL[value] }))]} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por local</span><Select size="sm" aria-label="Filtrar por local" value={localId} onChange={voltaAPrimeira(setLocalId)} options={[{ value: '', label: 'Todos os locais' }, ...(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapaLocais) }))]} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={situacao} onChange={voltaAPrimeira(setSituacao)} options={situacoes} /></label>
      <Checkbox label="Abaixo do mínimo" checked={soAbaixo} onCheckedChange={voltaAPrimeira(setSoAbaixo)} containerClassName="h-9 justify-center rounded-md border border-border bg-bg px-3 text-xs text-text-primary" />
      <label className="relative min-w-0 sm:col-span-2"><span className="sr-only">Buscar item</span><Search aria-hidden="true" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" /><input aria-label="Buscar item" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); pagination.resetPage() }} placeholder="Nome, código, fabricante ou modelo" className={`${filterInputClass} pl-8`} /></label>
    </FilterBar>

    <DataTable
      label="Itens do estoque"
      columns={columns}
      rows={linhas}
      getRowId={(i) => i.id}
      rowLabel={(i) => i.nome}
      onRowClick={(i) => navigate(`/estoque/itens/${i.id}`)}
      rowActions={(i) => [
        { label: 'Ver detalhes', icon: <Eye size={14} />, to: `/estoque/itens/${i.id}` },
        ...(isAdmin ? [{ label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setEditando(i) }] : []),
        ...(isAdmin && i.ativo ? [{ label: 'Nova entrada', icon: <ArrowDownToLine size={14} />, onSelect: () => setEntrada(i) }] : []),
        ...(i.ativo ? [{ label: 'Transferir', icon: <ArrowLeftRight size={14} />, onSelect: () => setTransferindo(i) }] : []),
        ...(i.ativo && Boolean(i.abaixoDoMinimo ?? (!localId && abaixoDoMinimo(i, totais.get(i.id) ?? 0))) ? [{ label: 'Pedir compra', icon: <ShoppingCart size={14} />, onSelect: () => setPedindo(i.id) }] : []),
      ]}
      mobileCard={(i) => {
        const saldo = totais.get(i.id) ?? 0
        return <div className="flex items-start justify-between gap-3">
          <span className="min-w-0"><span className="block font-semibold text-text-primary">{i.nome}</span><span className="block text-[11px] text-text-muted">{[i.codigoInterno, CATEGORIA_LABEL[i.categoria]].filter(Boolean).join(' · ')}</span></span>
          <span className="flex shrink-0 items-center gap-1.5"><span className={`whitespace-nowrap tabular-nums font-semibold ${saldo < 0 ? 'text-danger' : 'text-text-primary'}`}>{formatQtd(saldo)} {i.unidade}</span>{avisoDe(i, saldo)}</span>
        </div>
      }}
      isLoading={itens.isLoading}
      loadingLabel="Carregando itens"
      minWidth="760px"
      error={itens.isError ? { message: 'Não foi possível carregar os itens do estoque.', onRetry: () => void itens.refetch() } : null}
      empty={{
        icon: <Boxes />,
        title: filtrando ? 'Nenhum item encontrado' : 'Nenhum item cadastrado',
        description: filtrando ? 'Ajuste os filtros ou a busca para ver outros itens.' : 'Cadastre os itens que a equipe guarda: peças, insumos, ferramentas e equipamentos reserva.',
        action: filtrando ? <button type="button" onClick={limpar} className="text-xs font-semibold text-primary underline">Limpar filtros</button> : isAdmin ? <PageAction onClick={() => setCriando(true)} fullWidthMobile>Cadastrar item</PageAction> : undefined,
      }}
    />
    <Pagination className="border-t border-border" page={pagination.page} size={pagination.size} total={itens.total} onPageChange={pagination.setPage} onSizeChange={pagination.setSize} />
    {saldos.isError ? <p role="alert" className="mt-3 text-xs text-text-muted">Não foi possível carregar os saldos.</p> : null}

    {criando && <ItemForm onClose={() => setCriando(false)} />}
    {editando && <ItemForm item={editando} onClose={() => setEditando(null)} />}
    {entrada && <EntradaModal item={entrada === 'nova' ? undefined : entrada} onClose={() => setEntrada(null)} />}
    {retirando && <RetiradaModal onClose={() => setRetirando(false)} />}
    {pedindo && <PedirCompraModal itemIds={[pedindo]} onClose={() => setPedindo(null)} onSaved={(r) => navigate(`/estoque/requisicoes/${r.id}`)} />}
    {transferindo && <TransferenciaModal item={transferindo === 'nova' ? undefined : transferindo} onClose={() => setTransferindo(null)} />}
  </AdminPageShell>
}
