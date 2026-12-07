import { FileText, Receipt } from 'lucide-react'
import { FornecedorSelect } from '@/features/fornecedores/components/FornecedorSelect'
import type { FornecedorEscolhido } from '@/features/fornecedores/api/fornecedores'
import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { humanizarAcao } from '@/lib/audit-actions'
import { DatePicker } from '@/components/ui/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { Select } from '@/components/ui/Select'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { formatBRL, parseBRL } from '@/lib/money'
import {
  CATEGORIAS_ANEXO, categoriaAnexoLabel, orcamentoErrorMessage, orcamentoSituacaoLabel, orcamentoSituacaoTone, orcamentoTipoLabel, useAdicionarAnexoOrcamento, useCancelarOrcamento,
  useDecidirOrcamento, useEditarOrcamento, useOrcamentoDetalhe, useOrcamentos, useRegistrarOrcamento, useRemoverAnexoOrcamento,
  type CategoriaAnexo, type Orcamento, type OrcamentoAlvo, type OrcamentoEvento, type OrcamentoTipo,
} from '../api/orcamentos'
import { useServicosCobertos } from '@/features/contratos/api/atendimento'
import { SignatureCanvas, type SignatureCanvasHandle } from './SignatureCanvas'

const fieldClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const textareaClass = 'min-h-20 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const linkButton = 'text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50'
const FORNECEDOR_MAX = 150
const DESCRICAO_MAX = 500
const MOTIVO_MAX = 300

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(date)
}
function formatDateTime(value?: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return '—'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
}
/** "3 h 20 min", "45 min" */
function formatDuracao(segundos: number) {
  const minutos = Math.round(segundos / 60)
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 48) return `${horas} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`
  return `${Math.floor(horas / 24)} d ${horas % 24} h`
}

type Decisao = { orcamento: Orcamento; aprovar: boolean }

/**
 * Stories 28.1/28.2: orçamentos do chamado ou da OT. Técnico e administrador registram (com o PDF); o técnico não vê o
 * valor. Quem decide: o interno do hospital (pelo sistema, com assinatura) ou o administrador (decisão recebida fora,
 * com a evidência). Serviço externo pausa o chamado (fora do SLA de resolução); peça o leva a "aguardando peça".
 */
export function OrcamentosSection({ alvo, aberto, className = '' }: { alvo: OrcamentoAlvo; /** Chamado/OT ainda em atendimento (aceita registro). */ aberto: boolean; className?: string }) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const roles = auth.user?.roles ?? []
  const isAdmin = roles.includes('admin_cliente')
  const isTechnician = roles.includes('tecnico')
  const isInternal = roles.includes('interno_hospital')
  const query = useOrcamentos(alvo)
  const [registrar, setRegistrar] = useState(false)
  const [detalheId, setDetalheId] = useState<string | null>(null)
  const [decisao, setDecisao] = useState<Decisao | null>(null)
  const [cancelar, setCancelar] = useState<Orcamento | null>(null)
  const [editar, setEditar] = useState<Orcamento | null>(null)
  const canRegister = aberto && (isAdmin || isTechnician)
  const canDecide = isAdmin || isInternal
  const orcamentos = query.data?.orcamentos ?? []
  // Story 38.3: serviço externo coberto por contrato terceirizado vigente não gera custo de orçamento (só o administrador consulta)
  const cobertos = useServicosCobertos(orcamentos.filter((o) => o.tipo === 'servico_externo').map((o) => o.id), isAdmin)
  const coberturaPorOrcamento = new Map((Array.isArray(cobertos.data) ? cobertos.data : []).map((c) => [c.orcamentoId, c]))
  const alvoNome = alvo.chamadoId ? 'chamado' : 'OT'

  return <section aria-labelledby="orcamentos-title" className={`rounded-lg border border-border bg-surface p-5 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 id="orcamentos-title" className="flex items-center gap-2 text-sm font-semibold text-text-primary"><Receipt aria-hidden="true" size={16} />Orçamentos</h3>
        <p className="mt-1 text-xs text-text-muted">Cotações de serviço externo ou de peça {alvo.chamadoId ? 'deste chamado' : 'desta OT'}.</p>
      </div>
      {canRegister ? <button type="button" onClick={() => setRegistrar(true)} className={primaryButton}>Registrar orçamento</button> : null}
    </div>
    {query.data?.aguardandoAprovacao || (query.data && query.data.segundosPausado > 0) ? <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
      {query.data.aguardandoAprovacao ? <Badge variant="warning">Aguardando aprovação de orçamento</Badge> : null}
      {query.data.segundosPausado > 0 ? <span>Tempo parado aguardando orçamento: <strong className="font-semibold text-text-primary">{formatDuracao(query.data.segundosPausado)}</strong> (fora do prazo de resolução)</span> : null}
    </div> : null}
    {query.isLoading ? <div aria-busy="true" aria-label="Carregando orçamentos" className="mt-4 h-16 animate-pulse rounded-md bg-bg" />
      : query.isError ? <p role="alert" className="mt-4 text-xs text-danger">Não foi possível carregar os orçamentos. <button type="button" onClick={() => void query.refetch()} className={linkButton}>Tentar novamente</button></p>
      : orcamentos.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-border px-4 py-5 text-center text-xs text-text-muted">Nenhum orçamento registrado neste {alvoNome}.</p>
      : <ul className="mt-4 divide-y divide-border">{orcamentos.map((item) => {
        const pendente = item.situacao === 'pendente'
        const podeCancelar = pendente && (isAdmin || (isTechnician && item.registradoPor === auth.user?.id))
        // Ajuste do Épico K: edita o pendente quem registrou ou o admin (o técnico, sem o valor).
        const podeEditar = podeCancelar
        return <li key={item.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0 sm:flex-1">
            <div className="flex flex-wrap items-center gap-2"><Badge variant={orcamentoSituacaoTone(item.situacao)}>{orcamentoSituacaoLabel(item.situacao)}</Badge><Badge>{orcamentoTipoLabel(item.tipo)}</Badge>{coberturaPorOrcamento.has(item.id) ? <Badge variant="info" title={coberturaPorOrcamento.get(item.id)?.identificacao}>Coberto pelo contrato: sem custo de orçamento</Badge> : null}<span className="text-xs font-semibold text-text-primary">{item.fornecedor}</span></div>
            <p className="mt-1 break-words text-xs text-text-secondary">{item.descricao}</p>
            <p className="mt-1 text-[11px] text-text-muted">{item.valor !== null && item.valor !== undefined ? <><span className="font-semibold text-text-primary">{formatBRL(item.valor)}</span> · </> : null}Válido até {formatDate(item.validade)} · registrado em {formatDateTime(item.registradoEm)}{item.editadoEm ? ` · editado em ${formatDateTime(item.editadoEm)}` : ''}{item.qtdAnexos ? ` · ${item.qtdAnexos} ${item.qtdAnexos === 1 ? 'anexo' : 'anexos'}` : ''}</p>
            {item.motivo && !pendente ? <p className="mt-1 break-words text-[11px] text-text-secondary">Motivo: {item.motivo}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:shrink-0 sm:gap-x-3">
            <button type="button" onClick={() => setDetalheId(item.id)} className={linkButton} aria-label={`Ver orçamento de ${item.fornecedor}`}>Ver detalhes</button>
            {pendente && canDecide ? <>
              <button type="button" onClick={() => setDecisao({ orcamento: item, aprovar: true })} className={linkButton} aria-label={`Aprovar orçamento de ${item.fornecedor}`}>Aprovar</button>
              <button type="button" onClick={() => setDecisao({ orcamento: item, aprovar: false })} className="text-xs font-medium text-danger hover:underline" aria-label={`Reprovar orçamento de ${item.fornecedor}`}>Reprovar</button>
            </> : null}
            {podeEditar ? <button type="button" onClick={() => setEditar(item)} className={linkButton} aria-label={`Editar orçamento de ${item.fornecedor}`}>Editar</button> : null}
            {podeCancelar ? <button type="button" onClick={() => setCancelar(item)} className="text-xs font-medium text-text-secondary hover:underline" aria-label={`Cancelar orçamento de ${item.fornecedor}`}>Cancelar</button> : null}
          </div>
        </li>
      })}</ul>}

    {registrar ? <RegistrarModal alvo={alvo} isTechnician={isTechnician && !isAdmin} onClose={() => setRegistrar(false)} /> : null}
    {editar ? <RegistrarModal alvo={alvo} isTechnician={isTechnician && !isAdmin} orcamento={editar} onClose={() => setEditar(null)} /> : null}
    {detalheId ? <DetalheModal alvo={alvo} id={detalheId} isAdmin={isAdmin} podeAnexar={isAdmin || isTechnician} userId={auth.user?.id ?? null} onClose={() => setDetalheId(null)} /> : null}
    {decisao ? <DecisaoModal alvo={alvo} decisao={decisao} porSistema={isInternal && !isAdmin} onClose={() => setDecisao(null)} /> : null}
    {cancelar ? <CancelarModal alvo={alvo} orcamento={cancelar} onClose={() => setCancelar(null)} /> : null}
  </section>
}

function ArquivoInput({ label, file, onChange, accept, required = false, disabled }: { label: string; file: File | null; onChange: (file: File | null) => void; accept: string; required?: boolean; disabled?: boolean }) {
  return <label className="grid gap-1.5 text-xs font-medium text-text-secondary">{label}
    <input type="file" accept={accept} required={required} disabled={disabled} onChange={(event) => onChange(event.target.files?.[0] ?? null)} className="text-xs text-text-secondary file:mr-3 file:h-9 file:rounded-md file:border file:border-border file:bg-bg file:px-3 file:text-xs file:font-medium file:text-text-primary" />
    {file ? <span className="flex items-center gap-1.5 text-[11px] text-text-muted"><FileText aria-hidden="true" size={12} />{file.name}</span> : null}
  </label>
}

/** Registro (sem `orcamento`) ou edição do pendente (com `orcamento`): na edição o técnico não vê nem envia o valor. */
function RegistrarModal({ alvo, isTechnician, orcamento, onClose }: { alvo: OrcamentoAlvo; isTechnician: boolean; orcamento?: Orcamento; onClose: () => void }) {
  const registrar = useRegistrarOrcamento(alvo)
  const editarMutation = useEditarOrcamento(alvo)
  const editando = Boolean(orcamento)
  const mostraValor = !(editando && isTechnician)
  const [tipo, setTipo] = useState<OrcamentoTipo>(orcamento?.tipo === 'peca' ? 'peca' : 'servico_externo')
  const [fornecedor, setFornecedor] = useState(orcamento?.fornecedor ?? '')
  // Story 37.1: o administrador escolhe um fornecedor cadastrado; o técnico (sem acesso ao cadastro) segue com o texto livre.
  const [escolhido, setEscolhido] = useState<FornecedorEscolhido | null>(orcamento?.fornecedor ? { id: orcamento.fornecedorId ?? null, nome: orcamento.fornecedor } : null)
  const nomeFornecedor = (isTechnician ? fornecedor : escolhido?.nome ?? '').trim()
  const fornecedorId = !isTechnician && escolhido?.id ? escolhido.id : undefined
  const [descricao, setDescricao] = useState(orcamento?.descricao ?? '')
  const [valor, setValor] = useState(orcamento?.valor !== null && orcamento?.valor !== undefined ? orcamento.valor.toFixed(2).replace('.', ',') : '')
  const [validade, setValidade] = useState(orcamento?.validade ?? '')
  const [anexo, setAnexo] = useState<File | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const valorNumero = parseBRL(valor)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    if (mostraValor && valorNumero === null) { setErro('Valor inválido: use reais com até 2 casas (ex.: 1.250,00).'); return }
    try {
      if (orcamento) {
        await editarMutation.mutateAsync({ id: orcamento.id, tipo, fornecedor: nomeFornecedor, ...(fornecedorId ? { fornecedorId } : {}), descricao: descricao.trim(), validade, ...(mostraValor && valorNumero !== null ? { valor: valorNumero } : {}) })
        toast.success('Orçamento atualizado. A alteração fica no histórico.')
      } else {
        await registrar.mutateAsync({ tipo, fornecedor: nomeFornecedor, fornecedorId, descricao: descricao.trim(), valor: valorNumero as number, validade, anexo })
        toast.success(alvo.chamadoId && tipo === 'servico_externo' ? 'Orçamento registrado. O chamado aguarda a aprovação, fora do prazo de resolução.' : 'Orçamento registrado.')
      }
      onClose()
    } catch (error) {
      setErro(orcamentoErrorMessage(error))
    }
  }

  const pending = registrar.isPending || editarMutation.isPending
  return <Modal title={editando ? 'Editar orçamento' : 'Registrar orçamento'} description={editando ? 'Só o orçamento pendente pode ser editado. Cada campo alterado fica no histórico; mudar o tipo não altera o status do chamado.' : alvo.chamadoId ? 'Serviço externo pausa o chamado até a decisão (fora do prazo de resolução); peça leva o chamado para "aguardando peça".' : 'O orçamento fica pendente até a decisão do hospital.'} busy={pending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Tipo<Select value={tipo} onChange={(value) => setTipo(value as OrcamentoTipo)} options={[{ value: 'servico_externo', label: 'Serviço externo' }, { value: 'peca', label: 'Peça' }]} /></label>
        {isTechnician ? <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Fornecedor<input required maxLength={FORNECEDOR_MAX} value={fornecedor} onChange={(event) => setFornecedor(event.target.value)} disabled={pending} className={fieldClass} /></label>
          : <FornecedorSelect value={escolhido} onChange={setEscolhido} disabled={pending} required />}
      </div>
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Descrição<textarea required maxLength={DESCRICAO_MAX} value={descricao} onChange={(event) => setDescricao(event.target.value)} disabled={pending} className={textareaClass} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        {mostraValor ? <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Valor (R$)<MoneyInput required value={valor} onValueChange={setValor} disabled={pending} className={fieldClass} /></label> : null}
        <div className="grid gap-1.5 text-xs font-medium text-text-secondary"><span id="orcamento-validade">Válido até</span><DatePicker aria-labelledby="orcamento-validade" value={validade} onChange={setValidade} required disabled={pending} /></div>
      </div>
      {isTechnician ? <p className="text-[11px] text-text-muted">{editando ? 'O valor não aparece para o técnico e continua o mesmo.' : 'Depois de registrado, o valor fica visível só para quem decide e para o administrador.'}</p> : null}
      {editando ? <p className="text-[11px] text-text-muted">Para mandar uma proposta revisada, use "Adicionar anexo" em Ver detalhes.</p> : <ArquivoInput label="PDF do orçamento (opcional)" accept="application/pdf,image/jpeg,image/png" file={anexo} onChange={setAnexo} disabled={pending} />}
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={pending} onClick={onClose} className={secondaryButton}>Cancelar</button>
        <button type="submit" disabled={pending || !nomeFornecedor || !descricao.trim() || (mostraValor && !valor) || !validade} className={primaryButton}>{pending ? 'Salvando…' : editando ? 'Salvar' : 'Registrar'}</button>
      </div>
    </form>
  </Modal>
}

function DecisaoModal({ alvo, decisao, porSistema, onClose }: { alvo: OrcamentoAlvo; decisao: Decisao; porSistema: boolean; onClose: () => void }) {
  const decidir = useDecidirOrcamento(alvo)
  const { orcamento, aprovar } = decisao
  const [motivo, setMotivo] = useState('')
  const [evidencia, setEvidencia] = useState<File | null>(null)
  const [nome, setNome] = useState('')
  const [cargo, setCargo] = useState('')
  const [semAssinatura, setSemAssinatura] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const canvasRef = useRef<SignatureCanvasHandle>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    try {
      const assinatura = porSistema ? await canvasRef.current?.toBlob() : null
      if (porSistema && !assinatura) { setErro('Assine antes de confirmar a decisão.'); return }
      await decidir.mutateAsync({ id: orcamento.id, aprovar, motivo, evidencia, assinatura, assinanteNome: nome, assinanteCargo: cargo })
      toast.success(aprovar ? 'Orçamento aprovado.' : 'Orçamento reprovado.')
      onClose()
    } catch (error) {
      setErro(orcamentoErrorMessage(error))
    }
  }

  const pending = decidir.isPending
  const faltando = (!aprovar && !motivo.trim()) || (porSistema ? semAssinatura || !nome.trim() : !evidencia)
  return <Modal title={aprovar ? 'Aprovar orçamento' : 'Reprovar orçamento'} description={porSistema ? 'A decisão fica registrada com a sua assinatura.' : 'Registre a decisão que o hospital enviou fora do sistema, com a evidência (e-mail, ofício ou foto).'} busy={pending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <div className="rounded-md border border-border bg-bg px-3 py-2 text-xs text-text-secondary"><p className="font-semibold text-text-primary">{orcamento.fornecedor} · {orcamentoTipoLabel(orcamento.tipo)}</p><p className="mt-0.5 break-words">{orcamento.descricao}</p>{orcamento.valor !== null && orcamento.valor !== undefined ? <p className="mt-0.5 font-semibold text-text-primary">{formatBRL(orcamento.valor)}</p> : null}</div>
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">{aprovar ? 'Observação (opcional)' : 'Motivo da reprovação'}<textarea required={!aprovar} maxLength={MOTIVO_MAX} value={motivo} onChange={(event) => setMotivo(event.target.value)} disabled={pending} className={textareaClass} /></label>
      {porSistema ? <>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Seu nome<input required maxLength={150} autoComplete="name" value={nome} onChange={(event) => setNome(event.target.value)} disabled={pending} className={fieldClass} /></label>
          <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Cargo (opcional)<input maxLength={100} value={cargo} onChange={(event) => setCargo(event.target.value)} disabled={pending} className={fieldClass} /></label>
        </div>
        <SignatureCanvas ref={canvasRef} label="Assinatura de quem decide" onChange={setSemAssinatura} disabled={pending} />
      </> : <ArquivoInput label="Evidência da decisão" required accept="application/pdf,image/jpeg,image/png" file={evidencia} onChange={setEvidencia} disabled={pending} />}
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={pending} onClick={onClose} className={secondaryButton}>Voltar</button>
        <button type="submit" disabled={pending || faltando} className={primaryButton}>{pending ? 'Enviando…' : aprovar ? 'Aprovar' : 'Reprovar'}</button>
      </div>
    </form>
  </Modal>
}

function CancelarModal({ alvo, orcamento, onClose }: { alvo: OrcamentoAlvo; orcamento: Orcamento; onClose: () => void }) {
  const cancelar = useCancelarOrcamento(alvo)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    try {
      await cancelar.mutateAsync({ id: orcamento.id, motivo })
      toast.success('Orçamento cancelado.')
      onClose()
    } catch (error) {
      setErro(orcamentoErrorMessage(error))
    }
  }
  return <Modal title="Cancelar orçamento" description={`${orcamento.fornecedor}: o orçamento sai da fila de aprovação. O registro fica no histórico.`} busy={cancelar.isPending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Motivo do cancelamento<textarea required maxLength={MOTIVO_MAX} value={motivo} onChange={(event) => setMotivo(event.target.value)} disabled={cancelar.isPending} className={textareaClass} /></label>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={cancelar.isPending} onClick={onClose} className={secondaryButton}>Voltar</button>
        <button type="submit" disabled={cancelar.isPending || !motivo.trim()} className={primaryButton}>{cancelar.isPending ? 'Cancelando…' : 'Cancelar orçamento'}</button>
      </div>
    </form>
  </Modal>
}

const campoLabels: Record<string, string> = { tipo: 'Tipo', fornecedor: 'Fornecedor', descricao: 'Descrição', valor: 'Valor', validade: 'Validade' }
function valorCampo(campo: string, value?: string | null) {
  if (value === null || value === undefined || value === '') return '—'
  if (campo === 'valor') return formatBRL(value)
  if (campo === 'validade') return formatDate(value)
  if (campo === 'tipo') return orcamentoTipoLabel(value)
  return value
}

/** Linha do histórico (V113): situação, edição com antes e depois, anexo adicionado ou removido. Tipo desconhecido: cru. */
function EventoHistorico({ evento }: { evento: OrcamentoEvento }) {
  const tipo = evento.tipo ?? 'situacao'
  // "Nome · data", como na linha do tempo do chamado; ator nulo = o sistema (#314)
  const quando = <span className="block text-[11px] text-text-muted">{evento.atorNome ?? 'Sistema'} · {formatDateTime(evento.ocorridoEm)}</span>
  if (tipo === 'edicao') return <li className="text-text-secondary"><span className="font-medium text-text-primary">Orçamento editado</span>{quando}
    {evento.alteracoes?.length ? <ul className="mt-0.5 space-y-0.5 text-[11px]">{evento.alteracoes.map((alteracao, index) => <li key={`${alteracao.campo}-${index}`} className="break-words">{campoLabels[alteracao.campo] ?? alteracao.campo}: <span className="line-through">{valorCampo(alteracao.campo, alteracao.antes)}</span> → {valorCampo(alteracao.campo, alteracao.depois)}</li>)}</ul> : null}</li>
  if (tipo === 'anexo_adicionado' || tipo === 'anexo_removido') return <li className="text-text-secondary"><span className="font-medium text-text-primary">{tipo === 'anexo_adicionado' ? 'Anexo adicionado' : 'Anexo removido'}</span>{evento.anexoNome ? `: ${evento.anexoNome}` : ''}{quando}</li>
  if (tipo !== 'situacao') return <li className="text-text-secondary"><span className="font-medium text-text-primary">{humanizarAcao(tipo)}</span>{quando}</li>
  return <li className="text-text-secondary"><span className="font-medium text-text-primary">{evento.de ? `${orcamentoSituacaoLabel(evento.de)} → ` : ''}{evento.para ? orcamentoSituacaoLabel(evento.para) : ''}</span>{quando}{evento.motivo ? <span className="block break-words text-[11px]">{evento.motivo}</span> : null}</li>
}

function AnexosOrcamento({ alvo, orcamento, podeAnexar, isAdmin, userId }: { alvo: OrcamentoAlvo; orcamento: Orcamento; podeAnexar: boolean; isAdmin: boolean; userId: string | null }) {
  const adicionar = useAdicionarAnexoOrcamento(alvo)
  const remover = useRemoverAnexoOrcamento(alvo)
  const [categoria, setCategoria] = useState<CategoriaAnexo>('cotacao')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const pendente = orcamento.situacao === 'pendente'
  const anexos = orcamento.anexos ?? []

  async function enviar() {
    if (!arquivo) return
    setErro(null)
    try {
      await adicionar.mutateAsync({ id: orcamento.id, file: arquivo, categoria })
      toast.success(pendente ? 'Anexo adicionado.' : 'Anexo adicionado como complemento, depois da decisão.')
      setArquivo(null)
      if (input.current) input.current.value = ''
    } catch (error) {
      setErro(orcamentoErrorMessage(error))
    }
  }

  async function tirar(anexoId: string, nome: string) {
    setErro(null)
    try {
      await remover.mutateAsync({ id: orcamento.id, anexoId })
      toast.success(`Anexo ${nome} removido.`)
    } catch (error) {
      setErro(orcamentoErrorMessage(error))
    }
  }

  return <div>
    <h4 className="text-xs font-semibold text-text-primary">Anexos</h4>
    {anexos.length === 0 ? <p className="mt-2 text-text-muted">{orcamento.anexoUrl ? '' : 'Nenhum anexo.'}{orcamento.anexoUrl ? <a href={orcamento.anexoUrl} target="_blank" rel="noreferrer" className={linkButton}>Abrir {orcamento.anexoNome ?? 'anexo'}</a> : null}</p>
      : <ul aria-label="Anexos do orçamento" className="mt-2 divide-y divide-border rounded-md border border-border">{anexos.map((anexo) => {
        const podeRemover = pendente && (isAdmin || (!!userId && anexo.adicionadoPor === userId))
        return <li key={anexo.id} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">{anexo.url ? <a href={anexo.url} target="_blank" rel="noreferrer" className={`${linkButton} break-all`}>{anexo.nome}</a> : <span className="break-all font-medium text-text-primary">{anexo.nome}</span>}<Badge>{categoriaAnexoLabel(anexo.categoria)}</Badge>{anexo.aposDecisao ? <Badge variant="info">Após a decisão</Badge> : null}</div>
            <p className="mt-0.5 text-[11px] text-text-muted">{[anexo.adicionadoPorNome, anexo.adicionadoEm ? formatDateTime(anexo.adicionadoEm) : null].filter(Boolean).join(' · ')}</p>
          </div>
          {podeRemover ? <button type="button" disabled={remover.isPending} onClick={() => void tirar(anexo.id, anexo.nome)} className="text-xs font-medium text-danger hover:underline disabled:opacity-50" aria-label={`Remover anexo ${anexo.nome}`}>Remover</button> : null}
        </li>
      })}</ul>}
    {podeAnexar ? <div className="mt-3 grid gap-2 rounded-md border border-dashed border-border p-3">
      <p className="text-[11px] text-text-muted">{pendente ? 'Adicione a cotação, uma proposta revisada ou outro documento.' : 'O orçamento já foi decidido: o anexo entra como complemento.'}</p>
      <div className="grid gap-2 sm:grid-cols-[10rem_1fr]">
        <Select size="sm" aria-label="Categoria do anexo" value={categoria} onChange={(next) => setCategoria(next as CategoriaAnexo)} options={CATEGORIAS_ANEXO.map((value) => ({ value, label: categoriaAnexoLabel(value) }))} />
        <input ref={input} type="file" aria-label="Arquivo do anexo" accept="application/pdf,image/jpeg,image/png" disabled={adicionar.isPending} onChange={(event) => setArquivo(event.target.files?.[0] ?? null)} className="text-xs text-text-secondary file:mr-3 file:h-9 file:rounded-md file:border file:border-border file:bg-bg file:px-3 file:text-xs file:font-medium file:text-text-primary" />
      </div>
      <div><button type="button" disabled={!arquivo || adicionar.isPending} onClick={() => void enviar()} className={secondaryButton}>{adicionar.isPending ? 'Enviando…' : 'Adicionar anexo'}</button></div>
    </div> : null}
    {erro ? <p role="alert" className="mt-2 text-xs text-danger">{erro}</p> : null}
  </div>
}

function DetalheModal({ alvo, id, isAdmin, podeAnexar, userId, onClose }: { alvo: OrcamentoAlvo; id: string; isAdmin: boolean; podeAnexar: boolean; userId: string | null; onClose: () => void }) {
  const detalhe = useOrcamentoDetalhe(id)
  const o = detalhe.data?.orcamento
  return <Modal title="Orçamento" description={o ? `${o.fornecedor} · ${orcamentoTipoLabel(o.tipo)}` : undefined} onClose={onClose}>
    {detalhe.isLoading ? <div aria-busy="true" aria-label="Carregando orçamento" className="h-32 animate-pulse rounded-md bg-bg" />
      : detalhe.isError || !o ? <p role="alert" className="text-xs text-danger">{orcamentoErrorMessage(detalhe.error, 'Não foi possível carregar o orçamento.')}</p>
      : <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-2"><Badge variant={orcamentoSituacaoTone(o.situacao)}>{orcamentoSituacaoLabel(o.situacao)}</Badge>{o.valor !== null && o.valor !== undefined ? <span className="text-sm font-semibold text-text-primary">{formatBRL(o.valor)}</span> : null}</div>
        <p className="break-words text-text-secondary">{o.descricao}</p>
        <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          <Item label="Válido até" value={formatDate(o.validade)} />
          <Item label="Registrado em" value={formatDateTime(o.registradoEm)} />
          {o.editadoEm ? <Item label="Editado em" value={formatDateTime(o.editadoEm)} /> : null}
          {o.decididoEm ? <Item label="Decidido em" value={`${formatDateTime(o.decididoEm)}${o.decisaoOrigem === 'externa' ? ' (decisão recebida fora do sistema)' : o.decisaoOrigem === 'sistema' ? ' (pelo sistema)' : ''}`} /> : null}
          {o.assinanteNome ? <Item label="Quem decidiu" value={`${o.assinanteNome}${o.assinanteCargo ? `, ${o.assinanteCargo}` : ''}`} /> : null}
          {o.motivo ? <Item label="Motivo" value={o.motivo} /> : null}
        </dl>
        {o.evidenciaUrl || o.assinaturaUrl ? <div className="flex flex-wrap gap-3">
          {o.evidenciaUrl ? <a href={o.evidenciaUrl} target="_blank" rel="noreferrer" className={linkButton}>Abrir evidência da decisão</a> : null}
          {o.assinaturaUrl ? <a href={o.assinaturaUrl} target="_blank" rel="noreferrer" className={linkButton}>Ver assinatura</a> : null}
        </div> : null}
        <AnexosOrcamento alvo={alvo} orcamento={o} podeAnexar={podeAnexar} isAdmin={isAdmin} userId={userId} />
        <div>
          <h4 className="text-xs font-semibold text-text-primary">Histórico</h4>
          {detalhe.data?.historico.length ? <ol className="mt-2 space-y-1.5">{[...detalhe.data.historico].sort((x, y) => Date.parse(x.ocorridoEm) - Date.parse(y.ocorridoEm)).map((evento, index) => <EventoHistorico key={`${evento.ocorridoEm}-${index}`} evento={evento} />)}</ol> : <p className="mt-2 text-text-muted">Sem eventos.</p>}
        </div>
      </div>}
  </Modal>
}

function Item({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-[11px] text-text-muted">{label}</dt><dd className="mt-0.5 break-words font-medium text-text-primary">{value}</dd></div>
}
