import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import { DatePicker } from '@/components/ui/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { parseDecimal } from '@/lib/money'
import { useSlaPolicy } from '../api/sla-policy'
import {
  contratoSlaErrorMessage, formatPrazo, SEVERIDADES_CONTRATO, severidadeContratoLabels, useContratosSla, useSalvarContratoSla,
  type ContratoSla, type PrazoContrato,
} from '../api/sla-contracts'

const fieldClass = 'h-9 w-full rounded-md border border-border bg-bg px-3 text-xs text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const primaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg disabled:opacity-50'
const dataBr = (iso: string) => iso.split('-').reverse().join('/')

/** Horas digitadas ("4", "0,5", "1.5") em minutos; null se inválido. */
function horasParaMin(texto: string): number | null {
  const n = parseDecimal(texto, 2) ?? Number.NaN
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.round(n * 60)
}
const minParaHoras = (min: number) => String(Math.round((min / 60) * 100) / 100).replace('.', ',')

/**
 * Story 35.1: contratos de SLA do hospital (só o Admin do Cliente). O contrato vigente vale para os chamados abertos no
 * período; sem ele, vale a política do cliente. Alterar um contrato não muda os chamados já abertos.
 */
export function HospitalSlaContracts({ hospitalId }: { hospitalId: string }) {
  const contratos = useContratosSla(hospitalId)
  const [form, setForm] = useState<ContratoSla | 'novo' | null>(null)
  const lista = contratos.data ?? []
  const vigente = lista.find((c) => c.vigenteHoje)

  return <section aria-labelledby="sla-contratos-title" className="rounded-lg border border-border bg-surface p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="sla-contratos-title" className="text-sm font-semibold text-text-primary">Contrato de SLA</h2>
        <p className="mt-1 max-w-2xl text-xs text-text-muted">{vigente ? `Hoje vale: ${vigente.identificacao}, até ${dataBr(vigente.vigenciaFim)}.` : 'Sem contrato vigente: os chamados deste hospital seguem a política do cliente (Configurações > Política de SLA).'} A política usada fica gravada em cada chamado na abertura.</p>
      </div>
      <button type="button" onClick={() => setForm('novo')} className={primaryButton}><Plus aria-hidden="true" size={14} />Novo contrato</button>
    </div>
    {contratos.isLoading ? <div aria-busy="true" aria-label="Carregando contratos" className="mt-4 h-24 animate-pulse rounded-md bg-bg" />
      : contratos.isError ? <p role="alert" className="mt-4 text-xs text-danger">Não foi possível carregar os contratos. <button type="button" onClick={() => void contratos.refetch()} className="font-medium text-primary hover:underline">Tentar novamente</button></p>
      : lista.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-border px-4 py-6 text-center text-xs text-text-muted">Nenhum contrato cadastrado.</p>
      : <ul className="mt-4 divide-y divide-border">{lista.map((c) => <li key={c.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-text-primary">{c.identificacao}</span>{c.vigenteHoje ? <Badge variant="success">Vigente</Badge> : !c.ativo ? <Badge variant="muted">Inativo</Badge> : <Badge>Fora da vigência</Badge>}</div>
          <p className="mt-0.5 text-[11px] text-text-muted">{dataBr(c.vigenciaInicio)} a {dataBr(c.vigenciaFim)}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] sm:grid-cols-4">{SEVERIDADES_CONTRATO.map((s) => {
            const p = c.prazos.find((prazo) => prazo.severidade.toLowerCase() === s)
            return <div key={s}><dt className="text-text-muted">{severidadeContratoLabels[s]}</dt><dd className="font-medium text-text-primary">{p ? `${formatPrazo(p.atendimentoMin)} / ${formatPrazo(p.resolucaoMin)}` : '—'}</dd></div>
          })}</dl>
        </div>
        <button type="button" onClick={() => setForm(c)} className="self-start text-xs font-medium text-primary hover:underline" aria-label={`Editar ${c.identificacao}`}>Editar</button>
      </li>)}</ul>}
    <p className="mt-3 text-[11px] text-text-muted">Prazos: atendimento / resolução. <ContratosManutencaoLink hospitalId={hospitalId} /></p>
    {form ? <ContratoModal hospitalId={hospitalId} contrato={form === 'novo' ? null : form} onClose={() => setForm(null)} /> : null}
  </section>
}

/** Story 38.1: o contrato de SLA é o de prestação de serviço; os demais contratos de manutenção ficam em Configurações. */
function ContratosManutencaoLink({ hospitalId }: { hospitalId: string }) {
  const inRouter = useInRouterContext()
  const to = `/settings/cadastros/contratos?hospitalId=${hospitalId}`
  const className = 'font-medium text-primary hover:underline'
  return inRouter ? <Link to={to} className={className}>Ver os contratos de manutenção deste hospital</Link> : <a href={to} className={className}>Ver os contratos de manutenção deste hospital</a>
}

function ContratoModal({ hospitalId, contrato, onClose }: { hospitalId: string; contrato: ContratoSla | null; onClose: () => void }) {
  const salvar = useSalvarContratoSla(hospitalId)
  const politica = useSlaPolicy()
  // Novo contrato começa com os prazos da política do cliente.
  const base = (s: string): PrazoContrato | undefined => contrato?.prazos.find((p) => p.severidade.toLowerCase() === s)
    ?? politica.data?.find((p) => p.severidade.toLowerCase() === s)
  const [identificacao, setIdentificacao] = useState(contrato?.identificacao ?? '')
  const [inicio, setInicio] = useState(contrato?.vigenciaInicio ?? '')
  const [fim, setFim] = useState(contrato?.vigenciaFim ?? '')
  const [ativo, setAtivo] = useState(contrato?.ativo ?? true)
  const [prazos, setPrazos] = useState<Record<string, { atendimento: string; resolucao: string }> | null>(null)
  const valores = prazos ?? Object.fromEntries(SEVERIDADES_CONTRATO.map((s) => {
    const p = base(s)
    return [s, { atendimento: p ? minParaHoras(p.atendimentoMin) : '', resolucao: p ? minParaHoras(p.resolucaoMin) : '' }]
  }))
  const [erro, setErro] = useState<string | null>(null)
  const mudar = (s: string, campo: 'atendimento' | 'resolucao', valor: string) => setPrazos({ ...valores, [s]: { ...valores[s], [campo]: valor } })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    if (!identificacao.trim()) { setErro('Informe a identificação do contrato.'); return }
    if (!inicio || !fim || fim < inicio) { setErro('Informe o início e o fim da vigência (fim igual ou depois do início).'); return }
    const lista: PrazoContrato[] = []
    for (const s of SEVERIDADES_CONTRATO) {
      const atendimentoMin = horasParaMin(valores[s].atendimento)
      const resolucaoMin = horasParaMin(valores[s].resolucao)
      if (atendimentoMin === null || resolucaoMin === null) { setErro(`Informe os prazos de ${severidadeContratoLabels[s]} em horas (ex.: 4 ou 0,5).`); return }
      if (resolucaoMin < atendimentoMin) { setErro(`${severidadeContratoLabels[s]}: a resolução deve ser igual ou maior que o atendimento.`); return }
      lista.push({ severidade: s, atendimentoMin, resolucaoMin })
    }
    try {
      await salvar.mutateAsync({ id: contrato?.id, identificacao: identificacao.trim(), vigenciaInicio: inicio, vigenciaFim: fim, prazos: lista, ...(contrato ? { ativo } : {}) })
      toast.success(contrato ? 'Contrato atualizado. Vale para os chamados abertos daqui em diante.' : 'Contrato cadastrado.')
      onClose()
    } catch (error) {
      setErro(contratoSlaErrorMessage(error))
    }
  }

  const pending = salvar.isPending
  return <Modal title={contrato ? 'Editar contrato de SLA' : 'Novo contrato de SLA'} description="Prazos em horas, por severidade. Alterar o contrato não muda os chamados já abertos." busy={pending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Identificação<input maxLength={100} required value={identificacao} onChange={(event) => setIdentificacao(event.target.value)} placeholder="Ex.: Contrato 045/2026" className={fieldClass} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5 text-xs font-medium text-text-secondary"><span id="contrato-inicio">Início da vigência</span><DatePicker size="sm" aria-labelledby="contrato-inicio" value={inicio} onChange={setInicio} required /></div>
        <div className="grid gap-1.5 text-xs font-medium text-text-secondary"><span id="contrato-fim">Fim da vigência</span><DatePicker size="sm" aria-labelledby="contrato-fim" value={fim} min={inicio || undefined} onChange={setFim} required /></div>
      </div>
      <fieldset className="rounded-md border border-border p-3">
        <legend className="px-1 text-xs font-medium text-text-secondary">Prazos (horas)</legend>
        <div className="grid grid-cols-[1fr_5.5rem_5.5rem] items-center gap-2 text-xs">
          <span /><span className="text-[11px] text-text-muted">Atendimento</span><span className="text-[11px] text-text-muted">Resolução</span>
          {SEVERIDADES_CONTRATO.map((s) => <div key={s} className="contents">
            <span className="font-medium text-text-primary">{severidadeContratoLabels[s]}</span>
            <input inputMode="decimal" aria-label={`Atendimento ${severidadeContratoLabels[s]} em horas`} value={valores[s].atendimento} onChange={(event) => mudar(s, 'atendimento', event.target.value)} className={fieldClass} />
            <input inputMode="decimal" aria-label={`Resolução ${severidadeContratoLabels[s]} em horas`} value={valores[s].resolucao} onChange={(event) => mudar(s, 'resolucao', event.target.value)} className={fieldClass} />
          </div>)}
        </div>
      </fieldset>
      {contrato ? <Checkbox checked={ativo} onChange={(event) => setAtivo(event.target.checked)} label="Contrato ativo" /> : null}
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={pending} onClick={onClose} className={secondaryButton}>Cancelar</button>
        <button type="submit" disabled={pending} className={primaryButton}>{pending ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  </Modal>
}
