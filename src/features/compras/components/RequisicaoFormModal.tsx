import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useHospitals } from '@/features/assets/api/assets'
import { formatQtd, useItensEstoque } from '@/features/estoque/api/estoque'
import { inputClass, primaryButton, secondaryButton } from '@/features/estoque/components/estoque-ui'
import { parseDecimal } from '@/lib/money'
import { requisicaoErrorMessage, useSalvarRequisicao, useSugestaoRequisicao, type Requisicao } from '../api/requisicoes'

export interface LinhaRequisicao { itemId: string; nome: string; unidade: string; quantidade: string; observacao: string; sugerida?: number | null }

const paraTexto = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','))

const linhasDaRequisicao = (r: Requisicao): LinhaRequisicao[] => r.itens.map((i) => ({ itemId: i.itemId, nome: i.nome ?? 'Item', unidade: i.unidade ?? '', quantidade: paraTexto(i.quantidadePedida), observacao: i.observacao ?? '', sugerida: i.quantidadeSugerida }))

/**
 * Story 37.2: "Pedir compra" a partir de um item abaixo do mínimo (lista de itens e alertas). Busca a quantidade sugerida
 * (mínimo menos saldo) e só então abre o formulário já preenchido, que a pessoa pode ajustar.
 */
export function PedirCompraModal({ itemIds, onClose, onSaved }: { itemIds: string[]; onClose: () => void; onSaved?: (r: Requisicao) => void }) {
  const sugestao = useSugestaoRequisicao(itemIds)
  if (sugestao.isError) return <Modal title="Pedir compra" onClose={onClose}><p role="alert" className="text-sm text-danger">Não foi possível calcular a quantidade sugerida.</p><div className="mt-4 flex justify-end"><button type="button" onClick={onClose} className={secondaryButton}>Fechar</button></div></Modal>
  if (!sugestao.data) return <Modal title="Pedir compra" onClose={onClose}><p role="status" className="text-sm text-text-secondary">Calculando a quantidade sugerida…</p></Modal>
  const inicial: LinhaRequisicao[] = sugestao.data.map((s) => ({ itemId: s.itemId, nome: s.nome, unidade: s.unidade, quantidade: paraTexto(s.quantidadeSugerida), observacao: '', sugerida: s.quantidadeSugerida }))
  return <RequisicaoFormModal inicial={inicial} onClose={onClose} onSaved={onSaved} />
}

/** Cria ou edita o rascunho: itens com quantidade ajustável, justificativa e hospital opcional. */
export function RequisicaoFormModal({ requisicao, inicial = [], onClose, onSaved }: { requisicao?: Requisicao; inicial?: LinhaRequisicao[]; onClose: () => void; onSaved?: (r: Requisicao) => void }) {
  const salvar = useSalvarRequisicao()
  const catalogo = useItensEstoque({ ativo: true })
  const hospitais = useHospitals()
  const [linhas, setLinhas] = useState<LinhaRequisicao[]>(requisicao ? linhasDaRequisicao(requisicao) : inicial)
  const [hospitalId, setHospitalId] = useState(requisicao?.hospitalId ?? '')
  const [justificativa, setJustificativa] = useState(requisicao?.justificativa ?? '')
  const [erro, setErro] = useState('')
  const idsNasLinhas = useMemo(() => new Set(linhas.map((l) => l.itemId)), [linhas])
  const disponiveis = useMemo(() => (catalogo.data ?? []).filter((i) => !idsNasLinhas.has(i.id)), [catalogo.data, idsNasLinhas])
  const mudar = (itemId: string, campo: 'quantidade' | 'observacao', valor: string) => setLinhas((atual) => atual.map((l) => (l.itemId === itemId ? { ...l, [campo]: valor } : l)))

  function adicionar(itemId: string) {
    const item = catalogo.data?.find((i) => i.id === itemId)
    if (item) setLinhas((atual) => [...atual, { itemId: item.id, nome: item.nome, unidade: item.unidade, quantidade: '', observacao: '' }])
  }

  async function enviar() {
    setErro('')
    if (linhas.length === 0) { setErro('Escolha pelo menos um item.'); return }
    const itens: { itemId: string; quantidade: number | null; observacao: string | null }[] = []
    for (const l of linhas) {
      const quantidade = parseDecimal(l.quantidade, 3)
      if (quantidade === null || !(quantidade > 0)) { setErro(`Informe a quantidade de "${l.nome}".`); return }
      itens.push({ itemId: l.itemId, quantidade, observacao: l.observacao.trim() || null })
    }
    try {
      const salva = await salvar.mutateAsync({ id: requisicao?.id, data: { hospitalId: hospitalId || null, justificativa: justificativa.trim() || null, itens } })
      toast.success(requisicao ? 'Requisição atualizada.' : `Requisição ${salva.codigo} criada em rascunho.`)
      onSaved?.(salva)
      onClose()
    } catch (error) {
      setErro(requisicaoErrorMessage(error, 'Não foi possível salvar a requisição.'))
    }
  }

  return <Modal title={requisicao ? `Editar ${requisicao.codigo}` : 'Nova requisição de compra'} description="Fica em rascunho até você enviar para aprovação." onClose={onClose} busy={salvar.isPending}>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs font-medium text-text-secondary">Itens</legend>
        {linhas.length === 0 ? <p className="text-xs text-text-muted">Nenhum item ainda. Adicione abaixo.</p> : null}
        {linhas.map((l) => <div key={l.itemId} className="rounded-md border border-border p-3">
          <div className="flex items-start justify-between gap-2"><p className="min-w-0 break-words text-sm font-medium text-text-primary">{l.nome}</p><button type="button" aria-label={`Remover ${l.nome}`} onClick={() => setLinhas((atual) => atual.filter((x) => x.itemId !== l.itemId))} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-text-muted hover:bg-surface hover:text-danger"><Trash2 size={14} aria-hidden="true" /></button></div>
          <div className="mt-2 grid gap-2 sm:grid-cols-[9rem_1fr]">
            <Field label={`Quantidade${l.unidade ? ` (${l.unidade})` : ''}`}><input inputMode="decimal" aria-label={`Quantidade de ${l.nome}`} className={inputClass} value={l.quantidade} onChange={(e) => mudar(l.itemId, 'quantidade', e.target.value)} /></Field>
            <Field label="Observação (opcional)"><input maxLength={300} aria-label={`Observação de ${l.nome}`} className={inputClass} value={l.observacao} onChange={(e) => mudar(l.itemId, 'observacao', e.target.value)} /></Field>
          </div>
          {l.sugerida !== null && l.sugerida !== undefined ? <p className="mt-1 text-[11px] text-text-muted">Sugerido: {formatQtd(l.sugerida)} {l.unidade} (mínimo menos saldo).</p> : null}
        </div>)}
        <label className="block space-y-1.5 text-xs font-medium text-text-secondary"><span>Adicionar item</span>
          <Select aria-label="Adicionar item" value="" onChange={adicionar} placeholder="Escolha um item" options={disponiveis.map((i) => ({ value: i.id, label: i.codigoInterno ? `${i.nome} (${i.codigoInterno})` : i.nome }))} />
        </label>
      </fieldset>
      <label className="block space-y-1.5 text-xs font-medium text-text-secondary"><span>Hospital (opcional)</span>
        <Select aria-label="Hospital" value={hospitalId} onChange={setHospitalId} options={[{ value: '', label: 'Sem hospital específico' }, ...(hospitais.data ?? []).map((h) => ({ value: h.id, label: h.nome }))]} />
      </label>
      <Field label="Justificativa (opcional)"><textarea maxLength={500} rows={3} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} /></Field>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="submit" disabled={salvar.isPending} className={primaryButton}>{salvar.isPending ? 'Salvando…' : requisicao ? 'Salvar alterações' : 'Criar rascunho'}</button></div>
    </form>
  </Modal>
}
