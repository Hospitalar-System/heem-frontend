import { FileText, History, Paperclip, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FornecedorSelect } from '@/features/fornecedores/components/FornecedorSelect'
import type { FornecedorEscolhido } from '@/features/fornecedores/api/fornecedores'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { DatePicker } from '@/components/ui/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { Select } from '@/components/ui/Select'
import { formatBRL, parseBRL } from '@/lib/money'
import { vidaUtilTexto } from '@/features/vida-util/api/vida-util'
import {
  custoErrorMessage, origemCustoLabel, tipoCustoLabel, TIPOS_CUSTO, useAquisicao, useAquisicaoHistorico, useCancelarLancamento, useCustosDoEquipamento,
  useLancamentoHistorico, useSalvarAquisicao, useSalvarLancamento, type Aquisicao, type HistoricoCampo, type Lancamento, type TipoCusto,
} from '../api/custos'

const fieldClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const textareaClass = 'min-h-20 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const primaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const linkButton = 'text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
const labelClass = 'grid gap-1.5 text-xs font-medium text-text-secondary'

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(date)
}
function formatDateTime(value?: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return '—'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
}
const moneyText = (value?: number | null) => (value === null || value === undefined ? '' : String(value.toFixed(2)).replace('.', ','))

const campoLabels: Record<string, string> = {
  valorAquisicao: 'Valor de aquisição', dataAquisicao: 'Data de aquisição', fornecedor: 'Fornecedor', vidaUtilAnos: 'Vida útil (anos)', notaFiscalId: 'Nota fiscal',
  tipo: 'Tipo', valor: 'Valor', data: 'Data', descricao: 'Descrição', ordemTrabalhoId: 'OT', chamadoId: 'Chamado', cancelado: 'Cancelado',
}
function valorCampo(campo: string, value?: string | null) {
  if (value === null || value === undefined || value === '') return '—'
  if (campo === 'valor' || campo === 'valorAquisicao') return formatBRL(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value)
  if (campo === 'tipo') return tipoCustoLabel(value)
  return value
}

/**
 * Stories 32.1/32.2: custos do equipamento, só para o Admin do Cliente. Aquisição com a depreciação linear (vida útil
 * informada ou 10 anos de padrão) e os lançamentos de manutenção (manuais e automáticos), com anexos, edição com
 * histórico e cancelamento com motivo no lugar de excluir.
 */
export function EquipmentCostsSection({ equipmentId }: { equipmentId: string }) {
  return <div className="grid gap-4 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.4fr)]">
    <AquisicaoCard equipmentId={equipmentId} />
    <LancamentosCard equipmentId={equipmentId} />
  </div>
}

function AquisicaoCard({ equipmentId }: { equipmentId: string }) {
  const query = useAquisicao(equipmentId)
  const [editar, setEditar] = useState(false)
  const [historico, setHistorico] = useState(false)
  const a = query.data
  return <section aria-labelledby="aquisicao-title" className="rounded-lg border border-border bg-surface p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <h3 id="aquisicao-title" className="text-sm font-semibold text-text-primary">Aquisição e vida útil</h3>
      {a ? <div className="flex items-center gap-3"><button type="button" onClick={() => setHistorico(true)} className={linkButton}>Histórico</button><button type="button" onClick={() => setEditar(true)} className={secondaryButton}>Editar</button></div> : null}
    </div>
    {query.isLoading ? <div aria-busy="true" aria-label="Carregando aquisição" className="mt-4 h-32 animate-pulse rounded-md bg-bg" />
      : query.isError || !a ? <p role="alert" className="mt-4 text-xs text-danger">{custoErrorMessage(query.error, 'Não foi possível carregar a aquisição.')} <button type="button" onClick={() => void query.refetch()} className={linkButton}>Tentar novamente</button></p>
      : <>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          <Info label="Valor de aquisição" value={formatBRL(a.valorAquisicao)} />
          <Info label="Data de aquisição" value={formatDate(a.dataAquisicao)} />
          <div className="min-w-0"><dt className="text-[11px] text-text-muted">Fornecedor</dt><dd className="mt-0.5 break-words font-medium text-text-primary">{a.fornecedorId && a.fornecedor ? <Link to={`/settings/cadastros/fornecedores/${a.fornecedorId}`} className="underline decoration-dotted underline-offset-4 hover:text-primary">{a.fornecedor}</Link> : a.fornecedor || '—'}</dd></div>
          <Info label="Vida útil" value={vidaUtilTexto(a)} />
          <Info label="Valor depreciado hoje" value={formatBRL(a.valorDepreciado)} />
          <Info label="Valor contábil" value={a.valorAquisicao !== null && a.valorAquisicao !== undefined && a.valorDepreciado !== null && a.valorDepreciado !== undefined ? formatBRL(Math.max(0, a.valorAquisicao - a.valorDepreciado)) : '—'} />
        </dl>
        {a.vidaUtilDecorridaPercentual !== null && a.vidaUtilDecorridaPercentual !== undefined ? <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2 text-[11px] text-text-secondary"><span>Vida útil decorrida</span><span className="font-semibold text-text-primary">{numero.format(a.vidaUtilDecorridaPercentual)}%</span></div>
          <div role="progressbar" aria-label="Vida útil decorrida" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(a.vidaUtilDecorridaPercentual)} className="mt-1.5 h-2 overflow-hidden rounded-full bg-bg"><div className={`h-full rounded-full ${a.vidaUtilEsgotada ? 'bg-danger' : 'bg-primary'}`} style={{ width: `${Math.min(100, Math.max(0, a.vidaUtilDecorridaPercentual))}%` }} /></div>
          {a.vidaUtilEsgotada ? <p className="mt-2"><Badge variant="danger">Vida útil esgotada</Badge></p> : null}
        </div> : <p className="mt-4 text-[11px] text-text-muted">Informe o valor e a data de aquisição para calcular a depreciação (linear, sem valor residual).</p>}
      </>}
    {editar && a ? <AquisicaoModal equipmentId={equipmentId} aquisicao={a} onClose={() => setEditar(false)} /> : null}
    {historico ? <HistoricoAquisicaoModal equipmentId={equipmentId} onClose={() => setHistorico(false)} /> : null}
  </section>
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-[11px] text-text-muted">{label}</dt><dd className="mt-0.5 break-words font-medium text-text-primary">{value}</dd></div>
}

function AquisicaoModal({ equipmentId, aquisicao, onClose }: { equipmentId: string; aquisicao: Aquisicao; onClose: () => void }) {
  const salvar = useSalvarAquisicao(equipmentId)
  const [valor, setValor] = useState(moneyText(aquisicao.valorAquisicao))
  const [data, setData] = useState(aquisicao.dataAquisicao ?? '')
  const [fornecedor, setFornecedor] = useState<FornecedorEscolhido | null>(aquisicao.fornecedor ? { id: aquisicao.fornecedorId ?? null, nome: aquisicao.fornecedor } : null)
  const [vidaUtil, setVidaUtil] = useState(aquisicao.vidaUtilInformadaAnos ? String(aquisicao.vidaUtilInformadaAnos) : '')
  const [erro, setErro] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    const valorNumero = valor.trim() ? parseBRL(valor) : null
    if (valor.trim() && valorNumero === null) { setErro('Valor inválido: use reais com até 2 casas (ex.: 85.000,00).'); return }
    const anos = vidaUtil.trim() ? Number(vidaUtil) : null
    if (anos !== null && (!Number.isInteger(anos) || anos < 1 || anos > 50)) { setErro('A vida útil vai de 1 a 50 anos.'); return }
    try {
      await salvar.mutateAsync({ valorAquisicao: valorNumero, dataAquisicao: data || null, fornecedor: fornecedor?.nome.trim() || null, fornecedorId: fornecedor?.id ?? null, vidaUtilAnos: anos, notaFiscalId: aquisicao.notaFiscalId ?? null })
      toast.success('Aquisição salva.')
      onClose()
    } catch (error) {
      setErro(custoErrorMessage(error))
    }
  }

  return <Modal title="Aquisição e vida útil" description="Cada campo alterado fica no histórico. Sem vida útil informada, o cálculo usa 10 anos." busy={salvar.isPending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>Valor de aquisição (R$)<MoneyInput value={valor} onValueChange={setValor} className={fieldClass} /></label>
        <div className={labelClass}><span id="aquisicao-data">Data de aquisição</span><DatePicker aria-labelledby="aquisicao-data" value={data} onChange={setData} /></div>
        <FornecedorSelect value={fornecedor} onChange={setFornecedor} disabled={salvar.isPending} />
        <label className={labelClass}>Vida útil (anos)<input inputMode="numeric" placeholder={String(aquisicao.vidaUtilAnos)} value={vidaUtil} onChange={(event) => setVidaUtil(event.target.value.replace(/\D/g, ''))} className={fieldClass} /></label>
      </div>
      <p className="-mt-2 text-[11px] text-text-muted">Em branco, vale a referência de marca, modelo ou categoria (em Configurações, Regras do cliente) ou o padrão de 10 anos.</p>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button>
        <button type="submit" disabled={salvar.isPending} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  </Modal>
}

function HistoricoLista({ itens, loading, error }: { itens?: HistoricoCampo[]; loading: boolean; error: boolean }) {
  if (loading) return <div aria-busy="true" aria-label="Carregando histórico" className="h-24 animate-pulse rounded-md bg-bg" />
  if (error) return <p role="alert" className="text-xs text-danger">Não foi possível carregar o histórico.</p>
  if (!itens?.length) return <p className="text-xs text-text-muted">Nenhuma alteração registrada.</p>
  return <ol className="space-y-2 text-xs">{[...itens].sort((a, b) => Date.parse(b.alteradoEm) - Date.parse(a.alteradoEm)).map((item, index) => <li key={`${item.alteradoEm}-${item.campo}-${index}`} className="rounded-md border border-border px-3 py-2">
    <p className="font-medium text-text-primary">{campoLabels[item.campo] ?? item.campo}: <span className="text-text-secondary">{valorCampo(item.campo, item.valorAntigo)}</span> → {valorCampo(item.campo, item.valorNovo)}</p>
    {item.motivo ? <p className="mt-0.5 break-words text-text-secondary">Motivo: {item.motivo}</p> : null}
    <p className="mt-0.5 text-[11px] text-text-muted">{formatDateTime(item.alteradoEm)}</p>
  </li>)}</ol>
}

function HistoricoAquisicaoModal({ equipmentId, onClose }: { equipmentId: string; onClose: () => void }) {
  const query = useAquisicaoHistorico(equipmentId, true)
  return <Modal title="Histórico da aquisição" onClose={onClose}><HistoricoLista itens={query.data} loading={query.isLoading} error={query.isError} /></Modal>
}

function LancamentosCard({ equipmentId }: { equipmentId: string }) {
  const query = useCustosDoEquipamento(equipmentId)
  const [form, setForm] = useState<Lancamento | 'novo' | null>(null)
  const [cancelar, setCancelar] = useState<Lancamento | null>(null)
  const [historico, setHistorico] = useState<Lancamento | null>(null)
  // Cancelados vão para o fim (ajuste da Gislene); a ordem do servidor vale dentro de cada grupo.
  const lancamentos = [...(query.data?.lancamentos ?? [])].sort((a, b) => Number(a.cancelado) - Number(b.cancelado))
  return <section aria-labelledby="lancamentos-title" className="rounded-lg border border-border bg-surface p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 id="lancamentos-title" className="text-sm font-semibold text-text-primary">Custos de manutenção</h3>
        <p className="mt-1 text-xs text-text-muted">Custo acumulado: <strong className="text-sm font-semibold text-text-primary">{query.data ? formatBRL(query.data.custoAcumulado) : '—'}</strong></p>
      </div>
      <button type="button" onClick={() => setForm('novo')} className={primaryButton}><Plus aria-hidden="true" size={14} />Lançar custo</button>
    </div>
    {query.isLoading ? <div aria-busy="true" aria-label="Carregando custos" className="mt-4 h-24 animate-pulse rounded-md bg-bg" />
      : query.isError ? <p role="alert" className="mt-4 text-xs text-danger">{custoErrorMessage(query.error, 'Não foi possível carregar os custos.')} <button type="button" onClick={() => void query.refetch()} className={linkButton}>Tentar novamente</button></p>
      : lancamentos.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-border px-4 py-5 text-center text-xs text-text-muted">Nenhum custo lançado. Peças baixadas do estoque e orçamentos aprovados entram aqui sozinhos.</p>
      : <ul className="mt-4 divide-y divide-border">{lancamentos.map((l) => <li key={l.id} className={`flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 ${l.cancelado ? 'opacity-70' : ''}`}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-sm font-semibold ${l.cancelado ? 'text-text-muted line-through' : 'text-text-primary'}`}>{formatBRL(l.valor)}</span>
            <Badge>{tipoCustoLabel(l.tipo)}</Badge>
            {l.origem !== 'manual' ? <Badge variant="info">{origemCustoLabel(l.origem)}</Badge> : null}
            {l.cancelado ? <Badge variant="muted">Cancelado</Badge> : null}
          </div>
          <p className="mt-1 break-words text-xs text-text-secondary">{[l.descricao, l.fornecedor].filter(Boolean).join(' · ') || 'Sem descrição'}</p>
          <p className="mt-0.5 text-[11px] text-text-muted">{formatDate(l.data)}{l.quantidade ? ` · qtd. ${numero.format(l.quantidade)}` : ''}</p>
          {l.cancelado && l.motivoCancelamento ? <p className="mt-0.5 break-words text-[11px] text-text-secondary">Motivo do cancelamento: {l.motivoCancelamento}</p> : null}
          {l.anexos.length ? <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">{l.anexos.map((anexo) => <li key={anexo.id}><a href={anexo.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"><Paperclip aria-hidden="true" size={11} />{anexo.nome}</a></li>)}</ul> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setHistorico(l)} className={linkButton} aria-label={`Histórico do custo de ${formatDate(l.data)}`}><History aria-hidden="true" size={13} className="inline" /> Histórico</button>
          {!l.cancelado ? <>
            <button type="button" onClick={() => setForm(l)} className={linkButton} aria-label={`Editar custo de ${formatDate(l.data)}`}>Editar</button>
            <button type="button" onClick={() => setCancelar(l)} className="text-xs font-medium text-danger hover:underline" aria-label={`Cancelar custo de ${formatDate(l.data)}`}>Cancelar</button>
          </> : null}
        </div>
      </li>)}</ul>}
    {form ? <LancamentoModal equipmentId={equipmentId} lancamento={form === 'novo' ? null : form} onClose={() => setForm(null)} /> : null}
    {cancelar ? <CancelarLancamentoModal equipmentId={equipmentId} lancamento={cancelar} onClose={() => setCancelar(null)} /> : null}
    {historico ? <HistoricoLancamentoModal lancamento={historico} onClose={() => setHistorico(null)} /> : null}
  </section>
}

function LancamentoModal({ equipmentId, lancamento, onClose }: { equipmentId: string; lancamento: Lancamento | null; onClose: () => void }) {
  const salvar = useSalvarLancamento(equipmentId)
  const [tipo, setTipo] = useState<TipoCusto>((TIPOS_CUSTO as readonly string[]).includes(lancamento?.tipo ?? '') ? lancamento?.tipo as TipoCusto : 'peca')
  const [valor, setValor] = useState(moneyText(lancamento?.valor))
  const [data, setData] = useState(lancamento?.data ?? '')
  const [fornecedor, setFornecedor] = useState(lancamento?.fornecedor ?? '')
  const [descricao, setDescricao] = useState(lancamento?.descricao ?? '')
  const [anexos, setAnexos] = useState<File[]>([])
  const [erro, setErro] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    const valorNumero = parseBRL(valor)
    if (valorNumero === null) { setErro('Valor inválido: use reais com até 2 casas (ex.: 350,00).'); return }
    try {
      await salvar.mutateAsync({
        id: lancamento?.id, anexos, tipo, valor: valorNumero, data, fornecedor: fornecedor.trim() || null, descricao: descricao.trim() || null,
        ordemTrabalhoId: lancamento?.ordemTrabalhoId ?? null, chamadoId: lancamento?.chamadoId ?? null, notaFiscalId: lancamento?.notaFiscalId ?? null,
      })
      toast.success(lancamento ? 'Custo atualizado.' : 'Custo lançado.')
      onClose()
    } catch (error) {
      setErro(custoErrorMessage(error))
    }
  }

  const pending = salvar.isPending
  return <Modal title={lancamento ? 'Editar custo' : 'Lançar custo'} description={lancamento ? 'As alterações ficam no histórico do lançamento.' : 'Custo de manutenção deste equipamento.'} busy={pending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>Tipo<Select value={tipo} onChange={(next) => setTipo(next as TipoCusto)} options={TIPOS_CUSTO.map((value) => ({ value, label: tipoCustoLabel(value) }))} /></label>
        <label className={labelClass}>Valor (R$)<MoneyInput required value={valor} onValueChange={setValor} disabled={pending} className={fieldClass} /></label>
        <div className={labelClass}><span id="lancamento-data">Data</span><DatePicker aria-labelledby="lancamento-data" required value={data} onChange={setData} disabled={pending} /></div>
        <label className={labelClass}>Fornecedor (opcional)<input maxLength={150} value={fornecedor} onChange={(event) => setFornecedor(event.target.value)} disabled={pending} className={fieldClass} /></label>
      </div>
      <label className={labelClass}>Descrição (opcional)<textarea maxLength={500} value={descricao} onChange={(event) => setDescricao(event.target.value)} disabled={pending} className={textareaClass} /></label>
      <label className={labelClass}>Anexos (orçamento, contrato, comprovante)
        <input type="file" multiple accept="application/pdf,image/jpeg,image/png" disabled={pending} onChange={(event) => setAnexos(Array.from(event.target.files ?? []))} className="text-xs text-text-secondary file:mr-3 file:h-9 file:rounded-md file:border file:border-border file:bg-bg file:px-3 file:text-xs file:font-medium file:text-text-primary" />
        {anexos.length ? <span className="flex flex-wrap gap-2 text-[11px] text-text-muted">{anexos.map((file) => <span key={file.name} className="inline-flex items-center gap-1"><FileText aria-hidden="true" size={11} />{file.name}</span>)}</span> : null}
      </label>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={pending} onClick={onClose} className={secondaryButton}>Cancelar</button>
        <button type="submit" disabled={pending || !valor || !data} className={primaryButton}>{pending ? 'Salvando…' : lancamento ? 'Salvar' : 'Lançar'}</button>
      </div>
    </form>
  </Modal>
}

function CancelarLancamentoModal({ equipmentId, lancamento, onClose }: { equipmentId: string; lancamento: Lancamento; onClose: () => void }) {
  const cancelar = useCancelarLancamento(equipmentId)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    try {
      await cancelar.mutateAsync({ id: lancamento.id, motivo })
      toast.success('Custo cancelado. Ele sai dos totais e fica no histórico.')
      onClose()
    } catch (error) {
      setErro(custoErrorMessage(error))
    }
  }
  return <Modal title="Cancelar custo" description={`${formatBRL(lancamento.valor)} de ${formatDate(lancamento.data)}: o lançamento não é excluído, sai dos totais e fica no histórico.`} busy={cancelar.isPending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className={labelClass}>Motivo do cancelamento<textarea required maxLength={300} value={motivo} onChange={(event) => setMotivo(event.target.value)} disabled={cancelar.isPending} className={textareaClass} /></label>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={cancelar.isPending} onClick={onClose} className={secondaryButton}>Voltar</button>
        <button type="submit" disabled={cancelar.isPending || !motivo.trim()} className={primaryButton}>{cancelar.isPending ? 'Cancelando…' : 'Cancelar custo'}</button>
      </div>
    </form>
  </Modal>
}

function HistoricoLancamentoModal({ lancamento, onClose }: { lancamento: Lancamento; onClose: () => void }) {
  const query = useLancamentoHistorico(lancamento.id)
  return <Modal title="Histórico do custo" description={`${tipoCustoLabel(lancamento.tipo)} · ${formatDate(lancamento.data)} · lançado em ${formatDateTime(lancamento.criadoEm)}`} onClose={onClose}>
    <HistoricoLista itens={query.data} loading={query.isLoading} error={query.isError} />
  </Modal>
}
