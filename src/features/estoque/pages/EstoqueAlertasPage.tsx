import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, CalendarClock, ArrowDownToLine, Scale, ShoppingCart } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { locaisDoEscopo } from '@/lib/locais-escopo'
import { AvisoDeLocal } from '../components/AvisoDeLocal'
import { caminhoDoLocal, formatQtd, useAlertasEstoque, useDivergencias, useItensEstoque, useLocaisEstoque } from '../api/estoque'
import { EstoqueNav } from '../components/EstoqueNav'
import { PedirCompraModal } from '@/features/compras/components/RequisicaoFormModal'
import { EntradaModal } from '../components/MovimentoModals'
import type { AlertaEstoque, ItemEstoque, SaldoEstoque } from '../types'

const dataCurta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })

function prazo(dias: number | null) {
  if (dias === null) return '—'
  if (dias < 0) return `Venceu há ${-dias} ${-dias === 1 ? 'dia' : 'dias'}`
  if (dias === 0) return 'Vence hoje'
  return `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

/**
 * Story 30.6 (Admin): o que está acabando ou vencendo, calculado na leitura; some sozinho quando uma entrada repõe o
 * saldo ou o lote é baixado. Story 30.5: saldos negativos (baixa offline maior que o saldo) para corrigir.
 */
export function EstoqueAlertasPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const localId = params.get('localId') ?? ''
  const alertas = useAlertasEstoque(true, { localId: localId || undefined })
  const [pedindo, setPedindo] = useState<string | null>(null)
  const divergencias = useDivergencias()
  const itens = useItensEstoque()
  const locais = useLocaisEstoque()
  const [repor, setRepor] = useState<ItemEstoque | null>(null)
  const itemPorId = useMemo(() => new Map((itens.data ?? []).map((i) => [i.id, i])), [itens.data])
  const mapaLocais = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  // o servidor não filtra as divergências por local: o recorte é o mesmo dos alertas, feito aqui
  const escopo = localId ? locaisDoEscopo(localId, locais.data ?? []) : null
  const negativos = (divergencias.data ?? []).filter((s) => !escopo || escopo.has(s.localId))
  const minimos = (alertas.data ?? []).filter((a) => a.tipo === 'minimo')
  const vencimentos = (alertas.data ?? []).filter((a) => a.tipo === 'vencimento')
  const erro = alertas.isError ? { message: 'Não foi possível carregar os alertas.', onRetry: () => void alertas.refetch() } : null
  const reporAcao = (itemId: string) => { const item = itemPorId.get(itemId); return item?.ativo ? [{ label: 'Registrar entrada', icon: <ArrowDownToLine size={14} />, onSelect: () => setRepor(item) }] : [] }

  const colunasMinimo: DataColumn<AlertaEstoque>[] = [
    { key: 'item', header: 'Item', essential: true, cell: (a) => <Link to={`/estoque/itens/${a.itemId}`} className="text-sm font-medium text-text-primary underline decoration-dotted underline-offset-4">{a.itemNome}</Link> },
    { key: 'saldo', header: 'Saldo', align: 'right', cell: (a) => <span className={`tabular-nums font-semibold ${Number(a.saldo) < 0 ? 'text-danger' : 'text-text-primary'}`}>{formatQtd(a.saldo)} {a.unidade}</span> },
    { key: 'minimo', header: 'Mínimo', align: 'right', cell: (a) => <span className="tabular-nums text-text-secondary">{formatQtd(a.minimo)} {a.unidade}</span> },
    { key: 'locais', header: 'Onde está', hideBelow: 'md', cell: (a) => <span className="text-xs text-text-muted">{a.locais.length ? a.locais.map((l) => `${l.localNome}: ${formatQtd(l.quantidade)} ${a.unidade}`).join(' · ') : 'Sem saldo em nenhum local'}</span> },
  ]
  const colunasVencimento: DataColumn<AlertaEstoque>[] = [
    { key: 'item', header: 'Item', essential: true, cell: (a) => <span className="block"><Link to={`/estoque/itens/${a.itemId}`} className="text-sm font-medium text-text-primary underline decoration-dotted underline-offset-4">{a.itemNome}</Link><span className="block text-[11px] text-text-muted">Lote {a.lote ?? '—'}</span></span> },
    { key: 'validade', header: 'Validade', cell: (a) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{a.validade ? dataCurta.format(new Date(`${a.validade}T00:00:00Z`)) : '—'}</span> },
    { key: 'prazo', header: 'Situação', cell: (a) => <StatusBadge tone={a.diasParaVencer !== null && a.diasParaVencer < 0 ? 'danger' : 'warning'}>{prazo(a.diasParaVencer)}</StatusBadge> },
    { key: 'quantidade', header: 'No lote', align: 'right', hideBelow: 'sm', cell: (a) => <span className="tabular-nums text-text-secondary">{formatQtd(a.quantidadeLote)} {a.unidade}</span> },
  ]
  const colunasDivergencia: DataColumn<SaldoEstoque>[] = [
    { key: 'item', header: 'Item', essential: true, cell: (s) => <Link to={`/estoque/itens/${s.itemId}`} className="text-sm font-medium text-text-primary underline decoration-dotted underline-offset-4">{itemPorId.get(s.itemId)?.nome ?? 'Item indisponível'}</Link> },
    { key: 'local', header: 'Local', cell: (s) => <span className="text-text-secondary">{caminhoDoLocal(s.localId, mapaLocais)}</span> },
    { key: 'saldo', header: 'Saldo', align: 'right', cell: (s) => <span className="tabular-nums font-semibold text-danger">{formatQtd(s.quantidade)} {itemPorId.get(s.itemId)?.unidade ?? ''}</span> },
  ]

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Alertas do estoque" subtitle="O que está acabando, vencendo ou com o saldo divergente">
    <AvisoDeLocal localId={localId} mapa={mapaLocais} />
    <div className="space-y-6">
      <section aria-labelledby="alerta-minimo-title">
        <h2 id="alerta-minimo-title" className="mb-2 flex items-center gap-2 text-sm font-semibold text-text-primary"><AlertTriangle aria-hidden="true" size={15} className="text-warning" />Abaixo do mínimo</h2>
        <DataTable label="Itens abaixo do mínimo" columns={colunasMinimo} rows={minimos} getRowId={(a) => a.itemId} rowLabel={(a) => a.itemNome} rowActions={(a) => [...reporAcao(a.itemId), { label: 'Pedir compra', icon: <ShoppingCart size={14} />, onSelect: () => setPedindo(a.itemId) }]} mobileCard={(a) => <><p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{a.itemNome}</span>{colunasMinimo[1].cell(a)}</p><p className="mt-0.5 text-text-secondary">Mínimo {formatQtd(a.minimo)} {a.unidade}</p><p className="mt-0.5">{colunasMinimo[3].cell(a)}</p></>} isLoading={alertas.isLoading} loadingLabel="Carregando alertas" error={erro}
          empty={{ title: 'Nenhum item abaixo do mínimo', description: 'Itens com estoque mínimo e saldo igual ou menor aparecem aqui.' }} />
      </section>
      <section aria-labelledby="alerta-vencimento-title">
        <h2 id="alerta-vencimento-title" className="mb-1 flex items-center gap-2 text-sm font-semibold text-text-primary"><CalendarClock aria-hidden="true" size={15} className="text-warning" />Lotes vencendo</h2>
        <p className="mb-2 text-xs text-text-muted">O prazo do aviso fica em <Link to="/settings/regras/qualidade-da-analise" className="font-medium text-primary underline">Regras do cliente</Link> (padrão: 30 dias).</p>
        <DataTable label="Lotes vencendo" columns={colunasVencimento} rows={vencimentos} getRowId={(a) => `${a.itemId}-${a.lote ?? ''}-${a.validade ?? ''}`} rowLabel={(a) => a.itemNome} mobileCard={(a) => <><p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{a.itemNome}</span>{colunasVencimento[2].cell(a)}</p><p className="mt-0.5 text-text-secondary">Lote {a.lote ?? '—'} · validade {colunasVencimento[1].cell(a)} · {formatQtd(a.quantidadeLote)} {a.unidade}</p></>} isLoading={alertas.isLoading} loadingLabel="Carregando alertas" error={erro}
          empty={{ title: 'Nenhum lote vencendo', description: 'Lotes com saldo que vencem no prazo do aviso aparecem aqui.' }} />
      </section>
      <section aria-labelledby="alerta-divergencia-title">
        <h2 id="alerta-divergencia-title" className="mb-1 flex items-center gap-2 text-sm font-semibold text-text-primary"><Scale aria-hidden="true" size={15} className="text-danger" />Saldo divergente</h2>
        <p className="mb-2 text-xs text-text-muted">Baixa feita offline maior que o saldo do local. Corrija com uma entrada ou com a contagem do local.</p>
        <DataTable label="Saldos divergentes" columns={colunasDivergencia} rows={negativos} getRowId={(s) => `${s.itemId}-${s.localId}`} rowLabel={(s) => itemPorId.get(s.itemId)?.nome ?? 'Item'} rowActions={(s) => reporAcao(s.itemId)} mobileCard={(s) => <><p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{itemPorId.get(s.itemId)?.nome ?? 'Item'}</span>{colunasDivergencia[2].cell(s)}</p><p className="mt-0.5 text-text-secondary">{caminhoDoLocal(s.localId, mapaLocais)}</p></>} isLoading={divergencias.isLoading} loadingLabel="Carregando divergências"
          error={divergencias.isError ? { message: 'Não foi possível carregar as divergências.', onRetry: () => void divergencias.refetch() } : null}
          empty={{ title: 'Nenhum saldo divergente', description: 'Todos os saldos batem com as movimentações.' }} />
      </section>
    </div>
    {pedindo && <PedirCompraModal itemIds={[pedindo]} onClose={() => setPedindo(null)} onSaved={(r) => navigate(`/estoque/requisicoes/${r.id}`)} />}
    {repor && <EntradaModal item={repor} onClose={() => setRepor(null)} />}
  </AdminPageShell>
}
