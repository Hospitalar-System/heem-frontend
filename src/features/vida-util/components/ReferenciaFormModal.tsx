import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useCategories } from '@/features/assets/api/categories'
import { ANOS_MAX, ANOS_MIN, FONTES, fonteLabels, NIVEIS, nivelLabels, rotuloDaReferencia, useSalvarReferencia, vidaUtilErrorMessage, type Nivel, type ReferenciaVidaUtil } from '../api/vida-util'

const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'

/** Cadastro e edição de referência de vida útil (Story 32.7). Na edição só anos, fonte e observação mudam: a chave não. */
export function ReferenciaFormModal({ referencia, onClose }: { referencia?: ReferenciaVidaUtil; onClose: () => void }) {
  const salvar = useSalvarReferencia()
  const categorias = useCategories({ ativa: true }, !referencia)
  const [nivel, setNivel] = useState<Nivel>('marca_modelo')
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [anos, setAnos] = useState(referencia ? String(referencia.anos) : '')
  const [fonte, setFonte] = useState(referencia?.fonte ?? 'manual')
  const [observacao, setObservacao] = useState(referencia?.observacao ?? '')
  const [erro, setErro] = useState('')
  const [erroAnos, setErroAnos] = useState('')

  const usaMarca = nivel !== 'categoria'
  const usaModelo = nivel === 'marca_modelo'
  const usaCategoria = nivel !== 'marca_modelo'
  const fontes = [...FONTES.map((f) => ({ value: f, label: fonteLabels[f] })), ...(referencia && !FONTES.includes(referencia.fonte as (typeof FONTES)[number]) ? [{ value: referencia.fonte, label: referencia.fonte }] : [])]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    setErroAnos('')
    const n = Number(anos)
    if (anos.trim() === '' || !Number.isInteger(n) || n < ANOS_MIN || n > ANOS_MAX) { setErroAnos(`Informe um número inteiro de ${ANOS_MIN} a ${ANOS_MAX} anos.`); return }
    if (!referencia) {
      if (usaMarca && !marca.trim()) { setErro('Informe a marca.'); return }
      if (usaModelo && !modelo.trim()) { setErro('Informe o modelo.'); return }
      if (usaCategoria && !categoriaId) { setErro('Escolha a categoria.'); return }
    }
    try {
      await salvar.mutateAsync({ id: referencia?.id, data: {
        marca: referencia ? null : usaMarca ? marca.trim() : null, modelo: referencia ? null : usaModelo ? modelo.trim() : null,
        categoriaId: referencia ? null : usaCategoria ? categoriaId : null, anos: n, fonte, observacao: observacao.trim() || null,
      } })
      toast.success(referencia ? 'Referência atualizada.' : 'Referência cadastrada.')
      onClose()
    } catch (error) {
      setErro(vidaUtilErrorMessage(error, 'Não foi possível salvar a referência.'))
    }
  }

  return <Modal title={referencia ? 'Editar referência' : 'Nova referência'} description={referencia ? `${rotuloDaReferencia(referencia)}. A marca, o modelo e a categoria não mudam: para outra combinação, cadastre uma nova referência.` : 'Vale para os equipamentos que ainda não têm a vida útil informada. Cada alteração fica no histórico.'} onClose={onClose} busy={salvar.isPending}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      {!referencia ? <>
        <Field label="Vale para"><Select aria-label="Vale para" value={nivel} onChange={(v) => setNivel(v as Nivel)} options={NIVEIS.map((n) => ({ value: n, label: nivelLabels[n] }))} /></Field>
        {usaMarca ? <div className={usaModelo ? 'grid gap-4 sm:grid-cols-2' : ''}>
          <Field label="Marca"><input autoFocus maxLength={100} className={inputClass} value={marca} onChange={(e) => setMarca(e.target.value)} /></Field>
          {usaModelo ? <Field label="Modelo"><input maxLength={100} className={inputClass} value={modelo} onChange={(e) => setModelo(e.target.value)} /></Field> : null}
        </div> : null}
        {usaCategoria ? <Field label="Categoria"><Select aria-label="Categoria" value={categoriaId} onChange={setCategoriaId} placeholder={categorias.isPending ? 'Carregando…' : 'Escolha a categoria'} options={(categorias.data ?? []).map((c) => ({ value: c.id, label: c.nome }))} /></Field> : null}
        <p className="-mt-2 text-[11px] text-text-muted">Marca e modelo comparam sem diferença de acento, maiúsculas e espaços.</p>
      </> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vida útil (anos)" error={erroAnos}><input autoFocus={Boolean(referencia)} type="number" inputMode="numeric" min={ANOS_MIN} max={ANOS_MAX} step={1} aria-invalid={erroAnos ? true : undefined} className={inputClass} value={anos} onChange={(e) => setAnos(e.target.value)} /></Field>
        <Field label="Fonte"><Select aria-label="Fonte" value={fonte} onChange={setFonte} options={fontes} /></Field>
      </div>
      <Field label="Observação (opcional)"><textarea maxLength={500} rows={2} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={observacao} onChange={(e) => setObservacao(e.target.value)} /></Field>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="submit" disabled={salvar.isPending} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar referência'}</button></div>
    </form>
  </Modal>
}
