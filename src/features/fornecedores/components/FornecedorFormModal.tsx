import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Field, Modal } from '@/components/ui/Modal'
import { isValidCnpj, maskCnpj, onlyDigits } from '@/lib/br-documents'
import { fornecedorErrorMessage, useSalvarFornecedor, type Fornecedor } from '../api/fornecedores'

const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'

/** Cadastro e edição de fornecedor (Story 37.1), em modal: serve a tela de Fornecedores e o "+ Novo fornecedor" dos campos. */
export function FornecedorFormModal({ fornecedor, nomeInicial, onClose, onSaved }: { fornecedor?: Fornecedor; nomeInicial?: string; onClose: () => void; onSaved?: (saved: Fornecedor) => void }) {
  const salvar = useSalvarFornecedor()
  const [razaoSocial, setRazaoSocial] = useState(fornecedor?.razaoSocial ?? nomeInicial ?? '')
  const [nomeFantasia, setNomeFantasia] = useState(fornecedor?.nomeFantasia ?? '')
  const [cnpj, setCnpj] = useState(maskCnpj(fornecedor?.cnpj ?? ''))
  const [categoria, setCategoria] = useState(fornecedor?.categoria ?? '')
  const [contatoNome, setContatoNome] = useState(fornecedor?.contatoNome ?? '')
  const [contatoEmail, setContatoEmail] = useState(fornecedor?.contatoEmail ?? '')
  const [contatoTelefone, setContatoTelefone] = useState(fornecedor?.contatoTelefone ?? '')
  const [observacao, setObservacao] = useState(fornecedor?.observacao ?? '')
  const [ativo, setAtivo] = useState(fornecedor?.ativo ?? true)
  const [erro, setErro] = useState('')
  const [erroCnpj, setErroCnpj] = useState('')
  const limpo = (v: string) => v.trim() || null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // o envio de um modal em portal ainda sobe pela árvore do React até o formulário de quem o abriu
    event.stopPropagation()
    setErro('')
    setErroCnpj('')
    if (!razaoSocial.trim()) { setErro('Informe a razão social.'); return }
    if (!isValidCnpj(cnpj)) { setErroCnpj('CNPJ inválido: confira os dígitos.'); return }
    try {
      const saved = await salvar.mutateAsync({ id: fornecedor?.id, data: {
        razaoSocial: razaoSocial.trim(), nomeFantasia: limpo(nomeFantasia), cnpj: onlyDigits(cnpj), categoria: limpo(categoria), contatoNome: limpo(contatoNome),
        contatoEmail: limpo(contatoEmail), contatoTelefone: limpo(contatoTelefone), observacao: limpo(observacao), ...(fornecedor ? { ativo } : {}),
      } })
      toast.success(fornecedor ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado.')
      onSaved?.(saved)
      onClose()
    } catch (error) {
      const message = fornecedorErrorMessage(error, 'Não foi possível salvar o fornecedor.')
      const code = (error as { response?: { data?: { code?: string } } }).response?.data?.code
      if (code === 'CNPJ_INVALIDO' || code === 'FORNECEDOR_DUPLICADO') setErroCnpj(message)
      else setErro(message)
    }
  }

  return <Modal title={fornecedor ? 'Editar fornecedor' : 'Novo fornecedor'} description="O CNPJ é único no cliente. Cada alteração fica no histórico." onClose={onClose} busy={salvar.isPending}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <Field label="Razão social"><input autoFocus maxLength={150} className={inputClass} value={razaoSocial} onChange={(e) => setRazaoSocial(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CNPJ" error={erroCnpj}><input inputMode="numeric" placeholder="00.000.000/0000-00" aria-invalid={erroCnpj ? true : undefined} className={inputClass} value={cnpj} onChange={(e) => setCnpj(maskCnpj(e.target.value))} /></Field>
        <Field label="Nome fantasia (opcional)"><input maxLength={150} className={inputClass} value={nomeFantasia} onChange={(e) => setNomeFantasia(e.target.value)} /></Field>
      </div>
      <Field label="Categoria (opcional)"><input maxLength={60} placeholder="Ex.: peças, serviço externo" className={inputClass} value={categoria} onChange={(e) => setCategoria(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Contato"><input maxLength={120} className={inputClass} value={contatoNome} onChange={(e) => setContatoNome(e.target.value)} /></Field>
        <Field label="E-mail"><input type="email" maxLength={150} className={inputClass} value={contatoEmail} onChange={(e) => setContatoEmail(e.target.value)} /></Field>
        <Field label="Telefone"><input type="tel" maxLength={30} className={inputClass} value={contatoTelefone} onChange={(e) => setContatoTelefone(e.target.value)} /></Field>
      </div>
      <Field label="Observação (opcional)"><textarea maxLength={500} rows={2} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={observacao} onChange={(e) => setObservacao(e.target.value)} /></Field>
      {fornecedor ? <label className="flex items-center gap-2 text-xs text-text-primary"><input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />Fornecedor ativo (aparece nas escolhas)</label> : null}
      {erro ? <p role="alert" className="rounded-md border border-danger p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="submit" disabled={salvar.isPending} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar fornecedor'}</button></div>
    </form>
  </Modal>
}
