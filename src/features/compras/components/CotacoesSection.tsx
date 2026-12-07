import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Check, FileText, Paperclip, Pencil, Plus } from 'lucide-react'
import { DatePicker } from '@/components/ui/DatePicker'
import { Field, Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useIsMobile } from '@/components/ui/useIsMobile'
import { formatQtd } from '@/features/estoque/api/estoque'
import { inputClass, primaryButton, secondaryButton } from '@/features/estoque/components/estoque-ui'
import { FornecedorSelect } from '@/features/fornecedores/components/FornecedorSelect'
import type { FornecedorEscolhido } from '@/features/fornecedores/api/fornecedores'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { formatBRL, formatMoneyInput, parseDecimal } from '@/lib/money'
import { plural } from '@/lib/plural'
import { rotuloCampoCotacao, SITUACAO_COTACAO, useAnexarCotacao, useAprovarComCotacao, useComparativo, useCotacoesHistorico, useSalvarCotacao, type Comparativo, type Cotacao } from '../api/cotacoes'
import { requisicaoErrorMessage, type Requisicao } from '../api/requisicoes'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const dia = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const diaTexto = (v: string) => dia.format(new Date(`${v}T00:00:00Z`))
const destaque = 'font-semibold text-text-primary'

/**
 * Story 37.3: cotações da requisição (só o administrador). Tabela comparativa por fornecedor, com o menor preço e o menor
 * prazo marcados com texto (não só cor), registro e edição enquanto os valores não estão travados, anexos e histórico.
 */
export function CotacoesSection({ r, onAprovar }: { r: Requisicao; onAprovar: () => void }) {
  const comparativo = useComparativo(r.id)
  const [form, setForm] = useState<{ cotacao?: Cotacao } | null>(null)
  const c = comparativo.data
  const emCotacao = r.situacao === 'em_cotacao'
  const travado = c?.valoresTravados ?? !emCotacao
  // Aprovada sem cotação (aprovação direta): não há o que mostrar.
  if (!emCotacao && c && c.cotacoes.length === 0) return null

  return <section aria-labelledby="req-cot-title" className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="req-cot-title" className="text-sm font-semibold text-text-primary">Cotações</h2>
      <div className="flex flex-wrap gap-2">
        {emCotacao ? <button type="button" onClick={() => setForm({})} className={secondaryButton}><Plus size={14} aria-hidden="true" className="mr-1 inline" />Registrar cotação</button> : null}
        {emCotacao ? <button type="button" disabled={!c?.cotacoes.length} onClick={onAprovar} className={primaryButton}>Aprovar com cotação vencedora</button> : null}
      </div>
    </div>
    {comparativo.isLoading ? <div aria-busy="true" aria-label="Carregando cotações" className="h-24 animate-pulse rounded-lg border border-border bg-surface" />
      : comparativo.isError || !c ? <p role="alert" className="text-xs text-danger">Não foi possível carregar as cotações. <button type="button" onClick={() => void comparativo.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p>
        : c.cotacoes.length === 0 ? <p className="rounded-lg border border-dashed border-border p-4 text-sm text-text-secondary">Nenhuma cotação ainda. Registre a cotação de cada fornecedor para comparar.</p>
          : <>
            <Comparar r={r} c={c} onEditar={(cotacao) => setForm({ cotacao })} travado={travado} />
            {c.justificativaEscolha ? <p className="break-words rounded-lg border border-border bg-surface px-4 py-3 text-xs text-text-secondary"><span className="font-medium text-text-primary">Por que não a mais barata: </span>{c.justificativaEscolha}</p> : null}
            <HistoricoCotacoes requisicaoId={r.id} />
          </>}
    {form ? <CotacaoFormModal r={r} cotacao={form.cotacao} comparativo={c} onClose={() => setForm(null)} /> : null}
  </section>
}

/** Destaque com ícone e texto: o menor valor não depende só de cor. */
function Menor({ children }: { children: string }) {
  return <span className="flex items-center justify-end gap-1 text-[11px] font-medium text-success"><Check size={12} aria-hidden="true" />{children}</span>
}

/** Comparativo por fornecedor: tabela a partir de sm; no celular, um bloco por fornecedor (nada fica fora da tela). */
function Comparar({ r, c, onEditar, travado }: { r: Requisicao; c: Comparativo; onEditar: (c: Cotacao) => void; travado: boolean }) {
  const anexar = useAnexarCotacao(r.id)
  const celular = useIsMobile()
  const unico = c.cotacoes.length === 1
  async function enviar(cotacao: Cotacao, file: File | undefined) {
    if (!file) return
    try { await anexar.mutateAsync({ cotacaoId: cotacao.id, file }); toast.success('Anexo adicionado.') } catch (error) { toast.error(requisicaoErrorMessage(error, 'Não foi possível anexar o arquivo.')) }
  }

  const nome = (x: Cotacao) => x.fornecedorNome ?? 'Fornecedor'
  const selo = (x: Cotacao) => x.vencedora ? <StatusBadge tone="success">Vencedora</StatusBadge> : <StatusBadge tone={SITUACAO_COTACAO[x.situacao]?.tone ?? 'neutral'}>{SITUACAO_COTACAO[x.situacao]?.label ?? x.situacao}</StatusBadge>
  const linhaDe = (x: Cotacao, itemId: string) => x.itens.find((l) => l.requisicaoItemId === itemId)
  const preco = (x: Cotacao, itemId: string) => {
    const linha = linhaDe(x, itemId)
    return <>{linha?.valorUnitario === null || linha?.valorUnitario === undefined ? '—' : formatBRL(linha.valorUnitario)}{linha?.menorPreco ? <Menor>menor preço</Menor> : null}</>
  }
  const total = (x: Cotacao) => <>{formatBRL(x.total)}{x.menorPreco ? <Menor>menor total</Menor> : null}</>
  const prazo = (x: Cotacao) => <>{x.prazoEntregaDias === null || x.prazoEntregaDias === undefined ? '—' : plural(x.prazoEntregaDias, 'dia', 'dias')}{x.menorPrazo ? <Menor>menor prazo</Menor> : null}</>
  const validade = (x: Cotacao) => <>{x.validade ? diaTexto(x.validade) : '—'}{x.vencida ? <span className="block text-[11px] font-medium text-danger">vencida</span> : null}</>
  const anexos = (x: Cotacao) => <>
    <ul className="space-y-1">{x.anexos.map((a) => <li key={a.id}><a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all text-primary underline"><FileText size={12} aria-hidden="true" />{a.nome}</a>{a.aposAprovacao ? <span className="ml-1 text-[11px] text-text-muted">(após a aprovação)</span> : null}</li>)}</ul>
    {/* relative: o input sr-only (absoluto) fica preso ao rótulo e não alarga a página */}
    <label className="relative mt-1 inline-flex cursor-pointer items-center gap-1 font-medium text-primary hover:underline"><Paperclip size={12} aria-hidden="true" />Anexar PDF<input type="file" accept="application/pdf,image/*" className="sr-only" aria-label={`Anexar arquivo à cotação de ${x.fornecedorNome ?? 'fornecedor'}`} disabled={anexar.isPending} onChange={(e) => { void enviar(x, e.target.files?.[0]); e.target.value = '' }} /></label>
  </>
  const editar = (x: Cotacao) => <button type="button" onClick={() => onEditar(x)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline" aria-label={`Editar cotação de ${x.fornecedorNome ?? 'fornecedor'}`}><Pencil size={12} aria-hidden="true" />Editar</button>
  const avisoUnico = unico ? 'Com uma só cotação não há comparação: o menor preço e o menor prazo só aparecem com duas ou mais.' : null

  if (celular) {
    const par = (rotulo: string, valor: ReactNode, forte = false) => <div className="flex items-start justify-between gap-3 py-2">
      <dt className="min-w-0 break-words text-text-secondary">{rotulo}</dt>
      <dd className={`shrink-0 max-w-[60%] break-words text-right tabular-nums ${forte ? destaque : 'text-text-primary'}`}>{valor}</dd>
    </div>
    return <div>
      <ul aria-label="Comparativo das cotações por fornecedor" className="grid gap-2">
        {c.cotacoes.map((x) => <li key={x.id} className="rounded-lg border border-border bg-surface px-4 py-3 text-xs">
          <div className="flex items-start justify-between gap-2"><p className="min-w-0 break-words text-sm font-semibold text-text-primary">{nome(x)}</p>{selo(x)}</div>
          <dl className="mt-1 divide-y divide-border">
            {r.itens.map((i) => <Fragment key={i.id}>{par(`${i.nome ?? 'Item'} (${formatQtd(i.quantidadePedida)} ${i.unidade})`, preco(x, i.id), Boolean(linhaDe(x, i.id)?.menorPreco))}</Fragment>)}
            {par('Total', total(x), true)}
            {par('Prazo de entrega', prazo(x), Boolean(x.menorPrazo))}
            {par('Validade', validade(x))}
            {x.observacao ? par('Observação', x.observacao) : null}
            {par('Anexos', anexos(x))}
          </dl>
          {!travado ? <div className="mt-2 flex justify-end">{editar(x)}</div> : null}
        </li>)}
      </ul>
      {avisoUnico ? <p className="mt-2 text-[11px] text-text-muted">{avisoUnico}</p> : null}
    </div>
  }

  return <div className="relative overflow-x-auto rounded-lg border border-border bg-surface">
    <table className="w-full min-w-[520px] text-left text-sm">
      <caption className="sr-only">Comparativo das cotações por fornecedor</caption>
      <thead className="border-b border-border text-[11px] text-text-muted"><tr>
        <th scope="col" className="px-4 py-2 font-medium">Item</th>
        {c.cotacoes.map((x) => <th key={x.id} scope="col" className="px-4 py-2 text-right font-medium">
          <span className="block text-text-primary">{nome(x)}</span>
          <span className="mt-1 inline-flex flex-wrap justify-end gap-1">{selo(x)}</span>
        </th>)}
      </tr></thead>
      <tbody className="divide-y divide-border">
        {r.itens.map((i) => <tr key={i.id}>
          <th scope="row" className="px-4 py-2 font-medium text-text-primary">{i.nome ?? 'Item'}<span className="block text-[11px] font-normal text-text-muted">{formatQtd(i.quantidadePedida)} {i.unidade}</span></th>
          {c.cotacoes.map((x) => <td key={x.id} className={`whitespace-nowrap px-4 py-2 text-right tabular-nums ${linhaDe(x, i.id)?.menorPreco ? destaque : 'text-text-secondary'}`}>{preco(x, i.id)}</td>)}
        </tr>)}
        <tr className="border-t-2 border-border">
          <th scope="row" className="px-4 py-2 font-semibold text-text-primary">Total</th>
          {c.cotacoes.map((x) => <td key={x.id} className={`whitespace-nowrap px-4 py-2 text-right tabular-nums ${x.menorPreco ? destaque : 'text-text-secondary'}`}>{total(x)}</td>)}
        </tr>
        <tr>
          <th scope="row" className="px-4 py-2 font-medium text-text-primary">Prazo de entrega</th>
          {c.cotacoes.map((x) => <td key={x.id} className={`whitespace-nowrap px-4 py-2 text-right tabular-nums ${x.menorPrazo ? destaque : 'text-text-secondary'}`}>{prazo(x)}</td>)}
        </tr>
        <tr>
          <th scope="row" className="px-4 py-2 font-medium text-text-primary">Validade</th>
          {c.cotacoes.map((x) => <td key={x.id} className="whitespace-nowrap px-4 py-2 text-right text-text-secondary">{validade(x)}</td>)}
        </tr>
        <tr>
          <th scope="row" className="px-4 py-2 font-medium text-text-primary">Observação</th>
          {c.cotacoes.map((x) => <td key={x.id} className="max-w-[16rem] break-words px-4 py-2 text-right text-xs text-text-secondary">{x.observacao || '—'}</td>)}
        </tr>
        <tr>
          <th scope="row" className="px-4 py-2 font-medium text-text-primary">Anexos</th>
          {c.cotacoes.map((x) => <td key={x.id} className="px-4 py-2 text-right text-xs">{anexos(x)}</td>)}
        </tr>
        {!travado ? <tr>
          <th scope="row" className="px-4 py-2 font-medium text-text-primary"><span className="sr-only">Ações</span></th>
          {c.cotacoes.map((x) => <td key={x.id} className="px-4 py-2 text-right">{editar(x)}</td>)}
        </tr> : null}
      </tbody>
    </table>
    {avisoUnico ? <p className="border-t border-border px-4 py-2 text-[11px] text-text-muted">{avisoUnico}</p> : null}
  </div>
}

function CotacaoFormModal({ r, cotacao, comparativo, onClose }: { r: Requisicao; cotacao?: Cotacao; comparativo?: Comparativo; onClose: () => void }) {
  const salvar = useSalvarCotacao(r.id)
  const edicao = Boolean(cotacao)
  const [fornecedor, setFornecedor] = useState<FornecedorEscolhido | null>(cotacao ? { id: cotacao.fornecedorId, nome: cotacao.fornecedorNome ?? 'Fornecedor' } : null)
  const [valores, setValores] = useState<Record<string, string>>(() => Object.fromEntries(r.itens.map((i) => {
    const atual = cotacao?.itens.find((l) => l.requisicaoItemId === i.id)?.valorUnitario
    return [i.id, atual === null || atual === undefined ? '' : formatMoneyInput(atual)]
  })))
  const [prazo, setPrazo] = useState(cotacao?.prazoEntregaDias === null || cotacao?.prazoEntregaDias === undefined ? '' : String(cotacao.prazoEntregaDias))
  const [validade, setValidade] = useState(cotacao?.validade ?? '')
  const [observacao, setObservacao] = useState(cotacao?.observacao ?? '')
  const [anexo, setAnexo] = useState<File | null>(null)
  const [erro, setErro] = useState('')
  const jaCotados = useMemo(() => new Set((comparativo?.cotacoes ?? []).map((x) => x.fornecedorId)), [comparativo])

  async function confirmar() {
    if (!fornecedor?.id) { setErro('Escolha um fornecedor cadastrado.'); return }
    if (!edicao && jaCotados.has(fornecedor.id)) { setErro('Este fornecedor já tem cotação nesta requisição. Edite a existente.'); return }
    const lista: { requisicaoItemId: string; valorUnitario: number }[] = []
    for (const i of r.itens) {
      const v = parseDecimal(valores[i.id] ?? '')
      if (v === null) { setErro(`Informe o valor unitário de ${i.nome ?? 'cada item'} (até 2 casas decimais).`); return }
      lista.push({ requisicaoItemId: i.id, valorUnitario: v })
    }
    const dias = prazo.trim() === '' ? null : Number(prazo)
    if (dias !== null && (!Number.isInteger(dias) || dias < 0 || dias > 3650)) { setErro('O prazo de entrega vai de 0 a 3650 dias.'); return }
    try {
      await salvar.mutateAsync({ cotacaoId: cotacao?.id, input: { fornecedorId: fornecedor.id, prazoEntregaDias: dias, validade: validade || null, observacao: observacao.trim() || null, valores: lista }, anexo })
      toast.success(edicao ? 'Cotação atualizada.' : 'Cotação registrada.')
      onClose()
    } catch (error) {
      setErro(requisicaoErrorMessage(error, 'Não foi possível salvar a cotação.'))
    }
  }

  return <Modal title={edicao ? 'Editar cotação' : 'Registrar cotação'} description={`Requisição ${r.codigo}: o valor unitário de todos os itens.`} onClose={onClose} busy={salvar.isPending}>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void confirmar() }}>
      {edicao ? <p className="text-sm font-medium text-text-primary">{cotacao?.fornecedorNome}</p> : <FornecedorSelect value={fornecedor} onChange={setFornecedor} required />}
      <div className="space-y-2">
        {r.itens.map((i) => <div key={i.id} className="grid grid-cols-[1fr_9rem] items-end gap-3">
          <div className="min-w-0 text-sm text-text-primary"><span className="block break-words font-medium">{i.nome ?? 'Item'}</span><span className="text-[11px] text-text-muted">{formatQtd(i.quantidadePedida)} {i.unidade}</span></div>
          <Field label="Valor unitário (R$)"><MoneyInput aria-label={`Valor unitário de ${i.nome ?? 'item'}`} className={inputClass} value={valores[i.id] ?? ''} onValueChange={(texto) => setValores((v) => ({ ...v, [i.id]: texto }))} /></Field>
        </div>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Prazo de entrega (dias)"><input type="number" min={0} max={3650} className={inputClass} value={prazo} onChange={(e) => setPrazo(e.target.value)} /></Field>
        <Field label="Validade da proposta"><DatePicker aria-label="Validade da proposta" value={validade} onChange={setValidade} /></Field>
      </div>
      <Field label="Observação"><textarea maxLength={500} rows={2} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={observacao} onChange={(e) => setObservacao(e.target.value)} /></Field>
      <Field label={edicao ? 'Novo anexo (opcional)' : 'Proposta em PDF (opcional)'}><input type="file" accept="application/pdf,image/*" aria-label="Arquivo da cotação" className="block w-full text-xs text-text-secondary" onChange={(e) => setAnexo(e.target.files?.[0] ?? null)} /></Field>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Voltar</button><button type="submit" disabled={salvar.isPending} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar cotação'}</button></div>
    </form>
  </Modal>
}

/** Escolha da vencedora: a justificativa só é pedida quando a escolhida não é a de menor total. */
export function AprovarCotacaoModal({ r, onClose }: { r: Requisicao; onClose: () => void }) {
  const comparativo = useComparativo(r.id)
  const aprovar = useAprovarComCotacao()
  const [escolhida, setEscolhida] = useState('')
  const [justificativa, setJustificativa] = useState('')
  const [erro, setErro] = useState('')
  const cotacoes = comparativo.data?.cotacoes ?? []
  const escolhidaCotacao = cotacoes.find((x) => x.id === escolhida)
  const maisBarata = escolhidaCotacao ? escolhidaCotacao.menorPreco || cotacoes.length === 1 : true
  const exigeJustificativa = Boolean(escolhidaCotacao) && !maisBarata

  async function confirmar() {
    if (!escolhidaCotacao) { setErro('Escolha a cotação vencedora.'); return }
    if (exigeJustificativa && !justificativa.trim()) { setErro('Justifique a escolha de uma cotação que não é a mais barata.'); return }
    try {
      await aprovar.mutateAsync({ requisicaoId: r.id, cotacaoId: escolhidaCotacao.id, justificativa: exigeJustificativa ? justificativa.trim() : null })
      toast.success(`Requisição ${r.codigo} aprovada com a cotação de ${escolhidaCotacao.fornecedorNome ?? 'fornecedor'}.`)
      onClose()
    } catch (error) {
      setErro(requisicaoErrorMessage(error, 'Não foi possível aprovar a requisição.'))
    }
  }

  return <Modal title="Aprovar com cotação vencedora" description={`Escolha a cotação de ${r.codigo}. As demais ficam descartadas e os valores deixam de poder ser editados.`} onClose={onClose} busy={aprovar.isPending}>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void confirmar() }}>
      {comparativo.isLoading ? <p role="status" className="text-sm text-text-secondary">Carregando cotações…</p> : null}
      {comparativo.isError ? <p role="alert" className="text-sm text-danger">Não foi possível carregar as cotações.</p> : null}
      <fieldset className="space-y-2"><legend className="sr-only">Cotação vencedora</legend>
        {cotacoes.map((x) => <label key={x.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2 text-sm has-[:checked]:border-primary">
          <input type="radio" name="vencedora" value={x.id} checked={escolhida === x.id} onChange={() => { setEscolhida(x.id); setErro('') }} className="mt-1" />
          <span className="min-w-0 flex-1"><span className="block font-medium text-text-primary">{x.fornecedorNome}</span>
            <span className="block text-xs text-text-secondary">{formatBRL(x.total)}{x.prazoEntregaDias !== null && x.prazoEntregaDias !== undefined ? ` · ${plural(x.prazoEntregaDias, 'dia', 'dias')}` : ''}{x.vencida ? ' · proposta vencida' : ''}</span></span>
          <span className="flex flex-wrap justify-end gap-1">{x.menorPreco ? <StatusBadge tone="success">Menor preço</StatusBadge> : null}{x.menorPrazo ? <StatusBadge tone="info">Menor prazo</StatusBadge> : null}</span>
        </label>)}
      </fieldset>
      {exigeJustificativa ? <Field label="Por que não a cotação mais barata? (obrigatório)"><textarea autoFocus maxLength={500} rows={3} className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} /></Field> : null}
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2"><button type="button" disabled={aprovar.isPending} onClick={onClose} className={secondaryButton}>Voltar</button><button type="submit" disabled={aprovar.isPending || !cotacoes.length} className={primaryButton}>{aprovar.isPending ? 'Aprovando…' : 'Aprovar requisição'}</button></div>
    </form>
  </Modal>
}

function HistoricoCotacoes({ requisicaoId }: { requisicaoId: string }) {
  const historico = useCotacoesHistorico(requisicaoId)
  const comparativo = useComparativo(requisicaoId)
  const usuarios = useTenantUsers()
  const nomes = useMemo(() => new Map((usuarios.data ?? []).map((u) => [u.id, u.nome])), [usuarios.data])
  const fornecedores = useMemo(() => new Map((comparativo.data?.cotacoes ?? []).map((x) => [x.id, x.fornecedorNome ?? 'Fornecedor'])), [comparativo.data])
  if (historico.isLoading || !historico.data?.length) return null
  const valor = (campo: string, v?: string | null) => v === null || v === undefined || v === '' ? '—' : campo === 'situacao' ? (SITUACAO_COTACAO[v]?.label ?? v) : campo === 'validade' ? diaTexto(v) : campo.startsWith('valorUnitario') ? formatBRL(v) : v
  return <details className="rounded-lg border border-border bg-surface">
    <summary className="cursor-pointer px-4 py-2 text-xs font-medium text-text-primary">Histórico das cotações ({historico.data.length})</summary>
    <ul className="space-y-2 px-4 pb-3">{historico.data.map((h, i) => <li key={`${h.cotacaoId}-${h.campo}-${h.alteradoEm}-${i}`} className="text-xs text-text-secondary">
      <span className="font-medium text-text-primary">{fornecedores.get(h.cotacaoId) ?? 'Cotação'} · {rotuloCampoCotacao(h.campo)}</span>
      {h.campo === 'registrada' ? null : <span className="break-words">: {valor(h.campo, h.valorAntigo)} → <span className="font-medium text-text-primary">{valor(h.campo, h.valorNovo)}</span></span>}
      <span className="block text-[11px] text-text-muted">{h.alteradoPor ? nomes.get(h.alteradoPor) ?? 'Usuário' : 'Sistema'} · {dataHora.format(new Date(h.alteradoEm))}</span>
    </li>)}</ul>
  </details>
}
