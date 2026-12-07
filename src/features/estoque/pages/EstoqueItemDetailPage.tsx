import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowLeftRight, History, ArrowDownToLine, Pencil, Plus } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import {
  abaixoDoMinimo, caminhoDoLocal, CATEGORIA_LABEL, SITUACAO_UNIDADE_LABEL, descricaoUnidade, formatQtd, MODO_LABEL, useItemEstoque, useLocaisEstoque,
  useLocalizacaoUnidades, useMovimentacoesEstoque, useSaldosEstoque, useUnidadesEstoque,
} from '../api/estoque'
import { secondaryButton, useEhAdminEstoque } from '../components/estoque-ui'
import { ItemForm, UnidadeForm } from '../components/ItemForm'
import { EntradaModal, TransferenciaModal } from '../components/MovimentoModals'
import { MovimentacoesTabela } from '../components/MovimentacoesTabela'
import type { SaldoEstoque, UnidadeEstoque } from '../types'

const acaoClass = 'inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border px-3 text-xs font-semibold text-text-primary hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

export function EstoqueItemDetailPage() {
  const { id = '' } = useParams()
  const isAdmin = useEhAdminEstoque()
  const item = useItemEstoque(id)
  const identificado = item.data?.modoControle === 'identificado'
  const saldos = useSaldosEstoque({ itemId: id })
  const locais = useLocaisEstoque()
  const unidades = useUnidadesEstoque(id, identificado)
  const localizacao = useLocalizacaoUnidades(id, identificado)
  const movimentacoes = useMovimentacoesEstoque({ itemId: id, limite: 50 })
  const [editando, setEditando] = useState(false)
  const [entrada, setEntrada] = useState(false)
  const [transferindo, setTransferindo] = useState(false)
  const [unidadeForm, setUnidadeForm] = useState<UnidadeEstoque | 'nova' | null>(null)
  const mapaLocais = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const onde = useMemo(() => new Map((localizacao.data ?? []).map((l) => [l.unidadeId, l.localId])), [localizacao.data])
  const situacao = useMemo(() => new Map((localizacao.data ?? []).map((l) => [l.unidadeId, l.situacao])), [localizacao.data])
  const comSaldo = (saldos.data ?? []).filter((s) => Number(s.quantidade) !== 0)
  const total = comSaldo.reduce((soma, s) => soma + Number(s.quantidade), 0)

  if (item.isLoading) return <AdminPageShell help="estoque" title="Item do estoque" subtitle="Estoque"><p aria-busy="true" className="text-sm text-text-muted">Carregando item…</p></AdminPageShell>
  if (item.isError || !item.data) return <AdminPageShell help="estoque" title="Item do estoque" subtitle="Estoque"><section role="alert" className="rounded-lg border border-danger/40 bg-surface p-5 text-sm"><p>Não foi possível carregar este item.</p><button type="button" onClick={() => void item.refetch()} className="mt-3 text-primary underline">Tentar novamente</button><Link to="/estoque/itens" className="ml-4 inline-flex items-center gap-2 text-text-secondary underline"><ArrowLeft size={14} />Itens do estoque</Link></section></AdminPageShell>
  const dados = item.data
  const unidade = dados.unidade

  const saldoColumns: DataColumn<SaldoEstoque>[] = [
    { key: 'local', header: 'Local', essential: true, cell: (s) => <span className="text-sm text-text-primary">{caminhoDoLocal(s.localId, mapaLocais)}</span> },
    { key: 'quantidade', header: 'Saldo', align: 'right', cell: (s) => <span className={`tabular-nums font-medium ${Number(s.quantidade) < 0 ? 'text-danger' : 'text-text-primary'}`}>{formatQtd(s.quantidade)} {unidade}</span> },
  ]
  const unidadeColumns: DataColumn<UnidadeEstoque>[] = [
    { key: 'identificacao', header: 'Identificação', essential: true, cell: (u) => <span className="text-sm text-text-primary">{descricaoUnidade(u)}</span> },
    { key: 'local', header: 'Onde está', cell: (u) => { const local = onde.get(u.id); const sit = situacao.get(u.id); return local ? <span className="text-text-secondary">{caminhoDoLocal(local, mapaLocais)}</span> : sit && sit !== 'no_local' ? <StatusBadge tone={sit === 'com_tecnico' ? 'warning' : sit === 'instalada' ? 'info' : 'neutral'}>{SITUACAO_UNIDADE_LABEL[sit]}</StatusBadge> : <StatusBadge tone="neutral">Fora do estoque</StatusBadge> } },
    { key: 'situacao', header: 'Situação', hideBelow: 'sm', cell: (u) => <StatusBadge tone={u.ativo ? 'success' : 'neutral'}>{u.ativo ? 'Ativa' : 'Inativa'}</StatusBadge> },
  ]

  return <AdminPageShell help="estoque" title={dados.nome} subtitle="Item do estoque">
    <div className="mx-auto max-w-6xl space-y-5">
      <Link to="/estoque/itens" className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary hover:text-text-primary"><ArrowLeft size={14} />Itens do estoque</Link>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-xs text-text-muted">{[dados.codigoInterno, CATEGORIA_LABEL[dados.categoria], MODO_LABEL[dados.modoControle]].filter(Boolean).join(' · ')}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5"><h2 className="min-w-0 break-words text-xl font-semibold">{dados.nome}</h2>{!dados.ativo ? <StatusBadge tone="neutral">Inativo</StatusBadge> : null}{abaixoDoMinimo(dados, total) ? <StatusBadge tone="warning">Abaixo do mínimo</StatusBadge> : null}</div>
        </div>
        <div role="group" aria-label="Ações do item" className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          {isAdmin && dados.ativo ? <button type="button" onClick={() => setEntrada(true)} className={acaoClass}><ArrowDownToLine size={14} aria-hidden="true" />Nova entrada</button> : null}
          {dados.ativo ? <button type="button" onClick={() => setTransferindo(true)} className={acaoClass}><ArrowLeftRight size={14} aria-hidden="true" />Transferir</button> : null}
          {isAdmin ? <button type="button" onClick={() => setEditando(true)} className={acaoClass}><Pencil size={14} aria-hidden="true" />Editar</button> : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section aria-label="Dados do item" className="min-w-0 rounded-lg border border-border bg-surface p-5">
          <h3 className="text-sm font-semibold">Dados do item</h3>
          <dl className="mt-3 divide-y divide-border text-sm">
            {([
              ['Saldo total', <span key="t" className="tabular-nums font-semibold">{formatQtd(total)} {unidade}</span>],
              ['Estoque mínimo', dados.estoqueMinimo === null ? '—' : `${formatQtd(dados.estoqueMinimo)} ${unidade}`],
              ['Unidade de medida', unidade],
              ['Fabricante', dados.fabricante ?? '—'],
              ['Modelo', dados.modelo ?? '—'],
              ['Fornecedor habitual', dados.fornecedorHabitual ?? '—'],
              ['Volta ao estoque após o uso', dados.voltaAoEstoque ? 'Sim' : 'Não'],
            ] as const).map(([rotulo, valor]) => <div key={rotulo} className="flex justify-between gap-4 py-2"><dt className="text-text-muted">{rotulo}</dt><dd className="text-right text-text-primary">{valor}</dd></div>)}
          </dl>
        </section>
        <section aria-label="Saldo por local" className="min-w-0">
          <h3 className="mb-2 text-sm font-semibold">Saldo por local</h3>
          <DataTable label="Saldo por local" columns={saldoColumns} rows={comSaldo} getRowId={(s) => s.localId} minWidth="0" mobileCard={(s) => <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 text-text-primary">{caminhoDoLocal(s.localId, mapaLocais)}</span><span className={`whitespace-nowrap tabular-nums font-semibold ${Number(s.quantidade) < 0 ? 'text-danger' : 'text-text-primary'}`}>{formatQtd(s.quantidade)} {unidade}</span></p>} isLoading={saldos.isLoading} loadingLabel="Carregando saldos"
            error={saldos.isError ? { message: 'Não foi possível carregar os saldos.', onRetry: () => void saldos.refetch() } : null}
            empty={{ title: 'Sem saldo em nenhum local', description: isAdmin ? 'Registre uma entrada para colocar o item no estoque.' : 'O item ainda não teve entrada no seu escopo.' }} />
        </section>
      </div>

      {identificado ? <section aria-label="Unidades">
        <div className="mb-2 flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Unidades</h3>{isAdmin ? <button type="button" onClick={() => setUnidadeForm('nova')} className={`${secondaryButton} inline-flex items-center gap-1.5`}><Plus size={14} aria-hidden="true" />Nova unidade</button> : null}</div>
        <DataTable label="Unidades do item" columns={unidadeColumns} rows={unidades.data ?? []} getRowId={(u) => u.id} rowLabel={descricaoUnidade} minWidth="0" mobileCard={(u) => <><p className="font-semibold text-text-primary">{descricaoUnidade(u)}</p><div className="mt-1">{unidadeColumns[1].cell(u)}</div></>} isLoading={unidades.isLoading} loadingLabel="Carregando unidades"
          rowActions={isAdmin ? (u) => [{ label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setUnidadeForm(u) }] : undefined}
          error={unidades.isError ? { message: 'Não foi possível carregar as unidades.', onRetry: () => void unidades.refetch() } : null}
          empty={{ title: 'Nenhuma unidade cadastrada', description: 'Cada unidade tem número de série, patrimônio ou etiqueta. Depois de cadastrada, ela entra no estoque por uma entrada.' }} />
      </section> : null}

      <section aria-label="Movimentações do item">
        <h3 className="mb-2 text-sm font-semibold">Movimentações</h3>
        <MovimentacoesTabela query={movimentacoes} itens={[dados]} locais={mapaLocais} empty={{ icon: <History />, title: 'Nenhuma movimentação ainda', description: 'As entradas e as transferências deste item aparecem aqui.' }} />
      </section>
    </div>
    {editando && <ItemForm item={dados} onClose={() => setEditando(false)} />}
    {entrada && <EntradaModal item={dados} onClose={() => setEntrada(false)} />}
    {transferindo && <TransferenciaModal item={dados} onClose={() => setTransferindo(false)} />}
    {unidadeForm && <UnidadeForm itemId={dados.id} unidade={unidadeForm === 'nova' ? undefined : unidadeForm} onClose={() => setUnidadeForm(null)} />}
  </AdminPageShell>
}
