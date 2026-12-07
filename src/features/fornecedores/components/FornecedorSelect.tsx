import { Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { maskCnpj } from '@/lib/br-documents'
import { nomeDoFornecedor, useFornecedoresBusca, type Fornecedor, type FornecedorEscolhido } from '../api/fornecedores'
import { FornecedorFormModal } from './FornecedorFormModal'

const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 pr-9 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60'

/**
 * Story 37.1: campo de fornecedor que sugere enquanto digita (só ativos, até 8) e oferece "+ Novo fornecedor" ali mesmo.
 * Combobox acessível (setas, Enter, Esc). `value` com `id: null` é o texto livre antigo: continua valendo até alguém
 * escolher um cadastrado. Quem não é administrador não consulta fornecedores (a API é do Admin): use um campo de texto.
 */
export function FornecedorSelect({ value, onChange, label = 'Fornecedor', disabled = false, required = false }: { value: FornecedorEscolhido | null; onChange: (value: FornecedorEscolhido | null) => void; label?: string; disabled?: boolean; required?: boolean }) {
  const uid = useId()
  const listId = `${uid}-lista`
  const [texto, setTexto] = useState(value?.nome ?? '')
  const [termo, setTermo] = useState('')
  const [aberto, setAberto] = useState(false)
  const [ativa, setAtiva] = useState(0)
  const [novo, setNovo] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const busca = useFornecedoresBusca(termo, aberto)
  const opcoes = busca.data ?? []
  // a última linha é sempre "+ Novo fornecedor"
  const total = opcoes.length + 1

  useEffect(() => { if (!aberto) setTexto(value?.nome ?? '') }, [value, aberto])
  useEffect(() => {
    if (!termo) return
    const timer = setTimeout(() => setAtiva(0), 0)
    return () => clearTimeout(timer)
  }, [termo])
  useEffect(() => {
    if (!aberto) return
    const fora = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setAberto(false) }
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [aberto])

  const escolher = (f: Fornecedor) => { onChange({ id: f.id, nome: nomeDoFornecedor(f) }); setTexto(nomeDoFornecedor(f)); setAberto(false) }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') { event.preventDefault(); setAberto(true); setAtiva((i) => Math.min(i + 1, total - 1)) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setAtiva((i) => Math.max(i - 1, 0)) }
    else if (event.key === 'Escape' && aberto) { event.stopPropagation(); event.preventDefault(); setAberto(false) }
    else if (event.key === 'Enter' && aberto) {
      event.preventDefault()
      if (ativa < opcoes.length) escolher(opcoes[ativa])
      else setNovo(true)
    }
  }

  return <div ref={ref} className="relative grid gap-1.5 text-xs font-medium text-text-secondary">
    <label htmlFor={`${uid}-input`}>{label}</label>
    <div className="relative">
      <input
        id={`${uid}-input`}
        role="combobox"
        aria-expanded={aberto}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={aberto ? `${uid}-op-${ativa}` : undefined}
        autoComplete="off"
        required={required && !value}
        disabled={disabled}
        maxLength={150}
        placeholder="Digite para buscar o fornecedor"
        className={inputClass}
        value={texto}
        onFocus={() => setAberto(true)}
        onChange={(event) => { setTexto(event.target.value); setTermo(event.target.value.trim()); setAberto(true) }}
        onKeyDown={onKeyDown}
      />
      {value && !disabled ? <button type="button" aria-label="Limpar fornecedor" onClick={() => { onChange(null); setTexto(''); setTermo('') }} className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-text-muted hover:bg-surface hover:text-text-primary"><X size={14} /></button> : null}
    </div>
    {value && value.id === null ? <span className="text-[11px] font-normal text-text-muted">Texto livre, sem cadastro. Escolha um fornecedor da lista para vincular.</span> : null}
    {aberto ? <ul id={listId} role="listbox" aria-label="Fornecedores" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-md border border-border bg-surface py-1 shadow-lg">
      {busca.isError ? <li role="presentation" className="px-3 py-2 text-xs text-danger">Não foi possível buscar os fornecedores.</li> : null}
      {!busca.isError && !busca.isLoading && opcoes.length === 0 ? <li role="presentation" className="px-3 py-2 text-xs font-normal text-text-muted">Nenhum fornecedor encontrado.</li> : null}
      {opcoes.map((f, i) => <li key={f.id} id={`${uid}-op-${i}`} role="option" aria-selected={i === ativa} onMouseEnter={() => setAtiva(i)} onMouseDown={(event) => { event.preventDefault(); escolher(f) }} className={`cursor-pointer px-3 py-2 text-sm font-normal text-text-primary ${i === ativa ? 'bg-bg' : ''}`}><span className="block font-medium">{nomeDoFornecedor(f)}</span><span className="block text-[11px] text-text-muted">{maskCnpj(f.cnpj)}{f.nomeFantasia ? ` · ${f.razaoSocial}` : ''}</span></li>)}
      <li id={`${uid}-op-${opcoes.length}`} role="option" aria-selected={ativa === opcoes.length} onMouseEnter={() => setAtiva(opcoes.length)} onMouseDown={(event) => { event.preventDefault(); setNovo(true) }} className={`flex cursor-pointer items-center gap-2 border-t border-border px-3 py-2 text-sm font-medium text-primary ${ativa === opcoes.length ? 'bg-bg' : ''}`}><Plus aria-hidden="true" size={14} />Novo fornecedor</li>
    </ul> : null}
    {/* fora do formulário de quem usa o campo: formulário não pode ficar dentro de formulário */}
    {novo ? createPortal(<FornecedorFormModal nomeInicial={termo} onClose={() => { setNovo(false); setAberto(false) }} onSaved={(f) => escolher(f)} />, document.body) : null}
  </div>
}
