import type { UseQueryResult } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { formatBRL } from '@/lib/money'
import { plural } from '@/lib/plural'
import { useContratosPage, type TipoContrato } from '@/features/contratos/api/contratos'
import type { ReportIndicators } from '../api/reports'
import { formatCount, formatMetric, formatPercent } from '../components/report-format'
import type { Aviso } from './avisos'
import { ExtraCard, ExtraEmpty, ExtraError, ExtraLoading, ExtraRow, ExtraSub } from './ExtraCard'

export type IndicatorsQuery = Pick<UseQueryResult<ReportIndicators>, 'data' | 'isPending' | 'isError' | 'refetch'>
const WINDOW = 'Últimos 30 dias'

const estadoLabels: Record<string, string> = { ativo: 'Apto', nao_apto: 'Não apto', em_manutencao: 'Em manutenção', inativo: 'Inativo', desativado: 'Desativado', descartado: 'Descartado', obsoleto: 'Obsoleto' }
const estadoColors: Record<string, string> = { ativo: 'var(--primary)', nao_apto: 'var(--danger)', em_manutencao: 'var(--warning)', obsoleto: 'var(--obsoleto)' }
/** Estado desconhecido aparece cru (humanizado); nunca some. */
const estadoLabel = (estado: string) => estadoLabels[estado] ?? estado.replaceAll('_', ' ')

/** Agenda das preventivas (Epic 27): aderência à data prevista e carga das próximas semanas. */
export function AgendaCard({ query }: { query: IndicatorsQuery }) {
  const a = query.data?.agendaPreventiva ?? null
  const semanas = a?.cargaPorSemana ?? []
  const maximo = Math.max(1, ...semanas.map((s) => s.agendadas + s.previstas))
  const data = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/')
  return <ExtraCard id="extra-agenda" title="Agenda das preventivas" subtitle="Aderência e carga por semana" chip="Próximas semanas">
    {query.isPending ? <ExtraLoading label="Carregando a agenda das preventivas" />
      : query.isError ? <ExtraError message="Não foi possível carregar a agenda." onRetry={() => void query.refetch()} />
      : !a ? <ExtraEmpty title="Sem dados da agenda" hint="Aparece quando houver preventivas agendadas." />
      : <>
        <div role="group" aria-label="Aderência à data prevista">
          <p className="text-xs font-medium text-text-secondary">Aderência à data prevista</p>
          <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{formatPercent(a.percentualNaDataPrevista ?? null)}</p>
          <p className="mt-1 text-[11px] font-medium text-text-muted">{a.feitasNaDataPrevista} de {a.concluidas} concluídas no dia previsto</p>
        </div>
        <ol aria-label="Carga por semana" className="mt-3 border-t border-border pt-3">{semanas.map((s) => <li key={s.inicio} className="grid grid-cols-[3rem_1fr_auto] items-center gap-2.5 py-1 text-[13px]">
          <span className="text-text-secondary">{data(s.inicio)}</span>
          <span aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-full bg-bg"><span className="bg-primary" style={{ width: `${(s.agendadas / maximo) * 100}%` }} /><span className="bg-primary-soft" style={{ width: `${(s.previstas / maximo) * 100}%` }} /></span>
          <span className="tabular-nums text-text-primary">{plural(s.agendadas, 'agendada', 'agendadas')}{s.previstas ? ` + ${plural(s.previstas, 'prevista', 'previstas')}` : ''}</span>
        </li>)}</ol>
      </>}
  </ExtraCard>
}

/** Estoque (Epic 30): alertas, valor parado e itens mais usados. */
export function StockCard({ query, janela = WINDOW }: { query: IndicatorsQuery; janela?: string }) {
  const e = query.data?.estoque ?? null
  const maisUsados = Array.isArray(e?.maisUsados) ? e.maisUsados.slice(0, 3) : []
  return <ExtraCard id="extra-stock" title="Estoque" subtitle="Alertas e consumo" chip={janela}>
    {query.isPending ? <ExtraLoading label="Carregando o estoque" />
      : query.isError ? <ExtraError message="Não foi possível carregar o estoque." onRetry={() => void query.refetch()} />
      : !e ? <ExtraEmpty title="Sem dados de estoque" hint="Aparecem quando houver itens e movimentações." />
      : <>
        <div>
          <ExtraRow label="Abaixo do mínimo" value={formatCount(e.itensAbaixoDoMinimo)} tone={e.itensAbaixoDoMinimo > 0 ? 'warning' : 'neutral'} to="/estoque/alertas" />
          <ExtraRow label="Lotes vencendo" value={formatCount(e.lotesVencendo)} tone={e.lotesVencendo > 0 ? 'warning' : 'neutral'} to="/estoque/alertas" />
          <ExtraRow label="Pendentes de devolução" value={formatCount(e.retiradasPendentes)} to="/estoque/retiradas" />
          <ExtraRow label="Valor parado" value={e.valorParado == null ? '—' : formatBRL(e.valorParado)} />
          <ExtraRow label="Última contagem" value={e.ultimaContagem ? `${plural(e.ultimaContagem.itensContados, 'item', 'itens')} · ${plural(e.ultimaContagem.itensComDiferenca, 'diferença', 'diferenças')}` : 'Nenhuma ainda'} />
        </div>
        <ExtraSub title="Mais usados no período">
          {maisUsados.length === 0 ? <p className="text-[11px] text-text-muted">Nenhuma retirada ou baixa no período.</p>
            : <ol aria-label="Itens mais usados">{maisUsados.map((i, index) => <li key={i.itemId} className="flex justify-between gap-3 py-1 text-[13px]"><span className="min-w-0 truncate text-text-primary" title={`${index + 1}. ${i.nome}`}>{index + 1}. {i.nome}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatCount(i.quantidade)} {i.unidade}</span></li>)}</ol>}
        </ExtraSub>
      </>}
  </ExtraCard>
}

/** Custos e orçamentos (Epics 28 e 32). */
export function CostsCard({ query, janela = WINDOW }: { query: IndicatorsQuery; janela?: string }) {
  const c = query.data?.custos ?? null
  const o = query.data?.orcamentos ?? null
  const maisCaros = (c?.maisCaros ?? []).slice(0, 3)
  return <ExtraCard id="extra-costs" title="Custos e orçamentos" subtitle="Manutenção e aprovações" chip={janela}>
    {query.isPending ? <ExtraLoading label="Carregando custos e orçamentos" />
      : query.isError ? <ExtraError message="Não foi possível carregar custos e orçamentos." onRetry={() => void query.refetch()} />
      : !c && !o ? <ExtraEmpty title="Sem custos nem orçamentos" hint="Aparecem quando houver lançamentos ou orçamentos no período." />
      : <>
        <div>
          <ExtraRow label="Custo no período" value={c ? formatBRL(c.custoPeriodo) : '—'} to="/custos" />
          <ExtraRow label="Equipamentos acima do limite" value={c ? formatCount(c.acimaDoLimite) : '—'} tone={c && c.acimaDoLimite > 0 ? 'warning' : 'neutral'} to="/custos" />
          <ExtraRow label="Orçamentos aguardando" value={o ? formatCount(o.aguardandoAprovacao) : '—'} tone={o && o.aguardandoAprovacao > 0 ? 'warning' : 'neutral'} />
          <ExtraRow label="Taxa de aprovação" value={o ? formatPercent(o.taxaAprovacaoPercentual ?? null) : '—'} />
          <ExtraRow label="Valor aprovado" value={o ? formatBRL(o.valorAprovadoNoPeriodo) : '—'} />
        </div>
        {maisCaros.length ? <ExtraSub title="Equipamentos mais caros"><ol aria-label="Equipamentos mais caros">{maisCaros.map((i, index) => <li key={i.equipamentoId} className="flex justify-between gap-3 py-1 text-[13px]"><span className="min-w-0 truncate text-text-primary" title={`${index + 1}. ${i.codigo} · ${i.nome}`}>{index + 1}. {i.codigo} · {i.nome}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatBRL(i.valor)}</span></li>)}</ol></ExtraSub> : null}
      </>}
  </ExtraCard>
}

/** Compras (Epic 37): requisições abertas, tempo até a entrada, economia e gasto por fornecedor. Só o administrador; sem o bloco, o cartão não aparece. */
export function ComprasCard({ query, janela = WINDOW }: { query: IndicatorsQuery; janela?: string }) {
  const c = query.data?.compras ?? null
  if (!query.isPending && !query.isError && !c) return null
  const fornecedores = (c?.gastoPorFornecedor ?? []).slice(0, 3)
  return <ExtraCard id="extra-compras" title="Compras" subtitle="Requisições, economia e fornecedores" chip={janela}>
    {query.isPending ? <ExtraLoading label="Carregando as compras" />
      : query.isError ? <ExtraError message="Não foi possível carregar as compras." onRetry={() => void query.refetch()} />
      : c ? <>
        <div>
          <ExtraRow label="Requisições abertas" value={formatCount(c.requisicoesAbertas)} tone={c.requisicoesAbertas > 0 ? 'warning' : 'neutral'} to="/estoque/requisicoes" />
          <ExtraRow label="Tempo até a entrada" value={c.tempoMedioAteEntradaHoras == null ? '—' : `${formatMetric(c.tempoMedioAteEntradaHoras)} h`} />
          <ExtraRow label="Economia nas cotações" value={c.economia == null ? '—' : formatBRL(c.economia)} />
          <ExtraRow label="Requisições com economia" value={formatCount(c.requisicoesComEconomia)} />
        </div>
        <ExtraSub title="Gasto por fornecedor">
          {fornecedores.length === 0 ? <p className="text-[11px] text-text-muted">Nenhuma nota fiscal de fornecedor no período.</p>
            : <ol aria-label="Gasto por fornecedor">{fornecedores.map((f, index) => <li key={f.fornecedorId} className="flex justify-between gap-3 py-1 text-[13px]"><span className="min-w-0 truncate text-text-primary" title={`${index + 1}. ${f.nome}`}>{index + 1}. {f.nome}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatBRL(f.valor)} · {plural(f.notas, 'nota', 'notas')}</span></li>)}</ol>}
        </ExtraSub>
      </> : null}
  </ExtraCard>
}

/** Contratos de manutenção (Epic 38): vigentes, vencendo, equipamentos sem cobertura e custo anual. Só o administrador; sem o bloco, o cartão não aparece. */
export function ContratosCard({ query, hospitalId }: { query: IndicatorsQuery; hospitalId?: string }) {
  const c = query.data?.contratos ?? null
  if (!query.isPending && !query.isError && !c) return null
  const hospitais = (c?.custoAnualPorHospital ?? []).slice(0, 3)
  return <ExtraCard id="extra-contratos" title="Contratos de manutenção" subtitle="Vigência, cobertura e custo anual" chip="Agora">
    {query.isPending ? <ExtraLoading label="Carregando os contratos" />
      : query.isError ? <ExtraError message="Não foi possível carregar os contratos." onRetry={() => void query.refetch()} />
      : c ? <>
        <div>
          <ExtraRow label="Contratos vigentes" value={formatCount(c.vigentes)} to="/settings/cadastros/contratos?situacao=vigente" />
          <ExtraRow label="Vencendo em 30 dias" value={formatCount(c.vencendo)} tone={c.vencendo > 0 ? 'warning' : 'neutral'} to="/settings/cadastros/contratos?situacao=vencendo" />
          <ExtraRow label="Equipamentos sem cobertura" value={formatCount(c.equipamentosSemCobertura)} tone={c.equipamentosSemCobertura > 0 ? 'warning' : 'neutral'} to="/assets?contrato=sem" />
          <ExtraRow label="Custo anual dos contratos" value={c.custoAnual == null ? '—' : formatBRL(c.custoAnual)} />
        </div>
        <VigentesPorTipo hospitalId={hospitalId} />
        {hospitais.length ? <ExtraSub title="Custo anual por hospital"><ol aria-label="Custo anual por hospital">{hospitais.map((h, index) => <li key={h.hospitalId} className="flex justify-between gap-3 py-1 text-[13px]"><span className="min-w-0 truncate text-text-primary" title={`${index + 1}. ${h.hospitalNome}`}>{index + 1}. {h.hospitalNome}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatBRL(h.custoAnual)}</span></li>)}</ol></ExtraSub> : null}
      </> : null}
  </ExtraCard>
}

/** Divisão dos vigentes por tipo: o total de cada um vem do X-Total-Count da própria lista de contratos. */
function VigentesPorTipo({ hospitalId }: { hospitalId?: string }) {
  const terceirizado = useVigentesDoTipo('terceirizado', hospitalId)
  const servico = useVigentesDoTipo('prestacao_servico', hospitalId)
  if (terceirizado === undefined || servico === undefined) return null
  const linhas = [{ label: 'Terceirizado', total: terceirizado }, { label: 'Prestação de serviço', total: servico }]
  return <ExtraSub title="Vigentes por tipo"><ul aria-label="Contratos vigentes por tipo">{linhas.map((l) => <li key={l.label} aria-label={`${l.label}: ${formatCount(l.total)}`} className="flex justify-between gap-3 py-1 text-[13px]"><span className="min-w-0 truncate text-text-primary">{l.label}</span><span className="shrink-0 tabular-nums text-text-secondary">{formatCount(l.total)}</span></li>)}</ul></ExtraSub>
}

function useVigentesDoTipo(tipo: TipoContrato, hospitalId?: string): number | undefined {
  return useContratosPage({ tipo, situacao: 'vigente', ...(hospitalId ? { hospitalId } : {}) }, { pagina: 0, tamanho: 1 }).data?.total
}

/** Produtividade (Epic 23): top 5 técnicos por OTs concluídas e o tempo médio de execução. */
export function ProductivityCard({ query, janela = WINDOW }: { query: IndicatorsQuery; janela?: string }) {
  const lista = (query.data?.produtividadeTecnicos ?? []).slice(0, 5)
  const max = Math.max(1, ...lista.map((t) => t.otsConcluidas))
  const total = lista.reduce((sum, t) => sum + t.otsConcluidas, 0)
  const comTempo = lista.filter((t) => t.tempoMedioExecucaoMin != null)
  const pesoTempo = comTempo.reduce((sum, t) => sum + t.otsConcluidas, 0)
  const tempoGeral = pesoTempo > 0 ? comTempo.reduce((sum, t) => sum + (t.tempoMedioExecucaoMin as number) * t.otsConcluidas, 0) / pesoTempo : null
  return <ExtraCard id="extra-productivity" title="Produtividade" subtitle="OTs concluídas por técnico" chip={janela}>
    {query.isPending ? <ExtraLoading label="Carregando a produtividade" />
      : query.isError ? <ExtraError message="Não foi possível carregar a produtividade." onRetry={() => void query.refetch()} />
      : lista.length === 0 ? <ExtraEmpty title="Sem OTs concluídas por técnico" hint="Aparecem quando houver OTs concluídas no período." />
      : <>
        <div role="group" aria-label="Total de OTs concluídas">
          <p className="text-xs font-medium text-text-secondary">OTs concluídas pelos técnicos</p>
          <p className="mt-1 text-[26px] font-semibold leading-8 tracking-tight text-text-primary">{formatCount(total)}</p>
          <p className="mt-1 text-[11px] font-medium text-text-muted">{tempoGeral == null ? 'Sem tempo de execução registrado' : `${formatMetric(tempoGeral)} min de execução em média`}</p>
        </div>
        <ol aria-label="Produtividade dos técnicos" className="mt-3 border-t border-border pt-3">{lista.map((t, index) => <li key={t.tecnicoId} className="border-b border-border py-2.5 first:pt-0 last:border-b-0 last:pb-0">
        <div className="flex items-center gap-2.5 text-[13px]"><span className="min-w-0 flex-1 truncate text-text-secondary">{index + 1}. {t.nome}</span><span className="text-[11px] text-text-muted">{t.tempoMedioExecucaoMin == null ? 'sem tempo' : `${formatMetric(t.tempoMedioExecucaoMin)} min em média`}</span><span className="w-8 text-right text-sm font-semibold tabular-nums text-text-primary">{formatCount(t.otsConcluidas)}</span></div>
        <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full bg-primary" style={{ width: `${(t.otsConcluidas / max) * 100}%` }} /></div>
      </li>)}</ol>
      </>}
  </ExtraCard>
}

/** Parque por estado (Epic 24): equipamentos hoje em cada estado. */
export function ParkCard({ query }: { query: IndicatorsQuery }) {
  const lista = query.data?.parquePorEstado ?? []
  const total = lista.reduce((sum, i) => sum + i.quantidade, 0)
  return <ExtraCard id="extra-park" title="Parque por estado" subtitle={total ? `${formatCount(total)} equipamentos` : 'Equipamentos por estado'} chip="Agora">
    {query.isPending ? <ExtraLoading label="Carregando o parque" />
      : query.isError ? <ExtraError message="Não foi possível carregar o parque." onRetry={() => void query.refetch()} />
      : lista.length === 0 ? <ExtraEmpty title="Sem dados do parque" hint="Aparecem quando houver equipamentos cadastrados." />
      : <ul aria-label="Equipamentos por estado">{lista.map((i) => <li key={i.estado} className="flex items-center gap-2.5 border-b border-border py-2.5 first:pt-0 last:border-b-0 last:pb-0">
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: estadoColors[i.estado] ?? 'var(--text-muted)' }} />
        <span className="min-w-0 flex-1 text-[13px] text-text-secondary">{estadoLabel(i.estado)}</span>
        <span className="text-sm font-semibold tabular-nums text-text-primary">{formatCount(i.quantidade)}</span>
        <span className="w-12 text-right text-[11px] tabular-nums text-text-muted">{total ? formatPercent((i.quantidade / total) * 100) : '—'}</span>
      </li>)}</ul>}
  </ExtraCard>
}

const toneBorder = { neutral: 'border-transparent', warning: 'border-warning', danger: 'border-danger' } as const
const toneTag = { warning: { text: 'Atenção', cls: 'badge-warning' }, danger: { text: 'Crítico', cls: 'badge-danger' } } as const
const toneValue = { neutral: 'text-text-primary', warning: 'text-warning', danger: 'text-danger' } as const

/** Avisos: um atalho por tema, com o número e a tela de origem (empréstimos, contratos, visitas, reincidentes...). */
/**
 * Classes do último atalho para a grade fechar sem buraco com qualquer quantidade: duas colunas a partir de sm
 * (ímpar ocupa as duas) e, na linha inteira, três colunas em xl (o último ocupa o que sobrar da linha).
 */
function classeDoUltimo(total: number, largo: boolean) {
  const sm = total % 2 === 1 ? 'sm:col-span-2' : ''
  if (!largo) return sm
  const xl = total % 3 === 1 ? 'xl:col-span-3' : total % 3 === 2 ? 'xl:col-span-2' : 'xl:col-span-1'
  return `${sm} ${xl}`.trim()
}

export function AvisosCard({ avisos, largo = false }: { avisos: Aviso[]; /** Linha inteira em xl, em três colunas, quando o cartão ficaria sozinho. */ largo?: boolean }) {
  return <ExtraCard id="extra-avisos" title="Avisos" subtitle="Atalhos para o que pede atenção" chip="Agora" className={largo ? 'xl:col-span-2' : ''}>
    <ul aria-label="Avisos" className={`grid grid-cols-1 gap-2 sm:grid-cols-2 ${largo ? 'xl:grid-cols-3' : ''}`}>
      {avisos.map((a, index) => {
        const tag = a.tone === 'neutral' ? null : toneTag[a.tone]
        const body = <><span className="flex items-start justify-between gap-2"><span className="text-[11px] font-medium text-text-secondary">{a.label}</span>{tag ? <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${tag.cls}`}>{tag.text}</span> : null}</span><span className="mt-0.5 flex items-baseline gap-1.5"><span className={`text-sm font-semibold tabular-nums ${toneValue[a.tone]}`}>{a.value}</span>{a.note ? <span className="text-[11px] text-text-muted">{a.note}</span> : null}</span></>
        const cls = `block rounded-lg border bg-bg px-3 py-2 ${toneBorder[a.tone]}`
        const ultimo = index === avisos.length - 1 ? classeDoUltimo(avisos.length, largo) : ''
        return <li key={a.key} className={ultimo || undefined}>{a.to
          ? <Link to={a.to} aria-label={`${a.label}: ${a.value}${a.note ? `, ${a.note}` : ''}${tag ? `, ${tag.text.toLowerCase()}` : ''}`} className={`${cls} outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary`}>{body}</Link>
          : <div role="group" aria-label={`${a.label}: ${a.value}`} className={cls}>{body}</div>}</li>
      })}
    </ul>
  </ExtraCard>
}
