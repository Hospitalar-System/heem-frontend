import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { DatePicker } from '@/components/ui/DatePicker'
import { Checkbox } from '@/components/ui/Checkbox'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useHospitals } from '@/features/assets/api/assets'
import { FornecedorSelect } from '@/features/fornecedores/components/FornecedorSelect'
import type { FornecedorEscolhido } from '@/features/fornecedores/api/fornecedores'
import { formatMoneyInput, parseBRL } from '@/lib/money'
import { contratoErrorMessage, PERIODICIDADES, useSalvarContrato, type Contrato, type PeriodicidadeContrato } from '../api/contratos'

const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'

/**
 * Story 38.1: cadastro e edição do contrato de manutenção terceirizado. O contrato de prestação de serviço nasce na aba
 * Contrato de SLA do hospital: aqui só se editam valor, periodicidade, renovação, aviso e observações dele.
 */
export function ContratoFormModal({ contrato, hospitalInicial, onClose, onSaved }: { contrato?: Contrato; hospitalInicial?: string; onClose: () => void; onSaved?: (saved: Contrato) => void }) {
  const salvar = useSalvarContrato()
  const hospitais = useHospitals()
  const gerido = contrato?.geridoPeloSla ?? false
  const [identificacao, setIdentificacao] = useState(contrato?.identificacao ?? '')
  const [hospitalId, setHospitalId] = useState(contrato?.hospitalId ?? hospitalInicial ?? '')
  const [fornecedor, setFornecedor] = useState<FornecedorEscolhido | null>(contrato?.fornecedorId ? { id: contrato.fornecedorId, nome: contrato.fornecedorNome ?? '' } : null)
  const [inicio, setInicio] = useState(contrato?.vigenciaInicio ?? '')
  const [fim, setFim] = useState(contrato?.vigenciaFim ?? '')
  const [valor, setValor] = useState(contrato?.valor == null ? '' : formatMoneyInput(contrato.valor))
  const [periodicidade, setPeriodicidade] = useState<string>(contrato?.periodicidade ?? '')
  const [renovacao, setRenovacao] = useState(contrato?.renovacaoAutomatica ?? false)
  const [aviso, setAviso] = useState(contrato?.avisoDias == null ? '' : String(contrato.avisoDias))
  const [observacoes, setObservacoes] = useState(contrato?.observacoes ?? '')
  const [erro, setErro] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    if (!identificacao.trim()) { setErro('Informe a identificação do contrato.'); return }
    if (!contrato && !hospitalId) { setErro('Escolha o hospital.'); return }
    if (!gerido && !fornecedor?.id) { setErro('Escolha o fornecedor do contrato.'); return }
    if (!inicio || !fim) { setErro('Informe o início e o fim da vigência.'); return }
    if (fim < inicio) { setErro('A vigência termina antes de começar.'); return }
    const valorNum = valor.trim() === '' ? null : parseBRL(valor)
    if (valor.trim() !== '' && valorNum === null) { setErro('Valor inválido.'); return }
    if (valorNum !== null && !periodicidade) { setErro('Informe a periodicidade do valor.'); return }
    const avisoNum = aviso.trim() === '' ? null : Number(aviso)
    if (avisoNum !== null && (!Number.isInteger(avisoNum) || avisoNum < 0 || avisoNum > 365)) { setErro('O prazo de aviso vai de 0 a 365 dias.'); return }
    try {
      const saved = await salvar.mutateAsync({ id: contrato?.id, data: {
        tipo: contrato?.tipo ?? 'terceirizado', identificacao: identificacao.trim(), hospitalId: contrato?.hospitalId ?? hospitalId, fornecedorId: fornecedor?.id ?? null,
        vigenciaInicio: inicio, vigenciaFim: fim, valor: valorNum, periodicidade: valorNum === null ? null : (periodicidade as PeriodicidadeContrato),
        renovacaoAutomatica: renovacao, avisoDias: avisoNum, observacoes: observacoes.trim() || null,
      } })
      toast.success(contrato ? 'Contrato atualizado.' : 'Contrato cadastrado.')
      onSaved?.(saved)
      onClose()
    } catch (error) {
      setErro(contratoErrorMessage(error, 'Não foi possível salvar o contrato.'))
    }
  }

  return <Modal title={contrato ? 'Editar contrato' : 'Novo contrato de manutenção'} description={gerido ? 'Contrato de prestação de serviço: identificação e vigência mudam na aba Contrato de SLA do hospital.' : 'Contrato com um fornecedor externo que cobre equipamentos. Cada alteração fica no histórico.'} onClose={onClose} busy={salvar.isPending}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Identificação"><input autoFocus maxLength={100} disabled={gerido} className={inputClass} value={identificacao} onChange={(e) => setIdentificacao(e.target.value)} placeholder="Ex.: Contrato 045/2026" /></Field>
        <Field label="Hospital"><Select aria-label="Hospital" disabled={Boolean(contrato)} value={hospitalId} onChange={setHospitalId} placeholder="Escolha o hospital" options={(hospitais.data ?? []).map((h) => ({ value: h.id, label: h.nome }))} /></Field>
      </div>
      {gerido ? <p className="text-xs text-text-secondary">Fornecedor: não se aplica (a prestadora é a do SLA).</p> : <FornecedorSelect label="Fornecedor" required value={fornecedor} onChange={setFornecedor} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Início da vigência"><DatePicker aria-label="Início da vigência" disabled={gerido} value={inicio} onChange={setInicio} /></Field>
        <Field label="Fim da vigência"><DatePicker aria-label="Fim da vigência" disabled={gerido} value={fim} min={inicio || undefined} onChange={setFim} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor (opcional, informativo)"><MoneyInput aria-label="Valor do contrato" className={inputClass} value={valor} onValueChange={setValor} /></Field>
        <Field label="Periodicidade do valor"><Select aria-label="Periodicidade do valor" value={periodicidade} onChange={setPeriodicidade} placeholder="Escolha" options={PERIODICIDADES} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Aviso antes do fim (dias, opcional)"><input inputMode="numeric" aria-label="Aviso antes do fim em dias" className={inputClass} value={aviso} onChange={(e) => setAviso(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="Além de 30, 15 e 7 dias" /></Field>
        <Checkbox containerClassName="self-end pb-2" checked={renovacao} onCheckedChange={setRenovacao} label="Renovação automática" />
      </div>
      <Field label="Observações (opcional)"><textarea maxLength={1000} rows={2} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} /></Field>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="submit" disabled={salvar.isPending} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar contrato'}</button></div>
    </form>
  </Modal>
}
