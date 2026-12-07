import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, Check, ClipboardList, Pencil, Send, XCircle } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { Field, Modal } from '@/components/ui/Modal'
import { useIsMobile } from '@/components/ui/useIsMobile'
import { useHospitals } from '@/features/assets/api/assets'
import { getAuthState } from '@/features/auth/session'
import { formatQtd } from '@/features/estoque/api/estoque'
import { EstoqueNav } from '@/features/estoque/components/EstoqueNav'
import { primaryButton, secondaryButton, useEhAdminEstoque } from '@/features/estoque/components/estoque-ui'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { formatBRL } from '@/lib/money'
import { requisicaoErrorMessage, situacaoDaRequisicao, useAcaoRequisicao, useRequisicao, useRequisicaoHistorico, type Requisicao, type RequisicaoHistorico } from '../api/requisicoes'
import { useIniciarCotacao } from '../api/cotacoes'
import { AprovarCotacaoModal, CotacoesSection } from '../components/CotacoesSection'
import { RequisicaoFormModal } from '../components/RequisicaoFormModal'
import { SituacaoRequisicaoBadge } from '../components/SituacaoRequisicaoBadge'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const CANCELAVEIS = ['rascunho', 'em_cotacao', 'aguardando_aprovacao', 'aprovada']

/** Story 37.2: detalhe da requisição (itens, solicitante, justificativa, histórico) com enviar, aprovar e cancelar. */
export function RequisicaoDetailPage() {
  const { id = '' } = useParams()
  const isAdmin = useEhAdminEstoque()
  const requisicao = useRequisicao(id)
  const acao = useAcaoRequisicao()
  const [editando, setEditando] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [aprovando, setAprovando] = useState(false)
  const iniciar = useIniciarCotacao()
  const r = requisicao.data
  const meuId = getAuthState().user?.id
  const rascunho = r?.situacao === 'rascunho'
  // O rascunho é do solicitante; o administrador edita e envia qualquer um.
  const podeEditar = Boolean(r && rascunho && (isAdmin || r.solicitanteId === meuId))

  async function executar(a: 'enviar' | 'aprovar', mensagem: string) {
    if (!r) return
    try {
      await acao.mutateAsync({ id: r.id, acao: a })
      toast.success(mensagem)
    } catch (error) {
      toast.error(requisicaoErrorMessage(error))
    }
  }

  async function iniciarCotacao() {
    if (!r) return
    try {
      await iniciar.mutateAsync(r.id)
      toast.success('Requisição em cotação. Registre a cotação de cada fornecedor.')
    } catch (error) {
      toast.error(requisicaoErrorMessage(error))
    }
  }

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title={r ? `Requisição ${r.codigo}` : 'Requisição de compra'} subtitle="Pedido de compra do estoque" action={null}>
    <Link to="/estoque/requisicoes" className="mb-4 inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"><ArrowLeft size={14} aria-hidden="true" />Requisições</Link>
    {requisicao.isLoading ? <div aria-busy="true" aria-label="Carregando requisição" className="h-48 animate-pulse rounded-lg border border-border bg-surface" />
      : requisicao.isError || !r ? <p role="alert" className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">Não foi possível carregar a requisição. <button type="button" onClick={() => void requisicao.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p>
        : <div className="space-y-5">
          <Resumo r={r} isAdmin={isAdmin} />
          <div className="flex flex-wrap gap-2">
            {podeEditar ? <button type="button" onClick={() => setEditando(true)} className={secondaryButton}><Pencil size={14} aria-hidden="true" className="mr-1 inline" />Editar rascunho</button> : null}
            {podeEditar ? <button type="button" disabled={acao.isPending} onClick={() => void executar('enviar', 'Requisição enviada para aprovação.')} className={primaryButton}><Send size={14} aria-hidden="true" className="mr-1 inline" />Enviar para aprovação</button> : null}
            {isAdmin && r.situacao === 'aguardando_aprovacao' ? <button type="button" disabled={acao.isPending} onClick={() => void executar('aprovar', 'Requisição aprovada.')} className={primaryButton}><Check size={14} aria-hidden="true" className="mr-1 inline" />Aprovar</button> : null}
            {isAdmin && r.situacao === 'aguardando_aprovacao' ? <button type="button" disabled={iniciar.isPending} onClick={() => void iniciarCotacao()} className={secondaryButton}><ClipboardList size={14} aria-hidden="true" className="mr-1 inline" />Iniciar cotação</button> : null}
            {isAdmin && CANCELAVEIS.includes(r.situacao) ? <button type="button" disabled={acao.isPending} onClick={() => setCancelando(true)} className={`${secondaryButton} text-danger`}><XCircle size={14} aria-hidden="true" className="mr-1 inline" />Cancelar requisição</button> : null}
          </div>
          <Itens r={r} isAdmin={isAdmin} />
          {isAdmin && r.situacao !== 'rascunho' && r.situacao !== 'aguardando_aprovacao' ? <CotacoesSection r={r} onAprovar={() => setAprovando(true)} /> : null}
          <Historico id={r.id} solicitanteId={r.solicitanteId} solicitanteNome={r.solicitanteNome} isAdmin={isAdmin} />
        </div>}
    {editando && r ? <RequisicaoFormModal requisicao={r} onClose={() => setEditando(false)} /> : null}
    {aprovando && r ? <AprovarCotacaoModal r={r} onClose={() => setAprovando(false)} /> : null}
    {cancelando && r ? <CancelarModal r={r} onClose={() => setCancelando(false)} /> : null}
  </AdminPageShell>
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  return <div className="min-w-0"><dt className="text-[11px] uppercase text-text-muted">{label}</dt><dd className="mt-1 break-words font-medium text-text-primary">{value}</dd></div>
}

function Resumo({ r, isAdmin }: { r: Requisicao; isAdmin: boolean }) {
  const hospitais = useHospitals()
  const hospital = hospitais.data?.find((h) => h.id === r.hospitalId)?.nome
  return <section aria-label="Dados da requisição" className="rounded-lg border border-border bg-surface p-4 md:p-5">
    <div className="mb-3"><SituacaoRequisicaoBadge situacao={r.situacao} /></div>
    <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
      <Info label="Solicitante" value={r.solicitanteNome || '—'} />
      <Info label="Hospital" value={hospital || '—'} />
      <Info label="Criada em" value={dataHora.format(new Date(r.criadoEm))} />
      {r.enviadaEm ? <Info label="Enviada em" value={dataHora.format(new Date(r.enviadaEm))} /> : null}
      {r.aprovadaEm ? <Info label="Aprovada em" value={dataHora.format(new Date(r.aprovadaEm))} /> : null}
      {isAdmin ? <Info label="Valor estimado" value={r.valorEstimado === null || r.valorEstimado === undefined ? '—' : formatBRL(r.valorEstimado)} /> : null}
    </dl>
    {r.justificativa ? <div className="mt-4"><p className="text-[11px] uppercase text-text-muted">Justificativa</p><p className="mt-1 whitespace-pre-line break-words text-sm text-text-primary">{r.justificativa}</p></div> : null}
    {r.situacao === 'cancelada' ? <p className="mt-4 break-words text-sm text-danger">Cancelada{r.motivoCancelamento ? `: ${r.motivoCancelamento}` : '.'}</p> : null}
  </section>
}

function Itens({ r, isAdmin }: { r: Requisicao; isAdmin: boolean }) {
  // Story 37.4: depois de aprovada, a nota fiscal vai fechando os itens (a entrada de estoque escolhe a requisição).
  const atendimento = ['aprovada', 'parcialmente_atendida', 'atendida'].includes(String(r.situacao))
  const completos = r.itens.filter((i) => i.quantidadeRecebida >= i.quantidadePedida).length
  const celular = useIsMobile()
  const nomeDo = (i: (typeof r.itens)[number]) => <><Link to={`/estoque/itens/${i.itemId}`} className="font-medium text-text-primary underline decoration-dotted underline-offset-4">{i.nome ?? 'Item'}</Link>{i.codigoInterno ? <span className="block text-[11px] text-text-muted">{i.codigoInterno}</span> : null}{i.observacao ? <span className="block break-words text-[11px] text-text-secondary">{i.observacao}</span> : null}</>
  const recebido = (i: (typeof r.itens)[number]) => <>{formatQtd(i.quantidadeRecebida)} {i.unidade}{atendimento && i.quantidadeRecebida < i.quantidadePedida ? <span className="block text-[11px] text-warning">Falta {formatQtd(i.quantidadePedida - i.quantidadeRecebida)}</span> : null}</>
  const estimado = (i: (typeof r.itens)[number]) => (i.valorEstimado === null || i.valorEstimado === undefined ? '—' : formatBRL(i.valorEstimado))
  return <section aria-labelledby="req-itens-title">
    <h2 id="req-itens-title" className="mb-2 text-sm font-semibold text-text-primary">Itens</h2>
    {celular ? <ul aria-label="Itens da requisição" className="grid gap-2">
      {r.itens.map((i) => <li key={i.id} className="rounded-lg border border-border bg-surface px-4 py-3 text-xs">
        <div className="break-words text-sm">{nomeDo(i)}</div>
        <dl className="mt-2 space-y-1 tabular-nums">
          <div className="flex justify-between gap-3"><dt className="text-text-secondary">Pedido</dt><dd className="text-right text-text-primary">{formatQtd(i.quantidadePedida)} {i.unidade}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-text-secondary">Recebido</dt><dd className="text-right text-text-primary">{recebido(i)}</dd></div>
          {isAdmin ? <div className="flex justify-between gap-3"><dt className="text-text-secondary">Valor estimado</dt><dd className="text-right text-text-primary">{estimado(i)}</dd></div> : null}
        </dl>
      </li>)}
    </ul> : <div className="relative overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead className="border-b border-border text-[11px] text-text-muted"><tr>
          <th scope="col" className="px-4 py-2 font-medium">Item</th>
          <th scope="col" className="px-4 py-2 text-right font-medium">Pedido</th>
          <th scope="col" className="px-4 py-2 text-right font-medium">Recebido</th>
          {isAdmin ? <th scope="col" className="px-4 py-2 text-right font-medium">Valor estimado</th> : null}
        </tr></thead>
        <tbody className="divide-y divide-border">
          {r.itens.map((i) => <tr key={i.id}>
            <td className="px-4 py-2">{nomeDo(i)}</td>
            <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{formatQtd(i.quantidadePedida)} {i.unidade}</td>
            <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-text-secondary">{recebido(i)}</td>
            {isAdmin ? <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-text-secondary">{estimado(i)}</td> : null}
          </tr>)}
        </tbody>
      </table>
    </div>}
    {atendimento ? <p className="mt-2 text-[11px] text-text-muted">Atendimento pela nota fiscal: {completos} de {r.itens.length} {r.itens.length === 1 ? 'item completo' : 'itens completos'}. As notas aparecem no histórico; a entrada de estoque pela nota escolhe esta requisição.</p> : null}
  </section>
}

function descreverEvento(h: RequisicaoHistorico) {
  if (h.evento === 'criada') return 'Requisição criada'
  if (h.evento === 'situacao') return `${situacaoDaRequisicao(h.situacaoAnterior ?? '').label} → ${situacaoDaRequisicao(h.situacaoNova ?? '').label}`
  if (h.evento === 'itens') return 'Itens alterados'
  if (h.evento === 'justificativa') return 'Justificativa alterada'
  return h.evento
}

/**
 * O detalhe da aprovação é a justificativa da escolha da cotação (texto do administrador, que pode citar fornecedor e
 * preço): só o administrador o lê. O backend também deixa de mandá-lo; o web não depende disso.
 */
const detalheVisivel = (h: RequisicaoHistorico, isAdmin: boolean) => Boolean(h.detalhe) && (isAdmin || h.situacaoNova !== 'aprovada')

function Historico({ id, solicitanteId, solicitanteNome, isAdmin }: { id: string; solicitanteId: string; solicitanteNome?: string | null; isAdmin: boolean }) {
  const historico = useRequisicaoHistorico(id)
  const usuarios = useTenantUsers(isAdmin)
  const nomes = useMemo(() => new Map((usuarios.data ?? []).map((u) => [u.id, u.nome])), [usuarios.data])
  const autor = (autorId?: string | null) => (autorId ? nomes.get(autorId) ?? (autorId === solicitanteId ? solicitanteNome : null) ?? 'Usuário' : 'Sistema')
  return <section aria-labelledby="req-hist-title">
    <h2 id="req-hist-title" className="mb-2 text-sm font-semibold text-text-primary">Histórico</h2>
    {historico.isLoading ? <div aria-busy="true" aria-label="Carregando histórico" className="h-20 animate-pulse rounded-lg border border-border bg-surface" />
      : historico.isError ? <p role="alert" className="text-xs text-danger">Não foi possível carregar o histórico.</p>
        : !historico.data?.length ? <p className="rounded-lg border border-dashed border-border p-4 text-sm text-text-secondary">Sem registros.</p>
          : <ul className="space-y-2">{historico.data.map((h, i) => <li key={`${h.evento}-${h.em}-${i}`} className="rounded-lg border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
            <span className="font-medium text-text-primary">{descreverEvento(h)}</span>{detalheVisivel(h, isAdmin) ? <span className="break-words">: {h.detalhe}</span> : null}
            <span className="block text-[11px] text-text-muted">{autor(h.autorId)} · {dataHora.format(new Date(h.em))}</span>
          </li>)}</ul>}
  </section>
}

function CancelarModal({ r, onClose }: { r: Requisicao; onClose: () => void }) {
  const acao = useAcaoRequisicao()
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  async function confirmar() {
    if (!motivo.trim()) { setErro('Informe o motivo do cancelamento.'); return }
    try {
      await acao.mutateAsync({ id: r.id, acao: 'cancelar', motivo: motivo.trim() })
      toast.success(`Requisição ${r.codigo} cancelada.`)
      onClose()
    } catch (error) {
      setErro(requisicaoErrorMessage(error, 'Não foi possível cancelar a requisição.'))
    }
  }
  return <Modal title="Cancelar requisição" description={`Cancelar ${r.codigo}? O motivo fica no histórico.`} onClose={onClose} busy={acao.isPending}>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void confirmar() }}>
      <Field label="Motivo do cancelamento"><textarea autoFocus maxLength={300} rows={3} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></Field>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2"><button type="button" disabled={acao.isPending} onClick={onClose} className={secondaryButton}>Voltar</button><button type="submit" disabled={acao.isPending} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:opacity-50">{acao.isPending ? 'Cancelando…' : 'Cancelar requisição'}</button></div>
    </form>
  </Modal>
}
