import { useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowLeftRight, History } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { caminhoDoLocal, useItensEstoque, useLocaisEstoque, useMovimentacoesEstoque } from '../api/estoque'
import { EstoqueNav } from '../components/EstoqueNav'
import { useEhAdminEstoque } from '../components/estoque-ui'
import { EntradaModal, TransferenciaModal } from '../components/MovimentoModals'
import { MovimentacoesTabela } from '../components/MovimentacoesTabela'

export function EstoqueMovimentacoesPage() {
  const isAdmin = useEhAdminEstoque()
  const [itemId, setItemId] = useState('')
  const [localId, setLocalId] = useState('')
  const [entrada, setEntrada] = useState(false)
  const [transferindo, setTransferindo] = useState(false)
  const itens = useItensEstoque()
  const locais = useLocaisEstoque()
  const movimentacoes = useMovimentacoesEstoque({ itemId: itemId || undefined, localId: localId || undefined })
  const mapaLocais = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Movimentações do estoque" subtitle="Entradas, saídas e transferências, das mais recentes para as mais antigas">
    <div className="mb-4 flex flex-wrap gap-2">
      {isAdmin ? <button type="button" onClick={() => setEntrada(true)} className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface"><ArrowDownToLine size={14} aria-hidden="true" />Nova entrada</button> : null}
      <button type="button" onClick={() => setTransferindo(true)} className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface"><ArrowLeftRight size={14} aria-hidden="true" />Transferir</button>
    </div>
    <FilterBar label="Filtros de movimentações" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por item</span><Select size="sm" aria-label="Filtrar por item" value={itemId} onChange={setItemId} options={[{ value: '', label: 'Todos os itens' }, ...(itens.data ?? []).map((i) => ({ value: i.id, label: i.nome }))]} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por local</span><Select size="sm" aria-label="Filtrar por local" value={localId} onChange={setLocalId} options={[{ value: '', label: 'Todos os locais' }, ...(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapaLocais) }))]} /></label>
    </FilterBar>
    <MovimentacoesTabela
      query={movimentacoes}
      itens={itens.data ?? []}
      locais={mapaLocais}
      mostrarItem
      empty={{ icon: <History />, title: itemId || localId ? 'Nenhuma movimentação com estes filtros' : 'Nenhuma movimentação ainda', description: 'As entradas e as transferências aparecem aqui com quem fez e quando.' }}
    />
    {entrada && <EntradaModal onClose={() => setEntrada(false)} />}
    {transferindo && <TransferenciaModal onClose={() => setTransferindo(false)} />}
  </AdminPageShell>
}
