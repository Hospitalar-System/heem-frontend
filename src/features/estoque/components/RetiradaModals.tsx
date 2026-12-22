import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiClient } from '@/lib/axios'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { parseDecimal } from '@/lib/money'
import { Checkbox } from '@/components/ui/Checkbox'
import {
  caminhoDoLocal, descricaoUnidade, FINALIDADE_LABEL, formatQtd, getEstoqueErrorMessage, MOTIVO_NAO_DEVOLVIDO_LABEL, novoClientId, useDevolver,
  useItensEstoque, useLocaisEstoque, useLocalizacaoUnidades, useRegistrarRetirada, useSaldosEstoque, useUnidadesEstoque,
} from '../api/estoque'
import type { FinalidadeRetirada, ItemEstoque, MotivoNaoDevolvido, Retirada } from '../types'
import { inputClass, primaryButton, secondaryButton } from './estoque-ui'

const numero = (value: string) => (value.trim() ? (parseDecimal(value, 3) ?? Number.NaN) : null)
type Alvo = { id: string; codigo?: string | null; descricao?: string | null }

/** OTs em execução e chamados em andamento para a finalidade da retirada (o servidor filtra o escopo; sem acesso = lista vazia). */
function useAlvos(tipo: 'ot' | 'chamado', enabled: boolean) {
  return useQuery({
    queryKey: ['estoque', 'alvos-retirada', tipo],
    enabled,
    queryFn: async () => {
      const path = tipo === 'ot' ? '/ordens-de-trabalho' : '/chamados'
      const params = tipo === 'ot' ? { status: 'EM_EXECUCAO', pagina: 0, tamanho: 100 } : { status: 'EM_ANDAMENTO', pagina: 0, tamanho: 100 }
      const data = (await apiClient.get<Alvo[] | { items?: Alvo[] }>(path, { params })).data
      return Array.isArray(data) ? data : (data.items ?? [])
    },
  })
}

/** Story 30.4: retirada de um local do escopo, com a finalidade (uma OT, um chamado ou "uso geral" com texto). */
export function RetiradaModal({ item, onClose }: { item?: ItemEstoque; onClose: () => void }) {
  const itens = useItensEstoque({ ativo: true })
  const locais = useLocaisEstoque()
  const registrar = useRegistrarRetirada()
  const [clientId] = useState(novoClientId)
  const [itemId, setItemId] = useState(item?.id ?? '')
  const escolhido = item ?? itens.data?.find((i) => i.id === itemId)
  const saldos = useSaldosEstoque({ itemId: escolhido?.id })
  const [origem, setOrigem] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [unidades, setUnidades] = useState<string[]>([])
  const [finalidade, setFinalidade] = useState<FinalidadeRetirada>('uso_geral')
  const [alvoId, setAlvoId] = useState('')
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const alvos = useAlvos(finalidade === 'chamado' ? 'chamado' : 'ot', finalidade !== 'uso_geral')
  const mapa = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const identificado = escolhido?.modoControle === 'identificado'
  const comSaldo = (escolhido ? saldos.data ?? [] : []).filter((s) => Number(s.quantidade) > 0)
  const saldoOrigem = comSaldo.find((s) => s.localId === origem)?.quantidade
  const unidadesItem = useUnidadesEstoque(escolhido?.id ?? '', identificado)
  const localizacao = useLocalizacaoUnidades(escolhido?.id ?? '', identificado)
  const idsNaOrigem = useMemo(() => new Set((localizacao.data ?? []).filter((l) => l.localId === origem).map((l) => l.unidadeId)), [localizacao.data, origem])
  const naOrigem = (unidadesItem.data ?? []).filter((u) => u.ativo && idsNaOrigem.has(u.id))

  async function salvar() {
    setErro('')
    if (!escolhido) { setErro('Escolha o item.'); return }
    if (!origem) { setErro('Escolha o local de onde sai.'); return }
    const qtd = numero(quantidade)
    if (!identificado && (qtd === null || !(qtd > 0))) { setErro('Informe a quantidade (maior que zero).'); return }
    if (!identificado && saldoOrigem !== undefined && qtd! > Number(saldoOrigem)) { setErro(`O local tem só ${formatQtd(saldoOrigem)} ${escolhido.unidade}.`); return }
    if (identificado && unidades.length === 0) { setErro('Escolha as unidades retiradas.'); return }
    if (finalidade !== 'uso_geral' && !alvoId) { setErro(finalidade === 'ot' ? 'Escolha a OT.' : 'Escolha o chamado.'); return }
    if (finalidade === 'uso_geral' && !texto.trim()) { setErro('Descreva o uso.'); return }
    try {
      await registrar.mutateAsync({
        itemId: escolhido.id, localOrigemId: origem, quantidade: identificado ? null : qtd, unidadeIds: identificado ? unidades : null, finalidade,
        ordemTrabalhoId: finalidade === 'ot' ? alvoId : null, chamadoId: finalidade === 'chamado' ? alvoId : null, finalidadeTexto: finalidade === 'uso_geral' ? texto.trim() : null, clientId,
      })
      toast.success(`Retirada de ${escolhido.nome} registrada.`)
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível registrar a retirada.')
      setErro(message)
      toast.error(message)
    }
  }

  return <Modal title="Nova retirada" description="Sai do saldo do local. Item que volta ao estoque fica com quem retirou até a devolução." onClose={onClose} busy={registrar.isPending}>
    <div className="space-y-4">
      {item ? <p className="text-sm font-medium text-text-primary">{item.nome}</p> : <Field label="Item"><Select aria-label="Item" value={itemId} onChange={(id) => { setItemId(id); setOrigem(''); setUnidades([]) }} placeholder="Selecione o item" options={(itens.data ?? []).map((i) => ({ value: i.id, label: i.codigoInterno ? `${i.nome} (${i.codigoInterno})` : i.nome }))} /></Field>}
      <Field label="Local de onde sai"><Select aria-label="Local de onde sai" value={origem} onChange={(id) => { setOrigem(id); setUnidades([]) }} disabled={!escolhido} placeholder={escolhido && !saldos.isLoading && comSaldo.length === 0 ? 'Sem saldo em nenhum local' : 'Selecione o local'} options={comSaldo.map((s) => ({ value: s.localId, label: `${caminhoDoLocal(s.localId, mapa)} · ${formatQtd(s.quantidade)}` }))} /></Field>
      {escolhido ? (identificado
        ? <fieldset className="space-y-2"><legend className="mb-1.5 text-xs font-medium text-text-secondary">Unidades</legend>
          {naOrigem.length === 0 ? <p className="rounded-md border border-border p-3 text-xs text-text-muted">{origem ? 'Nenhuma unidade deste item no local.' : 'Escolha o local.'}</p>
            : <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">{naOrigem.map((u) => <Checkbox key={u.id} label={descricaoUnidade(u)} containerClassName="text-xs text-text-primary" checked={unidades.includes(u.id)} onCheckedChange={(on) => setUnidades(on ? [...unidades, u.id] : unidades.filter((x) => x !== u.id))} />)}</div>}
        </fieldset>
        : <Field label={`Quantidade (${escolhido.unidade})`}><input inputMode="decimal" className={inputClass} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></Field>) : null}
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-xs font-medium text-text-secondary">Para quê</legend>
        <div className="grid grid-cols-3 gap-2">
          {(['ot', 'chamado', 'uso_geral'] as const).map((f) => <label key={f} className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border px-2 py-2 text-xs ${finalidade === f ? 'border-primary bg-primary/5 font-semibold text-text-primary' : 'border-border text-text-secondary'}`}>
            <input type="radio" name="finalidade" className="sr-only" checked={finalidade === f} onChange={() => { setFinalidade(f); setAlvoId('') }} />{FINALIDADE_LABEL[f]}
          </label>)}
        </div>
        {finalidade === 'uso_geral'
          ? <Field label="Descrição do uso"><input className={inputClass} maxLength={300} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: kit da van para atendimentos externos" /></Field>
          : <Field label={finalidade === 'ot' ? 'OT em execução' : 'Chamado em andamento'}><Select aria-label={finalidade === 'ot' ? 'OT em execução' : 'Chamado em andamento'} value={alvoId} onChange={setAlvoId} placeholder={alvos.isLoading ? 'Carregando…' : (alvos.data ?? []).length === 0 ? 'Nenhum disponível' : 'Selecione'} options={(alvos.data ?? []).map((a) => ({ value: a.id, label: [a.codigo, a.descricao].filter(Boolean).join(' · ') || a.id }))} /></Field>}
      </fieldset>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={registrar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={registrar.isPending} onClick={() => void salvar()} className={primaryButton}>{registrar.isPending ? 'Registrando…' : 'Registrar retirada'}</button></div>
    </div>
  </Modal>
}

/** Story 30.4: devolução para um local escolhido; devolver menos do que falta exige o motivo e encerra a retirada. */
export function DevolucaoModal({ retirada, item, onClose }: { retirada: Retirada; item?: ItemEstoque; onClose: () => void }) {
  const locais = useLocaisEstoque(true)
  const devolver = useDevolver()
  const [clientId] = useState(novoClientId)
  const [destino, setDestino] = useState(retirada.localOrigemId ?? '')
  const [quantidade, setQuantidade] = useState(String(retirada.pendente))
  const [motivo, setMotivo] = useState<MotivoNaoDevolvido | ''>('')
  const [erro, setErro] = useState('')
  const mapa = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const qtd = numero(quantidade)
  const menos = qtd !== null && qtd < Number(retirada.pendente)
  const unidade = item?.unidade ?? ''

  async function salvar() {
    setErro('')
    if (qtd === null || Number.isNaN(qtd) || qtd < 0 || qtd > Number(retirada.pendente)) { setErro(`Informe de 0 a ${formatQtd(retirada.pendente)} ${unidade}.`.trim()); return }
    if (qtd > 0 && !destino) { setErro('Escolha o local para onde volta.'); return }
    if (menos && !motivo) { setErro('Informe o motivo do que não volta.'); return }
    try {
      await devolver.mutateAsync({ retiradaId: retirada.id, data: { localDestinoId: qtd > 0 ? destino : null, quantidade: qtd, motivoNaoDevolvido: menos ? (motivo as MotivoNaoDevolvido) : null, clientId } })
      toast.success('Devolução registrada.')
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível registrar a devolução.')
      setErro(message)
      toast.error(message)
    }
  }

  return <Modal title="Devolver ao estoque" description={`${item?.nome ?? 'Item'}: falta devolver ${formatQtd(retirada.pendente)} ${unidade}. Devolver menos encerra a retirada com o motivo.`.replace('  ', ' ')} onClose={onClose} busy={devolver.isPending}>
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Quantidade que volta${unidade ? ` (${unidade})` : ''}`}><input inputMode="decimal" className={inputClass} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></Field>
        <Field label="Volta para"><Select aria-label="Volta para" value={destino} onChange={setDestino} disabled={qtd === 0} placeholder="Selecione o local" options={(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapa) }))} /></Field>
      </div>
      {menos ? <Field label="Motivo do que não volta"><Select aria-label="Motivo do que não volta" value={motivo} onChange={(v) => setMotivo(v as MotivoNaoDevolvido)} placeholder="Selecione" options={(Object.keys(MOTIVO_NAO_DEVOLVIDO_LABEL) as MotivoNaoDevolvido[]).map((m) => ({ value: m, label: MOTIVO_NAO_DEVOLVIDO_LABEL[m] }))} /></Field> : null}
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={devolver.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={devolver.isPending} onClick={() => void salvar()} className={primaryButton}>{devolver.isPending ? 'Registrando…' : 'Registrar devolução'}</button></div>
    </div>
  </Modal>
}
