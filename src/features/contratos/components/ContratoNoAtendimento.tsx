import { useState, useSyncExternalStore, type FormEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { DatePicker } from '@/components/ui/DatePicker'
import { Field, Modal } from '@/components/ui/Modal'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { acionamentoErrorMessage, useAcionamentos, useAcionarContrato, type AcionamentoAlvo } from '../api/atendimento'
import { contatoDoSelo, useSeloEquipamento } from '../api/cobertura'
import { dataBr } from '../api/contratos'
import { CoberturaSelo } from './CoberturaSelo'

const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
// data local: em UTC o dia vira antes da meia-noite no Brasil
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/**
 * Story 38.3: no chamado e na OT de um equipamento coberto por contrato terceirizado vigente, o selo "Coberto por …" com o
 * contato do fornecedor; o administrador registra o acionamento do contrato (data, protocolo do fornecedor, observação) e
 * vê o histórico. O técnico vê o selo e o contato. Sem contrato (ou para o interno), a seção não aparece.
 */
export function ContratoNoAtendimento({ equipamentoId, alvo }: { equipamentoId?: string | null; alvo: AcionamentoAlvo }) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const roles = auth.user?.roles ?? []
  const isAdmin = roles.includes('admin_cliente')
  const podeVer = isAdmin || roles.includes('tecnico')
  const selo = useSeloEquipamento(equipamentoId ?? '', podeVer && Boolean(equipamentoId))
  const [acionando, setAcionando] = useState(false)
  if (!podeVer || !selo.data?.coberto) return null
  const s = selo.data

  return <section aria-label="Contrato de manutenção" className="rounded-lg border border-border bg-surface px-5 py-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-text-primary"><ShieldCheck aria-hidden="true" size={16} />Contrato de manutenção</h3>
        <div className="mt-2"><CoberturaSelo equipamentoId={equipamentoId} comContato linkContrato={isAdmin} /></div>
        <p className="mt-2 text-[11px] text-text-muted">Acione o fornecedor do contrato antes de contratar um serviço externo avulso. Serviço coberto não gera custo de orçamento.</p>
      </div>
      {isAdmin ? <button type="button" onClick={() => setAcionando(true)} className={primaryButton}>Registrar acionamento</button> : null}
    </div>
    {isAdmin ? <Historico alvo={alvo} /> : null}
    {acionando && s.contratoId ? <AcionarModal contratoId={s.contratoId} identificacao={s.identificacao ?? ''} contato={contatoDoSelo(s)} alvo={alvo} onClose={() => setAcionando(false)} /> : null}
  </section>
}

function Historico({ alvo }: { alvo: AcionamentoAlvo }) {
  const lista = useAcionamentos(alvo)
  const usuarios = useTenantUsers()
  const nomes = new Map((usuarios.data ?? []).map((u) => [u.id, u.nome]))
  if (lista.isLoading) return <div aria-busy="true" aria-label="Carregando acionamentos" className="mt-3 h-10 animate-pulse rounded-md bg-bg" />
  if (lista.isError) return <p role="alert" className="mt-3 text-xs text-danger">Não foi possível carregar os acionamentos. <button type="button" onClick={() => void lista.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p>
  if (!lista.data?.length) return <p className="mt-3 text-xs text-text-muted">Nenhum acionamento registrado.</p>
  return <ul aria-label="Acionamentos do contrato" className="mt-3 divide-y divide-border rounded-md border border-border">
    {lista.data.map((a) => <li key={a.id} className="px-3 py-2 text-xs text-text-secondary">
      <span className="font-medium text-text-primary">{dataBr(a.data)}</span>{a.protocolo ? <> · protocolo <span className="font-medium text-text-primary">{a.protocolo}</span></> : null} · {a.identificacao}
      {a.observacao ? <span className="mt-0.5 block break-words">{a.observacao}</span> : null}
      <span className="mt-0.5 block text-[11px] text-text-muted">{a.criadoPor ? nomes.get(a.criadoPor) ?? 'Usuário' : 'Sistema'} · {dataHora.format(new Date(a.criadoEm))}</span>
    </li>)}
  </ul>
}

function AcionarModal({ contratoId, identificacao, contato, alvo, onClose }: { contratoId: string; identificacao: string; contato: string; alvo: AcionamentoAlvo; onClose: () => void }) {
  const acionar = useAcionarContrato()
  const [data, setData] = useState(hoje())
  const [protocolo, setProtocolo] = useState('')
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    if (!data) { setErro('Informe a data do acionamento.'); return }
    try {
      await acionar.mutateAsync({ contratoId, ...(alvo.chamadoId ? { chamadoId: alvo.chamadoId } : { ordemTrabalhoId: alvo.ordemTrabalhoId }), data, protocolo: protocolo.trim() || null, observacao: observacao.trim() || null })
      toast.success('Acionamento registrado.')
      onClose()
    } catch (error) {
      setErro(acionamentoErrorMessage(error))
    }
  }

  return <Modal title="Registrar acionamento do contrato" description={`${identificacao}${contato ? ` · ${contato}` : ''}`} onClose={onClose} busy={acionar.isPending}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Data do acionamento"><DatePicker aria-label="Data do acionamento" value={data} max={hoje()} onChange={setData} /></Field>
        <Field label="Protocolo do fornecedor (opcional)"><input maxLength={60} className={inputClass} value={protocolo} onChange={(e) => setProtocolo(e.target.value)} placeholder="Número do atendimento" /></Field>
      </div>
      <Field label="Observação (opcional)"><textarea maxLength={500} rows={3} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={observacao} onChange={(e) => setObservacao(e.target.value)} /></Field>
      {erro ? <p role="alert" className="rounded-md border border-danger p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={acionar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="submit" disabled={acionar.isPending} className={primaryButton}>{acionar.isPending ? 'Registrando…' : 'Registrar acionamento'}</button></div>
    </form>
  </Modal>
}
