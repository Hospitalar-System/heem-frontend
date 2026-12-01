import { useState } from 'react'
import { parseDecimal } from '@/lib/money'
import { toast } from 'sonner'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { CATEGORIA_LABEL, getEstoqueErrorMessage, useSalvarItem, useSalvarUnidade } from '../api/estoque'
import type { CategoriaItem, ItemEstoque, ModoControle, UnidadeEstoque } from '../types'
import { inputClass, primaryButton, secondaryButton } from './estoque-ui'

const texto = (value: string) => (value.trim() ? value.trim() : null)
const categorias = (Object.keys(CATEGORIA_LABEL) as CategoriaItem[]).map((value) => ({ value, label: CATEGORIA_LABEL[value] }))

/** Cadastro do item (30.2). O modo de controle só se escolhe na criação. */
export function ItemForm({ item, onClose }: { item?: ItemEstoque; onClose: () => void }) {
  const salvar = useSalvarItem()
  const [nome, setNome] = useState(item?.nome ?? '')
  const [categoria, setCategoria] = useState<string>(item?.categoria ?? '')
  const [unidade, setUnidade] = useState(item?.unidade ?? 'un')
  const [modo, setModo] = useState<ModoControle | ''>(item?.modoControle ?? '')
  const [codigo, setCodigo] = useState(item?.codigoInterno ?? '')
  const [fabricante, setFabricante] = useState(item?.fabricante ?? '')
  const [modelo, setModelo] = useState(item?.modelo ?? '')
  const [fornecedor, setFornecedor] = useState(item?.fornecedorHabitual ?? '')
  const [minimo, setMinimo] = useState(item?.estoqueMinimo === null || item?.estoqueMinimo === undefined ? '' : String(item.estoqueMinimo))
  const [volta, setVolta] = useState(item?.voltaAoEstoque ?? false)
  const [ativo, setAtivo] = useState(item?.ativo ?? true)
  const [erro, setErro] = useState('')

  async function submit() {
    setErro('')
    if (!nome.trim()) { setErro('Informe o nome do item.'); return }
    if (!categoria) { setErro('Escolha a categoria.'); return }
    if (!unidade.trim()) { setErro('Informe a unidade de medida.'); return }
    if (!modo) { setErro('Escolha o modo de controle.'); return }
    const estoqueMinimo = minimo.trim() ? (parseDecimal(minimo, 3) ?? Number.NaN) : null
    if (estoqueMinimo !== null && (Number.isNaN(estoqueMinimo) || estoqueMinimo < 0)) { setErro('O estoque mínimo não pode ser negativo.'); return }
    try {
      await salvar.mutateAsync({ id: item?.id, data: { nome: nome.trim(), categoria: categoria as CategoriaItem, unidade: unidade.trim(), modoControle: modo, codigoInterno: texto(codigo), fabricante: texto(fabricante), modelo: texto(modelo), fornecedorHabitual: texto(fornecedor), estoqueMinimo, voltaAoEstoque: volta, ...(item ? { ativo } : {}) } })
      toast.success(item ? 'Item atualizado.' : 'Item cadastrado.')
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível salvar o item.')
      setErro(message)
      toast.error(message)
    }
  }

  return <Modal title={item ? 'Editar item' : 'Novo item'} description="Peças, insumos, ferramentas e equipamentos reserva. O saldo vem das entradas e transferências." onClose={onClose} busy={salvar.isPending}>
    <div className="space-y-4">
      <Field label="Nome"><input autoFocus className={inputClass} value={nome} onChange={(e) => setNome(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Categoria"><Select aria-label="Categoria" value={categoria} onChange={setCategoria} placeholder="Selecione" options={categorias} /></Field>
        <Field label="Unidade de medida"><input className={inputClass} value={unidade} onChange={(e) => setUnidade(e.target.value)} placeholder="un, cx, m…" /></Field>
      </div>
      <fieldset className="space-y-2" disabled={Boolean(item)}>
        <legend className="mb-1.5 text-xs font-medium text-text-secondary">Modo de controle{item ? ' (não muda depois do cadastro)' : ''}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {([['identificado', 'Por unidade', 'Cada unidade tem identidade: número de série, patrimônio ou etiqueta.'], ['quantidade', 'Por quantidade', 'Consumível controlado pelo saldo.']] as const).map(([value, label, help]) => (
            <label key={value} className={`flex cursor-pointer gap-2 rounded-md border p-3 text-xs ${modo === value ? 'border-primary bg-primary/5' : 'border-border'} ${item ? 'cursor-not-allowed opacity-70' : ''}`}>
              <input type="radio" name="modoControle" value={value} checked={modo === value} onChange={() => setModo(value)} className="mt-0.5 size-4 accent-primary" />
              <span><span className="block font-semibold text-text-primary">{label}</span><span className="text-text-muted">{help}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código interno (opcional)"><input className={inputClass} value={codigo} onChange={(e) => setCodigo(e.target.value)} /></Field>
        <Field label="Estoque mínimo (opcional)"><input inputMode="decimal" className={inputClass} value={minimo} onChange={(e) => setMinimo(e.target.value)} /></Field>
        <Field label="Fabricante (opcional)"><input className={inputClass} value={fabricante} onChange={(e) => setFabricante(e.target.value)} /></Field>
        <Field label="Modelo (opcional)"><input className={inputClass} value={modelo} onChange={(e) => setModelo(e.target.value)} /></Field>
      </div>
      <Field label="Fornecedor habitual (opcional)"><input className={inputClass} value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} /></Field>
      <Checkbox label="Volta ao estoque após o uso" description="Peça provisória ou equipamento reserva: fica com o técnico até a devolução." containerClassName="text-xs text-text-primary" checked={volta} onCheckedChange={setVolta} />
      {item ? <Checkbox label="Item ativo" containerClassName="text-xs text-text-primary" checked={ativo} onCheckedChange={setAtivo} /> : null}
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={salvar.isPending} onClick={() => void submit()} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar item'}</button></div>
    </div>
  </Modal>
}

/** Unidade de item identificado: série, patrimônio e etiqueta opcionais, únicos no cliente. A etiqueta é a que o cliente já usa. */
export function UnidadeForm({ itemId, unidade, onClose }: { itemId: string; unidade?: UnidadeEstoque; onClose: () => void }) {
  const salvar = useSalvarUnidade()
  const [serie, setSerie] = useState(unidade?.numeroSerie ?? '')
  const [patrimonio, setPatrimonio] = useState(unidade?.patrimonio ?? '')
  const [etiqueta, setEtiqueta] = useState(unidade?.etiqueta ?? '')
  const [ativo, setAtivo] = useState(unidade?.ativo ?? true)
  const [erro, setErro] = useState('')
  async function submit() {
    setErro('')
    try {
      await salvar.mutateAsync({ id: unidade?.id, itemId, data: { numeroSerie: texto(serie), patrimonio: texto(patrimonio), etiqueta: texto(etiqueta), ...(unidade ? { ativo } : {}) } })
      toast.success(unidade ? 'Unidade atualizada.' : 'Unidade cadastrada.')
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível salvar a unidade.')
      setErro(message)
      toast.error(message)
    }
  }
  return <Modal title={unidade ? 'Editar unidade' : 'Nova unidade'} description="A etiqueta é a que o cliente já usa; o sistema não gera etiqueta própria. Depois do cadastro, a unidade entra no estoque por uma entrada." onClose={onClose} busy={salvar.isPending}>
    <div className="space-y-4">
      <Field label="Número de série"><input autoFocus className={inputClass} value={serie} onChange={(e) => setSerie(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Patrimônio"><input className={inputClass} value={patrimonio} onChange={(e) => setPatrimonio(e.target.value)} /></Field>
        <Field label="Etiqueta"><input className={inputClass} value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} /></Field>
      </div>
      {unidade ? <Checkbox label="Unidade ativa" containerClassName="text-xs text-text-primary" checked={ativo} onCheckedChange={setAtivo} /> : null}
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={salvar.isPending} onClick={() => void submit()} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar unidade'}</button></div>
    </div>
  </Modal>
}
