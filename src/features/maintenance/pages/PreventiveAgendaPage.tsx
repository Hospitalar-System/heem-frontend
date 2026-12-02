import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useHospitals, useSectors } from '@/features/assets/api/assets'
import { useReportIndicators } from '@/features/dashboard/api/reports'
import { AgendaPreventivaIndicators } from '@/features/dashboard/components/AgendaPreventivaIndicators'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { endOfSystemDay, startOfSystemDay } from '@/lib/system-day'
import {
  agendaErrorMessage, diasDoMes, isoDia, origemAgendaLabel, parseDia, situacaoAgendaLabel, somaDias, useAgenda, type AgendaItem,
} from '../api/agenda'
import { WorkOrdersTabs } from '../components/WorkOrdersTabs'

const SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
// Situação por cor E por sinal: glifo na frente (✓ concluída, ▲ atrasada, ○ agendada, ✕ não realizada); a previsão do
// plano continua tracejada e sem glifo. Bordas fortes para o tema claro.
const tomChip: Record<string, string> = {
  em_dia: 'border-info bg-bg text-text-primary',
  atrasada: 'border-danger bg-surface text-text-primary',
  concluida: 'border-primary bg-primary-soft text-text-primary',
  nao_realizada: 'border-text-muted bg-surface-hi text-text-secondary',
  prevista: 'border-dashed border-text-secondary bg-bg text-text-secondary',
}
const glifoSituacao: Record<string, string> = { concluida: '✓', atrasada: '▲', em_dia: '○', nao_realizada: '✕' }
const corGlifo: Record<string, string> = { concluida: 'text-primary', atrasada: 'text-danger', em_dia: 'text-info', nao_realizada: 'text-text-muted' }
function Glifo({ situacao }: { situacao: string }) {
  const g = glifoSituacao[situacao]
  return g ? <span aria-hidden="true" className={`mr-1 font-bold ${corGlifo[situacao] ?? ''}`}>{g}</span> : null
}
const tomBadge = (situacao: string) => situacao === 'concluida' ? 'success' as const : situacao === 'atrasada' ? 'danger' as const : situacao === 'em_dia' ? 'info' as const : 'muted' as const
const mesLabel = (ano: number, mes: number) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(ano, mes, 1))
const diaLabel = (iso: string) => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(parseDia(iso))

/** Texto curto do item no calendário: código do equipamento (e da OT, quando há). */
const itemTexto = (item: AgendaItem) => item.tipo === 'ot' && item.codigo ? `${item.equipamentoCodigo} · ${item.codigo}` : item.equipamentoCodigo
const itemTitulo = (item: AgendaItem) => `${item.equipamentoCodigo} ${item.equipamentoNome} — ${situacaoAgendaLabel(item.situacao)} (${origemAgendaLabel(item.origem)})`

/**
 * Epic 27 (27.1): calendário das preventivas do mês. OTs com a situação (agendada, atrasada, concluída, não realizada) e
 * as próximas datas dos planos (previsão, ainda sem OT). Filtros de hospital, setor e técnico; abaixo de sm, lista por dia.
 */
export function PreventiveAgendaPage() {
  const hoje = new Date()
  const [ano, setAno] = useState(hoje.getFullYear())
  const [mes, setMes] = useState(hoje.getMonth())
  const [visao, setVisao] = useState<'mes' | 'semana'>('mes')
  const [semanaInicio, setSemanaInicio] = useState(() => somaDias(hoje, -((hoje.getDay() + 6) % 7)))
  const [hospitalId, setHospitalId] = useState('')
  const [setorId, setSetorId] = useState('')
  const [tecnicoId, setTecnicoId] = useState('')
  const [diaAberto, setDiaAberto] = useState<string | null>(null)
  const hospitals = useHospitals()
  const sectors = useSectors(hospitalId, {}, Boolean(hospitalId))
  const users = useTenantUsers()
  const tecnicos = (users.data ?? []).filter((user) => user.role === 'tecnico' && user.ativo !== false)
  const dias = useMemo(() => (visao === 'mes' ? diasDoMes(ano, mes) : Array.from({ length: 7 }, (_, i) => somaDias(semanaInicio, i))), [visao, ano, mes, semanaInicio])
  const desde = isoDia(dias[0])
  const ate = isoDia(dias[dias.length - 1])
  const agenda = useAgenda({ desde, ate, hospitalId, setorId, tecnicoId })
  // indicadores do mês em foco (na semana, o mês da quinta-feira)
  const mesFoco = visao === 'mes' ? new Date(ano, mes, 1) : new Date(dias[3].getFullYear(), dias[3].getMonth(), 1)
  const indicadores = useReportIndicators({ desde: startOfSystemDay(isoDia(mesFoco)), ate: endOfSystemDay(isoDia(new Date(mesFoco.getFullYear(), mesFoco.getMonth() + 1, 0))), ...(hospitalId ? { hospitalId } : {}), ...(setorId ? { setorId } : {}) }, 'hospital')

  const porDia = useMemo(() => {
    const mapa = new Map<string, AgendaItem[]>()
    for (const item of agenda.data?.itens ?? []) mapa.set(item.data, [...(mapa.get(item.data) ?? []), item])
    return mapa
  }, [agenda.data])
  const hojeIso = isoDia(hoje)
  const mover = (delta: number) => {
    if (visao === 'semana') { setSemanaInicio((atual) => somaDias(atual, delta * 7)); return }
    const d = new Date(ano, mes + delta, 1)
    setAno(d.getFullYear())
    setMes(d.getMonth())
  }
  const irParaHoje = () => { setAno(hoje.getFullYear()); setMes(hoje.getMonth()); setSemanaInicio(somaDias(hoje, -((hoje.getDay() + 6) % 7))) }
  // na semana, todos os dias entram; no mês, só os do mês em foco
  const doPeriodo = (d: Date) => visao === 'semana' || d.getMonth() === mes
  const diasComItem = dias.filter((d) => doPeriodo(d) && (porDia.get(isoDia(d))?.length ?? 0) > 0)
  const rotuloPeriodo = visao === 'mes' ? mesLabel(ano, mes) : `${new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(dias[0])} a ${new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(dias[6])}`

  return <AdminPageShell help="ots" title="Ordens de Trabalho" subtitle="Agenda das preventivas">
    <WorkOrdersTabs />
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Visão" className="flex rounded-md border border-border p-0.5">
          {(['mes', 'semana'] as const).map((v) => <button key={v} type="button" aria-pressed={visao === v} onClick={() => setVisao(v)} className={`h-8 rounded px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary ${visao === v ? 'bg-primary text-bg-brand' : 'text-text-secondary hover:bg-bg'}`}>{v === 'mes' ? 'Mês' : 'Semana'}</button>)}
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Período">
          <button type="button" onClick={() => mover(-1)} aria-label={visao === 'mes' ? 'Mês anterior' : 'Semana anterior'} className="grid size-9 place-items-center rounded-md border border-border text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ChevronLeft aria-hidden="true" size={16} /></button>
          <h2 aria-live="polite" className="min-w-40 text-center text-sm font-semibold text-text-primary first-letter:uppercase">{rotuloPeriodo}</h2>
          <button type="button" onClick={() => mover(1)} aria-label={visao === 'mes' ? 'Próximo mês' : 'Próxima semana'} className="grid size-9 place-items-center rounded-md border border-border text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ChevronRight aria-hidden="true" size={16} /></button>
          <button type="button" onClick={irParaHoje} className="ml-1 h-9 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Hoje</button>
        </div>
        <label className="grid min-w-40 gap-1 text-xs text-text-secondary"><span>Hospital</span><Select size="sm" aria-label="Hospital" value={hospitalId} onChange={(next) => { setHospitalId(next); setSetorId('') }} options={[{ value: '', label: 'Todos' }, ...(hospitals.data ?? []).map((h) => ({ value: h.id, label: h.nome }))]} /></label>
        <label className="grid min-w-40 gap-1 text-xs text-text-secondary"><span>Setor</span><Select size="sm" aria-label="Setor" value={setorId} disabled={!hospitalId} onChange={setSetorId} options={[{ value: '', label: 'Todos' }, ...(sectors.data ?? []).map((s) => ({ value: s.id, label: s.nome }))]} /></label>
        <label className="grid min-w-40 gap-1 text-xs text-text-secondary"><span>Técnico</span><Select size="sm" aria-label="Técnico" value={tecnicoId} onChange={setTecnicoId} options={[{ value: '', label: 'Todos' }, ...tecnicos.map((u) => ({ value: u.id, label: u.nome }))]} /></label>
      </div>

      <ul aria-label="Legenda" className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-text-secondary">
        {(['em_dia', 'atrasada', 'concluida', 'nao_realizada', 'prevista'] as const).map((s) => <li key={s} className="flex items-center gap-1.5"><span aria-hidden="true" className={`inline-flex h-4 w-7 items-center justify-center rounded border text-[11px] leading-none ${tomChip[s]}`}>{glifoSituacao[s] ? <span className={`font-bold ${corGlifo[s]}`}>{glifoSituacao[s]}</span> : null}</span>{situacaoAgendaLabel(s)}</li>)}
      </ul>

      {agenda.isError ? <p role="alert" className="rounded-lg border border-border bg-surface p-4 text-xs text-danger">{agendaErrorMessage(agenda.error)} <button type="button" onClick={() => void agenda.refetch()} className="font-medium text-primary hover:underline">Tentar novamente</button></p> : null}
      {agenda.data?.truncado ? <p role="status" className="rounded-md border aviso-alerta px-3 py-2 text-xs text-text-secondary">A agenda passou do limite de itens e foi cortada. Filtre por hospital, setor ou técnico.</p> : null}

      {/* sm+: grade do mês */}
      <div aria-busy={agenda.isLoading} className="hidden overflow-hidden rounded-lg border border-border bg-surface sm:block">
        <div className="grid grid-cols-7 border-b border-border bg-bg text-center text-[11px] font-medium text-text-muted">{SEMANA.map((d) => <div key={d} className="py-1.5">{d}</div>)}</div>
        <div className="grid grid-cols-7">{dias.map((d) => {
          const iso = isoDia(d)
          const itens = porDia.get(iso) ?? []
          const foraDoMes = visao === 'mes' && d.getMonth() !== mes
          const limite = visao === 'semana' ? itens.length : 3
          return <div key={iso} aria-label={`${diaLabel(iso)}${itens.length ? `, ${itens.length} ${itens.length === 1 ? 'item' : 'itens'}` : ''}`} className={`border-b border-r border-border p-1.5 ${visao === 'semana' ? 'min-h-56' : 'min-h-24'} ${foraDoMes ? 'bg-bg' : ''}`}>
            <p className={`mb-1 text-[11px] ${iso === hojeIso ? 'inline-grid size-5 place-items-center rounded-full bg-primary font-semibold text-bg-brand' : foraDoMes ? 'text-text-muted' : 'text-text-secondary'}`}>{d.getDate()}</p>
            <ul className="space-y-1">{itens.slice(0, limite).map((item, index) => <li key={`${item.otId ?? item.planoId}-${index}`}><ChipAgenda item={item} /></li>)}</ul>
            {itens.length > limite ? <button type="button" onClick={() => setDiaAberto(iso)} className="mt-1 text-[11px] font-medium text-primary hover:underline">+{itens.length - limite} mais</button> : null}
          </div>
        })}</div>
      </div>

      {/* abaixo de sm: lista por dia (só os dias do mês com item) */}
      <div className="space-y-3 sm:hidden">
        {agenda.isLoading ? <div aria-busy="true" aria-label="Carregando agenda" className="h-24 animate-pulse rounded-lg bg-surface" />
          : diasComItem.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface px-4 py-6 text-center text-xs text-text-muted">{visao === 'mes' ? 'Nenhuma preventiva neste mês.' : 'Nenhuma preventiva nesta semana.'}</p>
          : diasComItem.map((d) => { const iso = isoDia(d); return <section key={iso} aria-label={diaLabel(iso)} className="rounded-lg border border-border bg-surface p-3">
            <h3 className="text-xs font-semibold text-text-primary first-letter:uppercase">{diaLabel(iso)}</h3>
            <ul className="mt-2 space-y-1.5">{(porDia.get(iso) ?? []).map((item, index) => <li key={`${item.otId ?? item.planoId}-${index}`}><ChipAgenda item={item} detalhado /></li>)}</ul>
          </section> })}
      </div>

      {indicadores.data?.agendaPreventiva ? <AgendaPreventivaIndicators data={indicadores.data.agendaPreventiva} /> : null}
    </div>
    {diaAberto ? <Modal title={diaLabel(diaAberto)} description="Preventivas do dia" onClose={() => setDiaAberto(null)}>
      <ul className="space-y-1.5">{(porDia.get(diaAberto) ?? []).map((item, index) => <li key={`${item.otId ?? item.planoId}-${index}`}><ChipAgenda item={item} detalhado /></li>)}</ul>
    </Modal> : null}
  </AdminPageShell>
}

/** OT: link para o detalhe. Previsão do plano: só o aviso (ainda não virou OT). */
function ChipAgenda({ item, detalhado = false }: { item: AgendaItem; detalhado?: boolean }) {
  const classe = `block truncate rounded border px-1.5 py-0.5 text-[11px] ${tomChip[item.situacao] ?? tomChip.em_dia}`
  const conteudo = detalhado
    ? <span className="flex flex-wrap items-center gap-1.5"><span className="font-medium"><Glifo situacao={item.situacao} />{itemTexto(item)}</span><span className="min-w-0 truncate text-text-secondary">{item.equipamentoNome}</span><Badge variant={tomBadge(item.situacao)}>{situacaoAgendaLabel(item.situacao)}</Badge></span>
    : <><Glifo situacao={item.situacao} /><span className="sr-only">{situacaoAgendaLabel(item.situacao)}: </span>{itemTexto(item)}</>
  if (item.tipo === 'ot' && item.otId) return <Link to={`/work-orders/${item.otId}`} title={itemTitulo(item)} className={`${classe} outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-primary`}>{conteudo}</Link>
  return <span title={`${itemTitulo(item)}: ainda não virou OT`} className={classe}>{conteudo}</span>
}
