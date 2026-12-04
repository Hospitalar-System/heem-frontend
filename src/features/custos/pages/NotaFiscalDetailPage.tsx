import { ArrowLeft, PackagePlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { caminhoDoLocal, CATEGORIA_LABEL, useItensEstoque, useLocaisEstoque } from '@/features/estoque/api/estoque'
import type { CategoriaItem } from '@/features/estoque/types'
import { formatBRL } from '@/lib/money'
import { useRequisicoesParaNota } from '@/features/compras/api/requisicoes'
import { custoErrorMessage, useDarEntradaNota, useNotaFiscal, useSugestoesEntrada, type ConferenciaEntrada, type LinhaEntrada, type SugestaoEntrada } from '../api/custos'
import { CustosNav } from '../components/CustosNav'
import { formatCnpj, formatDateBr } from '../utils'

const qtd = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })
const fieldClass = 'h-9 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const primaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'

/** Stories 32.4/32.5: detalhe da nota fiscal e a entrada no estoque dos itens, pelo valor da nota. */
export function NotaFiscalDetailPage() {
  const { id = '' } = useParams()
  const query = useNotaFiscal(id)
  const [entrada, setEntrada] = useState(false)
  const nota = query.data
  return <AdminPageShell title="Custos" subtitle="Nota fiscal de entrada">
    <CustosNav />
    <Link to="/custos/notas" className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-text-secondary outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft aria-hidden="true" size={15} />Voltar às notas</Link>
    {query.isLoading ? <div aria-busy="true" aria-label="Carregando nota fiscal" className="h-64 animate-pulse rounded-lg border border-border bg-surface" />
      : query.isError || !nota ? <p role="alert" className="rounded-lg border border-border bg-surface p-5 text-xs text-danger">{custoErrorMessage(query.error, 'Não foi possível carregar a nota fiscal.')}</p>
      : <div className="space-y-4">
        <section className="rounded-lg border border-border bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold text-text-primary">NF-e {nota.numero}/{nota.serie}</h2>{nota.entradaEstoqueEm ? <Badge variant="success">Entrada no estoque em {formatDateBr(nota.entradaEstoqueEm)}</Badge> : null}</div>
              <p className="mt-1 text-xs text-text-secondary">{nota.fornecedorId ? <Link to={`/settings/cadastros/fornecedores/${nota.fornecedorId}`} className="font-medium text-text-primary underline decoration-dotted underline-offset-4 hover:text-primary">{nota.nomeEmitente ?? 'Fornecedor'}</Link> : nota.nomeEmitente ?? 'Fornecedor'} · CNPJ {formatCnpj(nota.cnpjEmitente)}</p>
              <p className="mt-1 break-all font-mono text-[11px] text-text-muted">{nota.chaveAcesso}</p>
            </div>
            <div className="text-right"><p className="text-xs text-text-muted">Valor total</p><p className="text-xl font-semibold text-text-primary">{formatBRL(nota.valorTotal)}</p><p className="mt-0.5 text-[11px] text-text-muted">emitida em {formatDateBr(nota.dataEmissao)}</p></div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
            {nota.xmlUrl ? <a href={nota.xmlUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary hover:underline">Baixar XML</a> : null}
            {nota.pdfUrl ? <a href={nota.pdfUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary hover:underline">Abrir DANFE (PDF)</a> : null}
            {!nota.entradaEstoqueEm && nota.itens.length > 0 ? <button type="button" onClick={() => setEntrada(true)} className={`${primaryButton} ml-auto`}><PackagePlus aria-hidden="true" size={14} />Dar entrada no estoque</button> : null}
          </div>
        </section>
        <section aria-labelledby="itens-title" className="rounded-lg border border-border bg-surface p-5">
          <h3 id="itens-title" className="text-sm font-semibold text-text-primary">Itens da nota</h3>
          {nota.itens.length === 0 ? <p className="mt-3 text-xs text-text-muted">Nota registrada sem o XML: sem itens.</p>
            : <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs">
              <thead className="text-[11px] text-text-muted"><tr><th className="py-2 pr-3 font-medium">Código</th><th className="py-2 pr-3 font-medium">Descrição</th><th className="py-2 pr-3 text-right font-medium">Qtd.</th><th className="py-2 pr-3 text-right font-medium">Unitário</th><th className="py-2 text-right font-medium">Total</th></tr></thead>
              <tbody className="divide-y divide-border">{nota.itens.map((item) => <tr key={item.indice}><td className="py-2 pr-3 text-text-secondary">{item.codigo ?? '—'}</td><td className="py-2 pr-3 text-text-primary">{item.descricao ?? '—'}</td><td className="py-2 pr-3 text-right tabular-nums">{item.quantidade === null || item.quantidade === undefined ? '—' : `${qtd.format(item.quantidade)} ${item.unidade ?? ''}`}</td><td className="py-2 pr-3 text-right tabular-nums">{formatBRL(item.valorUnitario)}</td><td className="py-2 text-right tabular-nums">{formatBRL(item.valorTotal)}</td></tr>)}</tbody>
            </table></div>}
        </section>
      </div>}
    {entrada && nota ? <EntradaModal notaId={nota.id} onClose={() => setEntrada(false)} /> : null}
  </AdminPageShell>
}

const NOVO = '__novo__'
const IGNORAR = '__ignorar__'
type Escolha = { valor: string; novoNome: string; novaCategoria: CategoriaItem; novaUnidade: string }

function EntradaModal({ notaId, onClose }: { notaId: string; onClose: () => void }) {
  const sugestoes = useSugestoesEntrada(notaId, true)
  const locais = useLocaisEstoque(true)
  const itens = useItensEstoque({ ativo: true })
  const darEntrada = useDarEntradaNota(notaId)
  const requisicoes = useRequisicoesParaNota(true)
  const [requisicaoId, setRequisicaoId] = useState('')
  const [conferencia, setConferencia] = useState<ConferenciaEntrada | null>(null)
  const mapaLocais = new Map((locais.data ?? []).map((l) => [l.id, l]))
  const [localId, setLocalId] = useState('')
  const [escolhas, setEscolhas] = useState<Record<number, Escolha>>({})
  const [erro, setErro] = useState<string | null>(null)
  // Itens controlados por unidade (número de série) não entram pela nota (400 ITEM_IDENTIFICADO).
  const porQuantidade = (itens.data ?? []).filter((item) => item.modoControle === 'quantidade')
  const escolhaDe = (s: SugestaoEntrada): Escolha => escolhas[s.indice] ?? { valor: s.itemSugeridoId ?? NOVO, novoNome: s.descricao ?? '', novaCategoria: 'peca', novaUnidade: s.unidade ?? 'un' }
  const mudar = (s: SugestaoEntrada, patch: Partial<Escolha>) => setEscolhas((atual) => ({ ...atual, [s.indice]: { ...escolhaDe(s), ...patch } }))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    const linhas: LinhaEntrada[] = (sugestoes.data ?? []).map((s) => {
      const e = escolhaDe(s)
      if (e.valor === IGNORAR) return { indice: s.indice, ignorar: true }
      if (e.valor === NOVO) return { indice: s.indice, novoNome: e.novoNome.trim(), novaCategoria: e.novaCategoria, novaUnidade: e.novaUnidade.trim() || 'un' }
      return { indice: s.indice, itemId: e.valor }
    })
    if (linhas.every((l) => l.ignorar)) { setErro('Confirme ao menos um item da nota.'); return }
    if (linhas.some((l) => l.novoNome !== undefined && !l.novoNome)) { setErro('Dê um nome a cada item novo.'); return }
    try {
      const resultado = await darEntrada.mutateAsync({ localId, itens: linhas, ...(requisicaoId ? { requisicaoId } : {}) })
      toast.success(`${resultado.entradas} ${resultado.entradas === 1 ? 'entrada registrada' : 'entradas registradas'} no estoque.`)
      if (resultado.conferencia) setConferencia(resultado.conferencia)
      else onClose()
    } catch (error) {
      setErro(custoErrorMessage(error))
    }
  }

  const pending = darEntrada.isPending
  if (conferencia) return <Modal title={`Conferência da ${conferencia.codigo}`} description="Entrada registrada. Veja o que chegou contra o que foi pedido." onClose={onClose}>
    <ConferenciaTabela conferencia={conferencia} />
    <div className="flex justify-end gap-2 border-t border-border pt-4"><Link to={`/estoque/requisicoes/${conferencia.requisicaoId}`} className={secondaryButton}>Abrir a requisição</Link><button type="button" onClick={onClose} className={primaryButton}>Fechar</button></div>
  </Modal>
  return <Modal title="Dar entrada no estoque" description="Cada item entra pelo valor da nota e fica ligado a ela. A entrada acontece uma vez por nota." busy={pending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Local da entrada<Select required value={localId} onChange={setLocalId} placeholder="Escolha o local" options={(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapaLocais) }))} /></label>
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Atende a requisição (opcional)<Select value={requisicaoId} onChange={setRequisicaoId} placeholder="Nenhuma" options={[{ value: '', label: 'Nenhuma' }, ...requisicoes.data.map((r) => ({ value: r.id, label: `${r.codigo}${r.situacao === 'parcialmente_atendida' ? ' (parcial)' : ''}${r.solicitanteNome ? ` · ${r.solicitanteNome}` : ''}` }))]} /></label>
      {requisicaoId ? <p className="-mt-2 text-[11px] text-text-muted">Os itens da nota são conferidos contra os da requisição. O custo continua vindo da nota.</p> : null}
      {requisicoes.isError ? <p role="alert" className="text-[11px] text-danger">Não foi possível carregar as requisições; a entrada segue sem requisição.</p> : null}
      {sugestoes.isLoading ? <div aria-busy="true" aria-label="Carregando itens da nota" className="h-24 animate-pulse rounded-md bg-bg" />
        : sugestoes.isError ? <p role="alert" className="text-xs text-danger">{custoErrorMessage(sugestoes.error, 'Não foi possível carregar os itens da nota.')}</p>
        : <ul className="space-y-3">{(sugestoes.data ?? []).map((s) => {
          const e = escolhaDe(s)
          return <li key={s.indice} className="rounded-md border border-border p-3">
            <p className="text-xs font-semibold text-text-primary">{s.descricao ?? `Item ${s.indice}`}</p>
            <p className="mt-0.5 text-[11px] text-text-muted">{s.codigo ? `Código ${s.codigo} · ` : ''}{s.quantidade === null || s.quantidade === undefined ? '' : `${qtd.format(s.quantidade)} ${s.unidade ?? ''} · `}{formatBRL(s.valorUnitario)} cada{s.itemSugeridoNome ? ` · sugerido pelo ${s.motivo === 'codigo' ? 'código' : 'nome'}` : ''}</p>
            <label className="mt-2 grid gap-1 text-[11px] font-medium text-text-secondary">Item do estoque
              <Select size="sm" aria-label={`Item do estoque para ${s.descricao ?? `item ${s.indice}`}`} value={e.valor} onChange={(valor) => mudar(s, { valor })} options={[
                ...porQuantidade.map((item) => ({ value: item.id, label: item.id === s.itemSugeridoId ? `${item.nome} (sugerido)` : item.nome })),
                ...(s.itemSugeridoId && !porQuantidade.some((item) => item.id === s.itemSugeridoId) ? [{ value: s.itemSugeridoId, label: `${s.itemSugeridoNome ?? 'Item sugerido'} (sugerido)` }] : []),
                { value: NOVO, label: 'Cadastrar item novo' },
                { value: IGNORAR, label: 'Deixar de fora' },
              ]} />
            </label>
            {e.valor === NOVO ? <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_10rem_6rem]">
              <input aria-label={`Nome do item novo ${s.indice}`} maxLength={150} value={e.novoNome} onChange={(event) => mudar(s, { novoNome: event.target.value })} className={fieldClass} />
              <Select size="sm" aria-label={`Categoria do item novo ${s.indice}`} value={e.novaCategoria} onChange={(next) => mudar(s, { novaCategoria: next as CategoriaItem })} options={(Object.keys(CATEGORIA_LABEL) as CategoriaItem[]).map((value) => ({ value, label: CATEGORIA_LABEL[value] }))} />
              <input aria-label={`Unidade do item novo ${s.indice}`} maxLength={20} value={e.novaUnidade} onChange={(event) => mudar(s, { novaUnidade: event.target.value })} className={fieldClass} />
            </div> : null}
          </li>
        })}</ul>}
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={pending} onClick={onClose} className={secondaryButton}>Cancelar</button>
        <button type="submit" disabled={pending || !localId || sugestoes.isLoading} className={primaryButton}>{pending ? 'Registrando…' : 'Dar entrada'}</button>
      </div>
    </form>
  </Modal>
}

/** Story 37.4: pedida × recebida × diferença por item da requisição, mais o que veio na nota e não estava nela. */
export function ConferenciaTabela({ conferencia }: { conferencia: ConferenciaEntrada }) {
  const fechada = conferencia.situacao === 'atendida'
  return <div className="space-y-3">
    <p role="status" className="text-xs font-medium text-text-primary">{fechada ? 'Requisição atendida por completo.' : 'Requisição parcialmente atendida: ainda falta chegar parte dos itens.'}</p>
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-xs"><caption className="sr-only">Conferência da entrada contra a requisição</caption>
        <thead className="bg-bg text-text-muted"><tr><th scope="col" className="px-3 py-2 text-left font-medium">Item</th><th scope="col" className="px-3 py-2 text-right font-medium">Pedido</th><th scope="col" className="px-3 py-2 text-right font-medium">Nesta nota</th><th scope="col" className="px-3 py-2 text-right font-medium">Recebido no total</th><th scope="col" className="px-3 py-2 text-right font-medium">Diferença</th></tr></thead>
        <tbody>{conferencia.linhas.map((l) => <tr key={l.itemId} className="border-t border-border">
          <td className="px-3 py-2 text-text-primary">{l.nome ?? 'Item'}</td>
          <td className="px-3 py-2 text-right tabular-nums text-text-secondary">{qtd.format(l.quantidadePedida)} {l.unidade ?? ''}</td>
          <td className="px-3 py-2 text-right tabular-nums text-text-secondary">{qtd.format(l.recebidaAgora)}</td>
          <td className="px-3 py-2 text-right tabular-nums text-text-secondary">{qtd.format(l.recebidaTotal)}</td>
          <td className={`px-3 py-2 text-right tabular-nums font-medium ${l.diferenca === 0 ? 'text-text-primary' : l.diferenca > 0 ? 'text-warning' : 'text-info'}`}>{l.diferenca === 0 ? 'Completo' : l.diferenca > 0 ? `Falta ${qtd.format(l.diferenca)}` : `Sobra ${qtd.format(-l.diferenca)}`}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {conferencia.foraDaRequisicao.length > 0 ? <div><p className="text-xs font-semibold text-text-primary">Itens da nota que não estavam na requisição</p>
      <ul className="mt-1 list-disc pl-5 text-xs text-text-secondary">{conferencia.foraDaRequisicao.map((f, i) => <li key={`${f.itemId ?? 'novo'}-${i}`}>{f.nome ?? 'Item'} · {qtd.format(f.quantidade)}</li>)}</ul></div> : null}
  </div>
}
