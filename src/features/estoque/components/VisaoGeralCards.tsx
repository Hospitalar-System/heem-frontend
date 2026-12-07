import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Boxes, ChevronRight, PackageSearch } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chartTooltipProps } from '@/components/charts/ChartTooltip'
import { useIsMobile } from '@/components/ui/useIsMobile'
import { plural } from '@/lib/plural'
import { formatMoney, formatQtd } from '../api/estoque'
import type { VisaoGeralEstoque } from '../types'

/** O que cada cartão precisa saber da leitura única (carregando e erro são por cartão, o vazio é de cada um). */
export interface EstadoLeitura { isPending: boolean; isError: boolean; refetch: () => void }

const cartaoClass = 'flex min-w-0 flex-col rounded-xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.04] xl:p-5'
const linkClass = 'underline decoration-dotted underline-offset-4 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary'
const dataCurta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const mesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })

/** Moldura de um cartão: título, estados carregando e erro, e o vazio quando `vazio` for verdadeiro. */
export function Cartao({ id, titulo, nota, estado, vazio, vazioTexto, className = '', children }: { id: string; titulo: string; nota?: ReactNode; estado: EstadoLeitura; vazio?: boolean; vazioTexto?: string; className?: string; children: ReactNode }) {
  if (estado.isPending) return <section aria-label={`Carregando ${titulo}`} aria-busy="true" className={`min-h-[220px] animate-pulse rounded-xl border border-border bg-surface ${className}`} />
  return <section aria-labelledby={`${id}-titulo`} className={`${cartaoClass} ${className}`}>
    <h2 id={`${id}-titulo`} className="text-sm font-semibold text-text-primary">{titulo}</h2>
    {nota ? <p className="mt-1 text-[11px] text-text-muted">{nota}</p> : null}
    {estado.isError ? <div role="alert" className="mt-4 grid flex-1 place-items-center rounded-lg border border-dashed border-border bg-bg/40 px-5 py-8 text-center">
      <div className="flex flex-col items-center"><AlertCircle aria-hidden="true" size={20} className="mb-2 text-danger" /><p className="text-xs text-text-secondary">Não foi possível carregar este bloco.</p><button type="button" onClick={estado.refetch} className="mt-2 text-xs font-semibold text-primary underline">Tentar novamente</button></div>
    </div> : vazio ? <div role="status" className="mt-4 grid flex-1 place-items-center rounded-lg border border-dashed border-border bg-bg/40 px-5 py-8 text-center">
      <div className="flex flex-col items-center"><span className="mb-2 grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Boxes aria-hidden="true" size={15} /></span><p className="text-xs text-text-muted">{vazioTexto ?? 'Sem dados no período.'}</p></div>
    </div> : <div className="mt-3 flex-1">{children}</div>}
  </section>
}

type Tom = 'success' | 'warning' | 'danger' | 'info' | 'neutral'
const tomClass: Record<Tom, string> = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger', info: 'badge-info', neutral: 'badge-neutral' }
const pontoClass: Record<Tom, string> = { success: 'bg-primary', warning: 'bg-warning', danger: 'bg-danger', info: 'bg-info', neutral: 'bg-text-muted' }

/** Número principal, na mesma forma dos cartões do dashboard; leva à tela de origem já filtrada quando há `to`. */
export function CartaoNumero({ rotulo, valor, nota, tom, to, estado }: { rotulo: string; valor: string; nota: string; tom: Tom; to?: string; estado: EstadoLeitura }) {
  if (estado.isPending) return <div aria-label={`Carregando ${rotulo}`} aria-busy="true" className="h-[118px] animate-pulse rounded-lg border border-border bg-surface xl:h-[147px]" />
  const corpo = <>
    <h2 className="text-[13px] font-medium leading-5 text-text-secondary">{rotulo}</h2>
    <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{estado.isError ? '—' : valor}</p>
    <p className={`mt-auto inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ${tomClass[estado.isError ? 'neutral' : tom]}`}><span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${pontoClass[estado.isError ? 'neutral' : tom]}`} /><span className="truncate">{estado.isError ? 'Indisponível' : nota}</span></p>
  </>
  const base = 'relative flex min-h-[118px] flex-col rounded-lg border border-border bg-surface p-4 xl:min-h-[147px] xl:p-5'
  if (!to || estado.isError) return <article aria-label={rotulo} className={base}>{corpo}</article>
  return <Link to={to} aria-label={`${rotulo}: ${valor}. Ver`} className={`${base} group outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary`}>{corpo}<ChevronRight aria-hidden="true" size={16} className="absolute right-3 top-4 text-text-muted group-hover:text-text-primary" /></Link>
}

/** Saldo por local em barras horizontais (valor para o administrador, quantidade para o técnico); cada barra leva ao local. */
export function SaldoPorLocal({ data, estado }: { data?: VisaoGeralEstoque; estado: EstadoLeitura }) {
  const locais = data?.saldoPorLocal ?? []
  const comValores = Boolean(data?.comValores)
  const medida = (l: (typeof locais)[number]) => (comValores ? Number(l.valor ?? 0) : Number(l.quantidade))
  const maior = Math.max(...locais.map(medida), 0)
  return <Cartao id="visao-saldo-local" titulo="Saldo por local" nota={comValores ? 'Valor em estoque pelo custo médio; itens sem custo ficam fora do valor' : 'Quantidade de itens em cada local'} estado={estado} vazio={locais.length === 0} vazioTexto="Nenhum local com saldo ainda." className="h-full">
    <ul aria-label="Saldo por local" className="space-y-3">
      {locais.slice(0, 8).map((l) => {
        const largura = maior > 0 ? Math.max(4, Math.round((medida(l) / maior) * 100)) : 0
        return <li key={l.localId}>
          <Link to={`/estoque/itens?localId=${l.localId}`} aria-label={`${l.nome}: ${plural(l.itens, 'item', 'itens')}${comValores ? `, ${formatMoney(l.valor)}` : ''}. Ver itens do local`} className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="flex items-baseline justify-between gap-3 text-xs"><span className="min-w-0 truncate font-medium text-text-primary group-hover:text-primary">{l.nome}</span><span className="shrink-0 whitespace-nowrap tabular-nums text-text-secondary">{comValores ? (l.valor === null ? 'sem custo' : formatMoney(l.valor)) : plural(l.itens, 'item', 'itens')}</span></span>
            <span aria-hidden="true" className="mt-1 block h-2 overflow-hidden rounded-full bg-bg"><span className="block h-full rounded-full bg-primary" style={{ width: `${largura}%` }} /></span>
            <span className="mt-1 block text-[11px] text-text-muted">{plural(l.itens, 'item', 'itens')}{l.divergentes > 0 ? ` · ${plural(l.divergentes, 'saldo negativo', 'saldos negativos')}` : ''}</span>
          </Link>
        </li>
      })}
    </ul>
    {locais.length > 8 ? <p className="mt-3 text-[11px] text-text-muted">Mostrando os 8 primeiros de {locais.length} locais.</p> : null}
  </Cartao>
}

/** Consumo do período: itens mais usados e a série dos últimos 12 meses. */
export function ConsumoDoPeriodo({ data, estado }: { data?: VisaoGeralEstoque; estado: EstadoLeitura }) {
  const maisUsados = data?.consumo.maisUsados ?? []
  const serie = (data?.consumo.serieMensal ?? []).map((m) => ({ mes: mesCurto.format(new Date(`${m.mes}T00:00:00Z`)).replace('.', ''), usos: m.usos, ano: m.mes.slice(0, 4) }))
  const semUso = (data?.consumo.serieMensal ?? []).every((m) => m.usos === 0)
  return <Cartao id="visao-consumo" titulo="Consumo do período" nota={`Retiradas e baixas dos últimos ${data?.dias ?? 30} dias, menos o que voltou`} estado={estado} vazio={maisUsados.length === 0 && semUso} vazioTexto="Nenhuma retirada ou baixa no período." className="h-full">
    <h3 className="text-xs font-medium text-text-secondary">Mais usados</h3>
    {maisUsados.length === 0 ? <p className="mt-2 text-xs text-text-muted">Nenhum item usado no período.</p> : <ol aria-label="Itens mais usados no período" className="mt-2 space-y-1.5 text-xs">
      {maisUsados.slice(0, 5).map((i, n) => <li key={i.itemId} className="flex justify-between gap-3"><Link to={`/estoque/itens/${i.itemId}`} className={`min-w-0 truncate text-text-primary ${linkClass}`}>{n + 1}. {i.nome}</Link><span className="shrink-0 whitespace-nowrap tabular-nums text-text-secondary">{formatQtd(i.quantidade)} {i.unidade}{i.valor !== null && data?.comValores ? ` · ${formatMoney(i.valor)}` : ''}</span></li>)}
    </ol>}
    <h3 className="mt-4 text-xs font-medium text-text-secondary">Registros de uso por mês</h3>
    <div role="img" aria-label={`Registros de uso por mês: ${serie.map((m) => `${m.mes}/${m.ano}: ${m.usos}`).join(', ')}`} className="mt-2 h-[150px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={serie} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
          <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} interval={0} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} width={28} allowDecimals={false} />
          <Tooltip {...chartTooltipProps} formatter={(value) => [String(value), 'Registros de uso']} labelFormatter={(_, p) => { const ponto = p?.[0]?.payload as { mes: string; ano: string } | undefined; return ponto ? `${ponto.mes}/${ponto.ano}` : '' }} />
          <Bar dataKey="usos" name="Registros de uso" fill="var(--primary)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </Cartao>
}

/** Onde se consome, em dois cartões de mesma forma (par de alturas parecidas): por setor e por equipamento. */
function ConsumoPorGrupo({ id, titulo, rotulo, vazioTexto, grupos, comValores, estado }: { id: string; titulo: string; rotulo: string; vazioTexto: string; grupos: { id: string; nome: string; apoio: string | null; usos: number; valor: number | null }[]; comValores: boolean; estado: EstadoLeitura }) {
  return <Cartao id={id} titulo={titulo} nota="Usos ligados a um equipamento (baixa, OT ou chamado)" estado={estado} vazio={grupos.length === 0} vazioTexto={vazioTexto} className="h-full">
    <ul aria-label={rotulo} className="space-y-2 text-xs">{grupos.slice(0, 5).map((g) => <li key={g.id} className="flex justify-between gap-3"><span className="min-w-0"><span className="block truncate text-text-primary">{g.nome}</span>{g.apoio ? <span className="block truncate text-[11px] text-text-muted">{g.apoio}</span> : null}</span><span className="shrink-0 whitespace-nowrap tabular-nums text-text-secondary">{plural(g.usos, 'uso', 'usos')}{comValores && g.valor !== null ? ` · ${formatMoney(g.valor)}` : ''}</span></li>)}</ul>
  </Cartao>
}

export function ConsumoPorSetor({ data, estado }: { data?: VisaoGeralEstoque; estado: EstadoLeitura }) {
  const grupos = (data?.consumo.porSetor ?? []).map((s) => ({ id: s.id, nome: s.nome, apoio: s.codigo, usos: s.usos, valor: s.valor }))
  return <ConsumoPorGrupo id="visao-consumo-setor" titulo="Consumo por setor" rotulo="Consumo por setor" vazioTexto="Nenhum setor com uso no período." grupos={grupos} comValores={Boolean(data?.comValores)} estado={estado} />
}

export function ConsumoPorEquipamento({ data, estado }: { data?: VisaoGeralEstoque; estado: EstadoLeitura }) {
  const grupos = (data?.consumo.porEquipamento ?? []).map((e) => ({ id: e.id, nome: e.nome, apoio: [e.codigo, e.setorNome].filter(Boolean).join(' · ') || null, usos: e.usos, valor: e.valor }))
  return <ConsumoPorGrupo id="visao-consumo-equipamento" titulo="Consumo por equipamento" rotulo="Consumo por equipamento" vazioTexto="Nenhum equipamento com uso no período." grupos={grupos} comValores={Boolean(data?.comValores)} estado={estado} />
}

function ultimaMovimentacao(iso: string | null) {
  if (!iso) return 'Nunca movimentado'
  const dias = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000))
  return `${dataCurta.format(new Date(iso))} · há ${plural(dias, 'dia', 'dias')}`
}

/** Itens com saldo e sem movimentação há N dias, do mais valioso para o menos. */
export function ItensParados({ data, estado }: { data?: VisaoGeralEstoque; estado: EstadoLeitura }) {
  const parados = data?.parados
  const itens = parados?.itens ?? []
  const comValores = Boolean(data?.comValores)
  const celular = useIsMobile()
  const valorDo = (i: (typeof itens)[number]) => (i.valor === null ? 'sem custo' : formatMoney(i.valor))
  return <Cartao id="visao-parados" titulo="Itens parados" nota={parados ? `Com saldo e sem movimentação há ${plural(parados.dias, 'dia', 'dias')} (prazo do cliente)` : undefined} estado={estado} vazio={itens.length === 0} vazioTexto="Nenhum item parado. Tudo que tem saldo foi movimentado dentro do prazo.">
    <div className="mb-2 flex items-center gap-2 text-xs text-text-secondary"><PackageSearch aria-hidden="true" size={14} className="text-warning" />{plural(parados?.total ?? 0, 'item parado', 'itens parados')}</div>
    {celular ? <ul aria-label="Itens parados no estoque" className="divide-y divide-border text-xs">
      {itens.map((i) => <li key={i.itemId} className="py-2.5 first:pt-0 last:pb-0">
        <Link to={`/estoque/itens/${i.itemId}`} className={`font-medium text-text-primary ${linkClass}`}>{i.nome}</Link>
        <p className="mt-1 tabular-nums text-text-secondary">{formatQtd(i.saldo)} {i.unidade}{comValores ? ` · ${valorDo(i)}` : ''}</p>
        <p className="mt-0.5 text-[11px] text-text-muted">{ultimaMovimentacao(i.ultimaMovimentacao)}</p>
      </li>)}
    </ul> : <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-xs">
      <caption className="sr-only">Itens parados no estoque</caption>
      <thead><tr className="border-b border-border text-left text-[11px] text-text-muted"><th scope="col" className="py-2 pr-3 font-medium">Item</th><th scope="col" className="px-3 py-2 text-right font-medium">Saldo</th>{comValores ? <th scope="col" className="px-3 py-2 text-right font-medium">Valor</th> : null}<th scope="col" className="py-2 pl-3 font-medium">Última movimentação</th></tr></thead>
      <tbody>{itens.map((i) => <tr key={i.itemId} className="border-b border-border last:border-0">
        <td className="max-w-[16rem] truncate py-2 pr-3"><Link to={`/estoque/itens/${i.itemId}`} className={`font-medium text-text-primary ${linkClass}`}>{i.nome}</Link></td>
        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-text-secondary">{formatQtd(i.saldo)} {i.unidade}</td>
        {comValores ? <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-text-secondary">{valorDo(i)}</td> : null}
        <td className="whitespace-nowrap py-2 pl-3 text-text-secondary">{ultimaMovimentacao(i.ultimaMovimentacao)}</td>
      </tr>)}</tbody>
    </table></div>}
    {parados && parados.total > itens.length ? <p className="mt-3 text-[11px] text-text-muted">Mostrando os {itens.length} de maior valor, de {parados.total} itens parados.</p> : null}
  </Cartao>
}

/** O que pede atenção além dos números: última contagem, saldos negativos e itens sem custo. */
export function AtencaoDoEstoque({ data, estado, admin, alertasTo = '/estoque/alertas' }: { data?: VisaoGeralEstoque; estado: EstadoLeitura; admin: boolean; alertasTo?: string }) {
  const r = data?.resumo
  const ultima = r?.ultimaContagem ?? null
  const linhas: ReactNode[] = []
  if (r) {
    linhas.push(<li key="contagem">{ultima
      ? <>Última contagem aprovada: <Link to={`/estoque/contagens/${ultima.contagemId}`} className={`font-medium text-text-primary ${linkClass}`}>{ultima.localNome ?? 'local'}</Link>, em {dataCurta.format(new Date(ultima.aprovadaEm))}: {plural(ultima.itensContados, 'item contado', 'itens contados')}, {ultima.itensComDiferenca} com diferença, {plural(ultima.ajustes, 'ajuste', 'ajustes')}.</>
      : <>Nenhuma contagem aprovada ainda. <Link to="/estoque/contagens" className={`font-medium text-text-primary ${linkClass}`}>Ver contagens</Link>.</>}</li>)
    if (r.saldosNegativos > 0) linhas.push(<li key="negativos"><span className="font-medium text-danger">{plural(r.saldosNegativos, 'saldo negativo', 'saldos negativos')}</span> (baixa maior que o saldo do local). {admin ? <Link to={alertasTo} className={`font-medium text-text-primary ${linkClass}`}>Corrigir nos alertas</Link> : 'Avise o administrador.'}</li>)
    if (admin && (r.itensSemCusto ?? 0) > 0) linhas.push(<li key="sem-custo">{plural(r.itensSemCusto ?? 0, 'item com saldo está sem custo e fica', 'itens com saldo estão sem custo e ficam')} fora do valor em estoque. Registre a entrada com o valor unitário para calcular.</li>)
  }
  return <Cartao id="visao-atencao" titulo="Atenção" estado={estado} vazio={false}>
    <ul className="space-y-2 text-xs leading-5 text-text-secondary">{linhas}</ul>
  </Cartao>
}
