import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { parseDecimal } from '@/lib/money'
import { Checkbox } from '@/components/ui/Checkbox'
import { DatePicker } from '@/components/ui/DatePicker'
import {
  caminhoDoLocal, descricaoUnidade, formatQtd, getEstoqueErrorMessage, novoClientId, useItensEstoque, useLocaisEstoque,
  useLocalizacaoUnidades, useRegistrarEntrada, useRegistrarTransferencia, useSaldosEstoque, useUnidadesEstoque,
} from '../api/estoque'
import type { ItemEstoque } from '../types'
import { inputClass, primaryButton, secondaryButton } from './estoque-ui'

const texto = (value: string) => (value.trim() ? value.trim() : null)
const numero = (value: string) => (value.trim() ? (parseDecimal(value, 3) ?? Number.NaN) : null)

function ItemSelect({ value, onChange, itens }: { value: string; onChange: (id: string) => void; itens: ItemEstoque[] }) {
  return <Field label="Item"><Select aria-label="Item" value={value} onChange={onChange} placeholder="Selecione o item" options={itens.map((i) => ({ value: i.id, label: i.codigoInterno ? `${i.nome} (${i.codigoInterno})` : i.nome }))} /></Field>
}

function UnidadesEscolha({ itemId, localId, emEstoque, selecionadas, onChange }: { itemId: string; localId?: string; emEstoque: boolean; selecionadas: string[]; onChange: (ids: string[]) => void }) {
  const unidades = useUnidadesEstoque(itemId)
  const localizacao = useLocalizacaoUnidades(itemId)
  const onde = useMemo(() => new Map((localizacao.data ?? []).map((l) => [l.unidadeId, l.localId])), [localizacao.data])
  // 30.5: com o técnico ou instalada não entra por entrada (volta pela devolução).
  const ocupada = useMemo(() => new Set((localizacao.data ?? []).filter((l) => l.situacao === 'com_tecnico' || l.situacao === 'instalada').map((l) => l.unidadeId)), [localizacao.data])
  // Entrada: só as que estão fora do estoque. Transferência: só as que estão na origem.
  const opcoes = (unidades.data ?? []).filter((u) => u.ativo && (emEstoque ? Boolean(localId) && onde.get(u.id) === localId : !onde.get(u.id) && !ocupada.has(u.id)))
  if (unidades.isLoading || localizacao.isLoading) return <p className="text-xs text-text-muted">Carregando unidades…</p>
  if (opcoes.length === 0) return <p className="rounded-md border border-border p-3 text-xs text-text-muted">{emEstoque ? (localId ? 'Nenhuma unidade deste item está no local de origem.' : 'Escolha o local de origem.') : 'Nenhuma unidade fora do estoque. Cadastre a unidade no item antes da entrada.'}</p>
  return <fieldset className="space-y-2"><legend className="mb-1.5 text-xs font-medium text-text-secondary">Unidades</legend>
    <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">
      {opcoes.map((u) => <Checkbox key={u.id} label={descricaoUnidade(u)} containerClassName="text-xs text-text-primary" checked={selecionadas.includes(u.id)} onCheckedChange={(on) => onChange(on ? [...selecionadas, u.id] : selecionadas.filter((id) => id !== u.id))} />)}
    </div>
  </fieldset>
}

/** Entrada (só o Admin): local de destino, quantidade ou unidades, valor de compra, fornecedor, NF em texto, lote e validade. */
export function EntradaModal({ item, onClose }: { item?: ItemEstoque; onClose: () => void }) {
  const itens = useItensEstoque({ ativo: true })
  const locais = useLocaisEstoque(true)
  const todosLocais = useLocaisEstoque()
  const registrar = useRegistrarEntrada()
  const [clientId] = useState(novoClientId)
  const [itemId, setItemId] = useState(item?.id ?? '')
  const escolhido = item ?? itens.data?.find((i) => i.id === itemId)
  const [destino, setDestino] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [unidades, setUnidades] = useState<string[]>([])
  const [valor, setValor] = useState('')
  const [fornecedor, setFornecedor] = useState(item?.fornecedorHabitual ?? '')
  const [nota, setNota] = useState('')
  const [lote, setLote] = useState('')
  const [validade, setValidade] = useState('')
  const [erro, setErro] = useState('')
  const mapa = useMemo(() => new Map((todosLocais.data ?? []).map((l) => [l.id, l])), [todosLocais.data])
  const identificado = escolhido?.modoControle === 'identificado'

  async function salvar() {
    setErro('')
    if (!escolhido) { setErro('Escolha o item.'); return }
    if (!destino) { setErro('Escolha o local de destino.'); return }
    const qtd = numero(quantidade)
    if (!identificado && (qtd === null || !(qtd > 0))) { setErro('Informe a quantidade (maior que zero).'); return }
    if (identificado && unidades.length === 0) { setErro('Escolha as unidades que entram.'); return }
    const valorUnitario = numero(valor)
    if (valorUnitario !== null && (Number.isNaN(valorUnitario) || valorUnitario < 0)) { setErro('O valor unitário não pode ser negativo.'); return }
    try {
      await registrar.mutateAsync({
        itemId: escolhido.id, localDestinoId: destino, quantidade: identificado ? null : qtd, unidadeIds: identificado ? unidades : null,
        valorUnitario, fornecedor: texto(fornecedor), notaFiscal: texto(nota), lote: texto(lote), validade: validade || null, clientId,
      })
      toast.success(`Entrada de ${escolhido.nome} registrada.`)
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível registrar a entrada.')
      setErro(message)
      toast.error(message)
    }
  }

  return <Modal title="Nova entrada" description="A entrada aumenta o saldo do local. O saldo nunca é editado à mão: ele vem das movimentações." onClose={onClose} busy={registrar.isPending}>
    <div className="space-y-4">
      {item ? <p className="text-sm font-medium text-text-primary">{item.nome}</p> : <ItemSelect value={itemId} onChange={(id) => { setItemId(id); setUnidades([]); setFornecedor(itens.data?.find((i) => i.id === id)?.fornecedorHabitual ?? '') }} itens={itens.data ?? []} />}
      <Field label="Local de destino"><Select aria-label="Local de destino" value={destino} onChange={setDestino} placeholder="Selecione o local" options={(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapa) }))} /></Field>
      {escolhido ? (identificado
        ? <UnidadesEscolha itemId={escolhido.id} emEstoque={false} selecionadas={unidades} onChange={setUnidades} />
        : <Field label={`Quantidade (${escolhido.unidade})`}><input inputMode="decimal" className={inputClass} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></Field>) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor unitário de compra (R$)"><MoneyInput className={inputClass} value={valor} onValueChange={setValor} /></Field>
        <Field label="Fornecedor"><input className={inputClass} value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} /></Field>
        <Field label="Nota fiscal (opcional)"><input className={inputClass} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Número da NF" /></Field>
        <Field label="Lote (opcional)"><input className={inputClass} value={lote} onChange={(e) => setLote(e.target.value)} /></Field>
        <div className="space-y-1.5 text-xs font-medium text-text-secondary"><span id="entrada-validade">Validade (opcional)</span><DatePicker aria-labelledby="entrada-validade" value={validade} onChange={setValidade} /></div>
      </div>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={registrar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={registrar.isPending} onClick={() => void salvar()} className={primaryButton}>{registrar.isPending ? 'Registrando…' : 'Registrar entrada'}</button></div>
    </div>
  </Modal>
}

/** Transferência entre locais do escopo (Admin e Técnico): origem, destino, quantidade ou unidades e motivo opcional. */
export function TransferenciaModal({ item, onClose }: { item?: ItemEstoque; onClose: () => void }) {
  const itens = useItensEstoque({ ativo: true })
  const locais = useLocaisEstoque()
  const registrar = useRegistrarTransferencia()
  const [clientId] = useState(novoClientId)
  const [itemId, setItemId] = useState(item?.id ?? '')
  const escolhido = item ?? itens.data?.find((i) => i.id === itemId)
  const saldos = useSaldosEstoque({ itemId: escolhido?.id })
  const [origem, setOrigem] = useState('')
  const [destino, setDestino] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [unidades, setUnidades] = useState<string[]>([])
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const mapa = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const identificado = escolhido?.modoControle === 'identificado'
  const comSaldo = (escolhido ? saldos.data ?? [] : []).filter((s) => Number(s.quantidade) > 0)
  const saldoOrigem = comSaldo.find((s) => s.localId === origem)?.quantidade

  async function salvar() {
    setErro('')
    if (!escolhido) { setErro('Escolha o item.'); return }
    if (!origem || !destino) { setErro('Escolha a origem e o destino.'); return }
    if (origem === destino) { setErro('A origem e o destino precisam ser diferentes.'); return }
    const qtd = numero(quantidade)
    if (!identificado && (qtd === null || !(qtd > 0))) { setErro('Informe a quantidade (maior que zero).'); return }
    if (!identificado && saldoOrigem !== undefined && qtd! > Number(saldoOrigem)) { setErro(`A origem tem só ${formatQtd(saldoOrigem)} ${escolhido.unidade}.`); return }
    if (identificado && unidades.length === 0) { setErro('Escolha as unidades que mudam de lugar.'); return }
    try {
      await registrar.mutateAsync({ itemId: escolhido.id, localOrigemId: origem, localDestinoId: destino, quantidade: identificado ? null : qtd, unidadeIds: identificado ? unidades : null, motivo: texto(motivo), clientId })
      toast.success(`Transferência de ${escolhido.nome} registrada.`)
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível registrar a transferência.')
      setErro(message)
      toast.error(message)
    }
  }

  return <Modal title="Transferir entre locais" description="Grava a origem, o destino, quem fez e quando. O saldo dos dois locais muda junto." onClose={onClose} busy={registrar.isPending}>
    <div className="space-y-4">
      {item ? <p className="text-sm font-medium text-text-primary">{item.nome}</p> : <ItemSelect value={itemId} onChange={(id) => { setItemId(id); setOrigem(''); setUnidades([]) }} itens={itens.data ?? []} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Origem"><Select aria-label="Origem" value={origem} onChange={(id) => { setOrigem(id); setUnidades([]) }} disabled={!escolhido} placeholder={escolhido && !saldos.isLoading && comSaldo.length === 0 ? 'Sem saldo em nenhum local' : 'Selecione a origem'} options={comSaldo.map((s) => ({ value: s.localId, label: `${caminhoDoLocal(s.localId, mapa)} · ${formatQtd(s.quantidade)}` }))} /></Field>
        <Field label="Destino"><Select aria-label="Destino" value={destino} onChange={setDestino} placeholder="Selecione o destino" options={(locais.data ?? []).filter((l) => l.ativo && l.id !== origem).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapa) }))} /></Field>
      </div>
      {escolhido ? (identificado
        ? <UnidadesEscolha itemId={escolhido.id} localId={origem} emEstoque selecionadas={unidades} onChange={setUnidades} />
        : <Field label={`Quantidade (${escolhido.unidade})${saldoOrigem !== undefined ? ` · saldo na origem: ${formatQtd(saldoOrigem)}` : ''}`}><input inputMode="decimal" className={inputClass} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></Field>) : null}
      <Field label="Motivo (opcional)"><input className={inputClass} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: reposição do carrinho da UTI" /></Field>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={registrar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={registrar.isPending} onClick={() => void salvar()} className={primaryButton}>{registrar.isPending ? 'Registrando…' : 'Transferir'}</button></div>
    </div>
  </Modal>
}
