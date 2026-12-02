import { useMemo, useState } from 'react'
import { parseDecimal } from '@/lib/money'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardCheck } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { Field, Modal } from '@/components/ui/Modal'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Checkbox } from '@/components/ui/Checkbox'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import {
  caminhoDoLocal, descricaoUnidade, formatDiferenca, formatQtd, getEstoqueErrorMessage, novoClientId, STATUS_CONTAGEM_LABEL, TOM_CONTAGEM, useAcaoContagem,
  useContagem, useLocaisEstoque, useRegistrarContagem, useUnidadesEstoque,
} from '../api/estoque'
import { inputClass, primaryButton, secondaryButton, useEhAdminEstoque } from '../components/estoque-ui'
import type { LinhaContagem } from '../types'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/** Story 30.7: comparação por item (esperado, contado e diferença); ao aprovar, cada diferença vira um ajuste com motivo. */
export function EstoqueContagemDetailPage() {
  const { id = '' } = useParams()
  const isAdmin = useEhAdminEstoque()
  const detalhe = useContagem(id)
  const locais = useLocaisEstoque()
  const usuarios = useTenantUsers()
  const acao = useAcaoContagem()
  const [contando, setContando] = useState<LinhaContagem | null>(null)
  const [aprovando, setAprovando] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const mapa = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const nomeDe = useMemo(() => new Map((usuarios.data ?? []).map((u) => [u.id, u.nome])), [usuarios.data])

  if (detalhe.isLoading) return <AdminPageShell help="estoque" title="Contagem" subtitle="Estoque"><p aria-busy="true" className="text-sm text-text-muted">Carregando contagem…</p></AdminPageShell>
  if (detalhe.isError || !detalhe.data) return <AdminPageShell help="estoque" title="Contagem" subtitle="Estoque"><section role="alert" className="rounded-lg border border-border bg-surface p-5 text-sm"><p>Não foi possível carregar a contagem.</p><button type="button" onClick={() => void detalhe.refetch()} className="mt-3 text-primary underline">Tentar novamente</button><Link to="/estoque/contagens" className="ml-4 inline-flex items-center gap-2 text-text-secondary underline"><ArrowLeft size={14} />Contagens</Link></section></AdminPageShell>
  const { contagem, linhas, ajustes } = detalhe.data
  const aberta = contagem.status === 'aberta'
  const contados = linhas.filter((l) => l.contado !== null).length
  const comDiferenca = linhas.filter((l) => l.diferenca !== null && Number(l.diferenca) !== 0).length

  async function executar(tipo: 'fechar' | 'cancelar') {
    try {
      await acao.mutateAsync({ contagemId: contagem.id, acao: tipo })
      toast.success(tipo === 'fechar' ? 'Contagem fechada. Confira as diferenças e aprove.' : 'Contagem cancelada.')
    } catch (error) {
      toast.error(getEstoqueErrorMessage(error, 'Não foi possível concluir a ação.'))
    }
  }

  const columns: DataColumn<LinhaContagem>[] = [
    { key: 'item', header: 'Item', essential: true, cell: (l) => <Link to={`/estoque/itens/${l.itemId}`} className="text-sm font-medium text-text-primary underline decoration-dotted underline-offset-4">{l.itemNome}</Link> },
    { key: 'esperado', header: 'Esperado', align: 'right', cell: (l) => <span className="tabular-nums text-text-secondary">{l.esperado === null ? '—' : `${formatQtd(l.esperado)} ${l.unidade}`}</span> },
    { key: 'contado', header: 'Contado', align: 'right', cell: (l) => l.contado === null ? <StatusBadge tone="neutral">Não contado</StatusBadge> : <span className="tabular-nums font-medium text-text-primary">{formatQtd(l.contado)} {l.unidade}</span> },
    { key: 'diferenca', header: 'Diferença', align: 'right', cell: (l) => l.diferenca === null ? <span className="text-text-muted">—</span> : Number(l.diferenca) === 0 ? <StatusBadge tone="success">Confere</StatusBadge> : <span className={`tabular-nums font-semibold ${Number(l.diferenca) < 0 ? 'text-danger' : 'text-warning'}`}>{formatDiferenca(Number(l.diferenca))} {l.unidade}</span> },
    { key: 'quem', header: 'Contado por', hideBelow: 'lg', cell: (l) => <span className="text-xs text-text-muted">{l.contadoEm ? `${(l.contadoPor && nomeDe.get(l.contadoPor)) || 'Técnico'} · ${dataHora.format(new Date(l.contadoEm))}` : '—'}</span> },
  ]

  return <AdminPageShell help="estoque" title={`Contagem: ${caminhoDoLocal(contagem.localId, mapa)}`} subtitle="Contagem de inventário">
    <div className="mx-auto max-w-6xl space-y-5">
      <Link to="/estoque/contagens" className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary hover:text-text-primary"><ArrowLeft size={14} />Contagens</Link>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-semibold">{caminhoDoLocal(contagem.localId, mapa)}</h2><StatusBadge tone={TOM_CONTAGEM[contagem.status] ?? 'neutral'}>{STATUS_CONTAGEM_LABEL[contagem.status] ?? contagem.status}</StatusBadge></div>
          <p className="mt-1 text-xs text-text-muted">Aberta em {dataHora.format(new Date(contagem.abertaEm))}{contagem.observacao ? ` · ${contagem.observacao}` : ''} · {contados} de {linhas.length} itens contados · {comDiferenca} com diferença{contagem.status === 'aprovada' ? ` · ${ajustes} ${ajustes === 1 ? 'ajuste gerado' : 'ajustes gerados'}` : ''}</p>
        </div>
        {isAdmin && (aberta || contagem.status === 'fechada') ? <div role="group" aria-label="Ações da contagem" className="flex flex-wrap gap-2">
          {aberta ? <button type="button" disabled={acao.isPending} onClick={() => void executar('fechar')} className={primaryButton}>Fechar contagem</button> : null}
          {contagem.status === 'fechada' ? <button type="button" disabled={acao.isPending} onClick={() => setAprovando(true)} className={`${primaryButton} inline-flex items-center gap-2`}><ClipboardCheck size={14} aria-hidden="true" />Aprovar e ajustar</button> : null}
          <button type="button" disabled={acao.isPending} onClick={() => setCancelando(true)} className="h-9 px-2 text-xs font-semibold text-danger underline-offset-4 hover:underline disabled:opacity-50">Cancelar contagem</button>
        </div> : null}
      </div>
      {aberta ? <p className="rounded-md border border-border bg-surface px-4 py-3 text-xs text-text-secondary">As movimentações do local continuam permitidas: o esperado de cada item é o saldo no instante em que ele foi contado. Os técnicos também contam pelo app.</p> : null}
      <DataTable label="Comparação por item" columns={columns} rows={linhas} getRowId={(l) => l.itemId} rowLabel={(l) => l.itemNome}
        rowActions={aberta ? (l) => [{ label: l.contado === null ? 'Registrar contagem' : 'Recontar', icon: <ClipboardCheck size={14} />, onSelect: () => setContando(l) }] : undefined}
        minWidth="640px"
        mobileCard={(l) => <>
          <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary">{l.itemNome}</span>{columns[3].cell(l)}</p>
          <p className="mt-0.5 text-text-secondary">Esperado {l.esperado === null ? '—' : `${formatQtd(l.esperado)} ${l.unidade}`} · Contado {l.contado === null ? '—' : `${formatQtd(l.contado)} ${l.unidade}`}</p>
          {l.contadoEm ? <p className="mt-0.5 text-text-muted">{columns[4].cell(l)}</p> : null}
        </>}
        empty={{ title: 'Nenhum item neste local', description: 'Itens com saldo no local aparecem aqui para a contagem.' }} />
    </div>
    {contando && <RegistrarContagemModal contagemId={contagem.id} linha={contando} onClose={() => setContando(null)} />}
    {cancelando && <Modal title="Cancelar a contagem" description="A contagem fica guardada como cancelada e nenhum ajuste é gerado. Esta ação não pode ser desfeita." onClose={() => setCancelando(false)} busy={acao.isPending}>
      <div className="flex justify-end gap-2"><button type="button" disabled={acao.isPending} onClick={() => setCancelando(false)} className={secondaryButton}>Voltar</button><button type="button" disabled={acao.isPending} onClick={() => void executar('cancelar').then(() => setCancelando(false))} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:opacity-50">Cancelar contagem</button></div>
    </Modal>}
    {aprovando && <AprovarModal contagemId={contagem.id} comDiferenca={comDiferenca} onClose={() => setAprovando(false)} />}
  </AdminPageShell>
}

function RegistrarContagemModal({ contagemId, linha, onClose }: { contagemId: string; linha: LinhaContagem; onClose: () => void }) {
  const registrar = useRegistrarContagem()
  const identificado = linha.modoControle === 'identificado'
  const unidades = useUnidadesEstoque(linha.itemId, identificado)
  const [clientId] = useState(novoClientId)
  const [quantidade, setQuantidade] = useState(linha.contado === null ? '' : String(linha.contado))
  const [achadas, setAchadas] = useState<string[]>([])
  const [erro, setErro] = useState('')
  async function salvar() {
    setErro('')
    const qtd = quantidade.trim() ? (parseDecimal(quantidade, 3) ?? Number.NaN) : null
    if (!identificado && (qtd === null || Number.isNaN(qtd) || qtd < 0)) { setErro('Informe o que foi contado (zero ou mais).'); return }
    try {
      await registrar.mutateAsync({ contagemId, data: { itemId: linha.itemId, quantidade: identificado ? null : qtd, unidadeIds: identificado ? achadas : null, clientId } })
      toast.success(`Contagem de ${linha.itemNome} registrada.`)
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível registrar a contagem.')
      setErro(message)
      toast.error(message)
    }
  }
  return <Modal title={`Contar ${linha.itemNome}`} description="Recontar substitui o registro anterior." onClose={onClose} busy={registrar.isPending}>
    <div className="space-y-4">
      {identificado
        ? <fieldset className="space-y-2"><legend className="mb-1.5 text-xs font-medium text-text-secondary">Unidades achadas no local</legend>
          <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">{(unidades.data ?? []).filter((u) => u.ativo).map((u) => <Checkbox key={u.id} label={descricaoUnidade(u)} containerClassName="text-xs text-text-primary" checked={achadas.includes(u.id)} onCheckedChange={(on) => setAchadas(on ? [...achadas, u.id] : achadas.filter((x) => x !== u.id))} />)}</div>
        </fieldset>
        : <Field label={`Quantidade contada (${linha.unidade})`}><input autoFocus inputMode="decimal" className={inputClass} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></Field>}
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={registrar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={registrar.isPending} onClick={() => void salvar()} className={primaryButton}>{registrar.isPending ? 'Salvando…' : 'Salvar contagem'}</button></div>
    </div>
  </Modal>
}

function AprovarModal({ contagemId, comDiferenca, onClose }: { contagemId: string; comDiferenca: number; onClose: () => void }) {
  const acao = useAcaoContagem()
  const [motivo, setMotivo] = useState('')
  async function aprovar() {
    try {
      await acao.mutateAsync({ contagemId, acao: 'aprovar', motivo: motivo.trim() || null })
      toast.success('Contagem aprovada. As diferenças viraram ajustes.')
      onClose()
    } catch (error) {
      toast.error(getEstoqueErrorMessage(error, 'Não foi possível aprovar a contagem.'))
    }
  }
  return <Modal title="Aprovar a contagem" description={`${comDiferenca} ${comDiferenca === 1 ? 'item com diferença vira' : 'itens com diferença viram'} movimentação de ajuste, sem apagar nada. A contagem fica guardada com quem contou e quem aprovou.`} onClose={onClose} busy={acao.isPending}>
    <div className="space-y-4">
      <Field label="Motivo dos ajustes (opcional)"><input className={inputClass} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: inventário trimestral" /></Field>
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={acao.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={acao.isPending} onClick={() => void aprovar()} className={primaryButton}>{acao.isPending ? 'Aprovando…' : 'Aprovar e ajustar'}</button></div>
    </div>
  </Modal>
}
