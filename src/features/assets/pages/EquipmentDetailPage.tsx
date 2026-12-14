import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { enderecoDaLista } from '@/lib/ultima-lista'
import { ArrowLeft, CalendarClock, ClipboardList, Edit3, FileText, Gauge, History, ListChecks, MoveRight, ChevronLeft, ChevronRight, Wallet, Wrench } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { getAuthState } from '@/features/auth/session'
import { EquipmentStateControl, EquipmentStateNote, EquipmentStateSummary } from '../components/EquipmentStateControl'
import { EquipmentStateHistorySection } from '../components/EquipmentStateHistorySection'
import { stateRole } from '../utils/equipment-state'
import { EquipmentDocumentsSection } from '../components/EquipmentDocumentsSection'
import { EquipmentPhotoSection } from '../components/EquipmentPhotoSection'
import { EquipmentChecklistSection } from '../components/EquipmentChecklistSection'
import { EquipmentMeasurementsSection } from '../components/EquipmentMeasurementsSection'
import { EquipmentLabelRow } from '../components/EquipmentLabelRow'
import { EquipmentPartsSection } from '../components/EquipmentPartsSection'
import { EquipmentMovementsSection } from '../components/EquipmentMovementsSection'
import { EquipmentTransferControl } from '../components/EquipmentTransferControl'
import { useEquipment, useEquipmentWorkOrders, useHospital, useSector } from '../api/assets'
import { workOrderStatusLabel } from '@/lib/status-tones'
import type { Equipment } from '../types'
import { Badge } from '@/components/ui/Badge'
import { dossieEquipamentoBody } from '@/features/dashboard/api/documents'
import { EXPORT_BACKEND_SUPPORT } from '@/features/dashboard/components/export-builder-model'
import { GenerateDocumentButton } from '@/features/dashboard/components/GenerateDocumentButton'
import { EquipmentCostsSection } from '@/features/custos/components/EquipmentCostsSection'
import { CoberturaSelo } from '@/features/contratos/components/CoberturaSelo'
import { EmprestimoBadge } from '../components/EmprestimoBadge'

type EquipmentTab = 'dados' | 'medicoes' | 'checklists' | 'ots' | 'pecas' | 'documentos' | 'estados' | 'movimentacoes' | 'custos'
const tabs: Array<{ id: EquipmentTab; label: string; Icon: typeof Gauge }> = [
  { id: 'dados', label: 'Dados', Icon: Gauge },
  { id: 'medicoes', label: 'Histórico de medições', Icon: History },
  { id: 'estados', label: 'Histórico de estado', Icon: History },
  { id: 'movimentacoes', label: 'Movimentações', Icon: MoveRight },
  { id: 'checklists', label: 'Checklists', Icon: ListChecks },
  { id: 'ots', label: 'OTs', Icon: ClipboardList },
  { id: 'pecas', label: 'Peças trocadas', Icon: Wrench },
]

export function EquipmentDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  // ?aba=custos abre direto a aba (links dos indicadores de custo, Epic 32)
  const [searchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState<EquipmentTab>(searchParams.get('aba') === 'custos' && getAuthState().user?.roles.includes('admin_cliente') ? 'custos' : 'dados')
  const equipment = useEquipment(id)
  const sector = useSector(equipment.data?.setorId ?? '')
  const hospital = useHospital(sector.data?.hospitalId ?? '')
  const orders = useEquipmentWorkOrders(id)
  const roles = getAuthState().user?.roles ?? []
  const isAdmin = roles.includes('admin_cliente')
  const role = stateRole(roles)
  // Backend: documentos só para admin_cliente e tecnico; alterar validade/excluir só admin_cliente.
  const canReadDocuments = isAdmin || roles.includes('tecnico')
  const canGenerateDossier = EXPORT_BACKEND_SUPPORT.dossieEquipamento && canReadDocuments
  // Epic 32: custos só para o Admin do Cliente.
  const visibleTabs = [...tabs, ...(canReadDocuments ? [{ id: 'documentos' as const, label: 'Documentos', Icon: FileText }] : []), ...(isAdmin ? [{ id: 'custos' as const, label: 'Custos', Icon: Wallet }] : [])]
  const nextPreventive = useMemo(() => (orders.data ?? [])
    .filter((order) => order.tipo === 'PREVENTIVA' && order.status === 'AGENDADA' && order.dataAgendada)
    .sort((left, right) => Date.parse(left.dataAgendada ?? '') - Date.parse(right.dataAgendada ?? ''))[0], [orders.data])

  if (equipment.isLoading) return <AdminPageShell help="equipamento" title="Equipamento" subtitle="Ativos"><div aria-label="Carregando equipamento" aria-busy="true" className="h-96 animate-pulse rounded-lg border border-border bg-surface" /></AdminPageShell>
  if (equipment.isError || !equipment.data) return <AdminPageShell help="equipamento" title="Equipamento" subtitle="Ativos"><section role="alert" className="rounded-lg border border-danger/40 bg-surface p-5 text-sm"><p>Não foi possível carregar este equipamento. Verifique se ele está disponível para seu perfil.</p><button type="button" onClick={() => void equipment.refetch()} className="mt-3 text-primary underline">Tentar novamente</button><Link to="/assets" className="ml-4 inline-flex items-center gap-2 text-text-secondary underline"><ArrowLeft size={14} />Lista de equipamentos</Link></section></AdminPageShell>

  return <AdminPageShell help="equipamento" title={equipment.data.nome} subtitle="Detalhe do equipamento">
    <div className="mx-auto max-w-6xl">
      <div className="mb-4">
        <Link to={enderecoDaLista('equipamentos')} className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary hover:text-text-primary"><ArrowLeft size={14} />Equipamentos</Link>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-xs text-text-muted">{equipment.data.codigo} · {hospital.data?.nome ?? 'Hospital'}{sector.data?.nome ? ` › ${sector.data.nome}` : ''}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5"><h2 className="min-w-0 break-words text-xl font-semibold">{equipment.data.nome}</h2><EquipmentStateSummary equipment={equipment.data} /><EmprestimoBadge emprestimo={equipment.data.emprestimo} /></div>
          <EquipmentStateNote equipment={equipment.data} />
          {canReadDocuments ? <div className="mt-1.5"><CoberturaSelo equipamentoId={id} linkContrato={isAdmin} /></div> : null}
        </div>
        <div role="group" aria-label="Ações do equipamento" className="grid w-full grid-cols-2 items-start gap-2 sm:flex sm:w-auto sm:flex-wrap">
          {canGenerateDossier ? <GenerateDocumentButton label="Gerar dossiê do equipamento" body={dossieEquipamentoBody(equipment.data.id)} filename={`dossie-${equipment.data.codigo}.pdf`} align="start" fullWidthMobile className="max-sm:col-span-2" /> : null}
          <EquipmentStateControl equipment={equipment.data} role={role} />
          <EquipmentTransferControl equipment={equipment.data} hospitalId={sector.data?.hospitalId ?? ''} role={role} />
          {isAdmin ? <button type="button" onClick={() => navigate(`/assets/${id}/edit`)} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border px-3 text-xs font-semibold text-text-primary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-sm:col-span-2 max-sm:h-11"><Edit3 aria-hidden="true" size={14} />Editar</button> : null}
        </div>
      </div>

      <ScrollableTabs activeTab={activeTab}>
        {visibleTabs.map(({ id: tabId, label, Icon }, index) => <button key={tabId} type="button" role="tab" id={`equipment-tab-${tabId}`} aria-selected={activeTab === tabId} aria-controls="equipment-tab-panel" tabIndex={activeTab === tabId ? 0 : -1} onClick={() => setActiveTab(tabId)} onKeyDown={(event) => handleTabKeyDown(event, index, setActiveTab, visibleTabs)} className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-md px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === tabId ? 'bg-primary text-bg-brand' : 'text-text-secondary hover:bg-bg hover:text-text-primary'}`}><Icon size={14} />{label}</button>)}
      </ScrollableTabs>

      <section id="equipment-tab-panel" role="tabpanel" aria-labelledby={`equipment-tab-${activeTab}`} className="mt-4 outline-none focus-visible:ring-2 focus-visible:ring-primary">
        {activeTab === 'dados' ? <EquipmentData equipment={equipment.data} canWritePhoto={canReadDocuments} order={nextPreventive} ordersLoading={orders.isLoading} isAdmin={isAdmin} /> : null}
        {activeTab === 'medicoes' ? <EquipmentMeasurementsSection equipmentId={id} isAdmin={isAdmin} /> : null}
        {activeTab === 'estados' ? <EquipmentStateHistorySection equipmentId={id} isAdmin={isAdmin} /> : null}
        {activeTab === 'checklists' ? <EquipmentChecklistSection equipment={equipment.data} isAdmin={isAdmin} /> : null}
        {activeTab === 'ots' ? <WorkOrdersPanel orders={orders.data ?? []} loading={orders.isLoading} error={orders.isError} retry={() => void orders.refetch()} /> : null}
        {activeTab === 'pecas' ? <EquipmentPartsSection equipmentId={id} /> : null}
        {activeTab === 'movimentacoes' ? <EquipmentMovementsSection equipmentId={id} /> : null}
        {activeTab === 'custos' && isAdmin ? <EquipmentCostsSection equipmentId={id} /> : null}
        {activeTab === 'documentos' && canReadDocuments ? <EquipmentDocumentsSection equipmentId={id} canWrite={canReadDocuments} canManage={isAdmin} /> : null}
      </section>
    </div>
  </AdminPageShell>
}

function EquipmentData({ equipment, canWritePhoto, order, ordersLoading, isAdmin }: { equipment: Equipment; canWritePhoto: boolean; order?: { codigo: string; dataAgendada: string | null; checklistId: string | null }; ordersLoading: boolean; isAdmin: boolean }) {
  return <div className="grid gap-4 xl:grid-cols-[1.05fr_1fr]">
    <section className="rounded-lg border border-border bg-surface p-5">
      <h3 className="text-sm font-semibold">Identificação</h3>
      <dl className="mt-3 divide-y divide-border/70">{([
        ['Código', equipment.codigo], ['Categoria', equipment.categoriaNome ?? <MissingCategory equipmentId={equipment.id} isAdmin={isAdmin} />], ['Modelo', equipment.modelo], ['Nº série', equipment.numeroSerie], ['Fabricante', equipment.marca],
        ['Classe de risco ANVISA', equipment.classeRiscoAnvisa], ['Criticidade', equipment.criticidade], ['Instalação', formatDate(equipment.dataInstalacao)], ['Garantia até', formatDate(equipment.dataGarantiaFim)],
      ] as Array<[string, ReactNode]>).flatMap(([label, value]) => [<div key={label} className="flex min-h-10 items-center justify-between gap-4 py-2"><dt className="text-xs text-text-muted">{label}</dt><dd className="break-all text-right text-xs font-medium text-text-primary">{value || '—'}</dd></div>, ...(label === 'Nº série' && isAdmin ? [<EquipmentLabelRow key="etiqueta" equipmentId={equipment.id} />] : [])])}</dl>
      {Object.keys(equipment.dadosGerais ?? {}).length ? <div className="mt-5 border-t border-border pt-4"><h4 className="text-xs font-semibold">Dados gerais</h4><dl className="mt-2 divide-y divide-border/70">{Object.entries(equipment.dadosGerais ?? {}).map(([key, value]) => <div key={key} className="flex min-h-9 items-center justify-between gap-4 py-2"><dt className="text-xs text-text-muted">{key}</dt><dd className="break-all text-right text-xs text-text-primary">{displayValue(value)}</dd></div>)}</dl></div> : null}
    </section>
    <div className="space-y-4">
      <EquipmentPhotoSection equipmentId={equipment.id} nome={equipment.nome} fotoVersao={equipment.fotoVersao} hasLegacyPhoto={Boolean(equipment.fotoUrl)} canWrite={canWritePhoto} canDelete={isAdmin} />
      <section className="rounded-lg border border-border bg-surface p-5">
        <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-md bg-bg text-text-secondary"><Gauge size={16} /></span><h3 className="text-sm font-semibold">Indicadores</h3></div>
        <p className="mt-4 text-[11px] text-text-muted">Os indicadores deste equipamento ainda não estão disponíveis. Acompanhe MTBF e disponibilidade em Relatórios.</p>
      </section>
      <section className="rounded-lg border border-border bg-surface p-5">
        <div className="flex items-center gap-2"><CalendarClock size={16} className="text-text-secondary" /><h3 className="text-sm font-semibold">Próxima manutenção preventiva</h3></div>
        {ordersLoading ? <div aria-busy="true" className="mt-4 h-14 animate-pulse rounded-md bg-bg" /> : order ? <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-medium">{order.codigo}</p><p className="mt-1 text-xs text-text-secondary">Agendada para {formatDate(order.dataAgendada)}{order.checklistId ? ' · Checklist vinculado' : ''}</p></div><Badge variant="neutral">Agendada</Badge></div> : <p className="mt-3 text-xs text-text-secondary">Nenhuma OT preventiva agendada.</p>}
        {isAdmin ? <Link to={`/work-orders/new?equipamentoId=${encodeURIComponent(equipment.id)}`} className="mt-4 inline-flex h-9 items-center rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Agendar OT preventiva</Link> : <p className="mt-2 text-[11px] text-text-muted">Apenas Admin do Cliente pode agendar uma OT.</p>}
      </section>
    </div>
  </div>
}

function MissingCategory({ equipmentId, isAdmin }: { equipmentId: string; isAdmin: boolean }) {
  return <span className="inline-flex flex-wrap items-center justify-end gap-2"><span className="text-text-muted">Sem categoria</span>{isAdmin ? <Link to={`/assets/${equipmentId}/edit`} className="font-semibold text-primary underline">Definir categoria</Link> : null}</span>
}

function WorkOrdersPanel({ orders, loading, error, retry }: { orders: Array<{ id: string; codigo: string; tipo: string; status: string; dataAgendada: string | null; concluidaEm: string | null }>; loading: boolean; error: boolean; retry: () => void }) {
  if (loading) return <div aria-label="Carregando ordens de trabalho" aria-busy="true" className="h-56 animate-pulse rounded-lg border border-border bg-surface" />
  if (error) return <section role="alert" className="rounded-lg border border-danger/40 bg-surface p-5 text-sm"><p>Não foi possível carregar as ordens deste equipamento.</p><button type="button" onClick={retry} className="mt-2 text-xs text-primary underline">Tentar novamente</button></section>
  if (!orders.length) return <EmptyPanel title="Nenhuma OT vinculada" detail="Não há ordens de trabalho para este equipamento." />
  return <div className="overflow-x-auto rounded-lg border border-border bg-surface"><table className="tabular-nums w-full min-w-[620px] border-collapse text-left"><thead><tr className="table-head h-11 text-[11px]"><th scope="col" className="px-4">Código</th><th scope="col" className="px-4">Tipo</th><th scope="col" className="px-4">Status</th><th scope="col" className="px-4">Data agendada</th><th scope="col" className="px-4">Concluída em</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id} className="row-idle row-divider h-11 text-xs"><td className="px-4 font-medium">{order.codigo}</td><td className="px-4 text-text-secondary">{order.tipo === 'PREVENTIVA' ? 'Preventiva' : 'Corretiva'}</td><td className="px-4 text-text-secondary">{workOrderStatusLabel(order.status)}</td><td className="px-4 text-text-secondary">{formatDate(order.dataAgendada)}</td><td className="px-4 text-text-secondary">{formatDate(order.concluidaEm)}</td></tr>)}</tbody></table></div>
}

function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <section className="grid min-h-48 place-items-center rounded-lg border border-dashed border-border bg-surface p-6 text-center"><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs text-text-secondary">{detail}</p></div></section>
}

/** Barra de abas rolável: degradê nas bordas que escondem abas e a aba ativa sempre entra na vista. */
function ScrollableTabs({ activeTab, children }: { activeTab: string; children: ReactNode }) {
  const listRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const update = useCallback(() => {
    const list = listRef.current
    if (!list) return
    setEdges({ left: list.scrollLeft > 4, right: list.scrollLeft + list.clientWidth < list.scrollWidth - 4 })
  }, [])
  useEffect(() => {
    update()
    const list = listRef.current
    if (!list || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(update)
    observer.observe(list)
    Array.from(list.children).forEach((child) => observer.observe(child))
    void document.fonts?.ready.then(update)
    return () => observer.disconnect()
  }, [update])
  useEffect(() => {
    document.getElementById(`equipment-tab-${activeTab}`)?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' })
  }, [activeTab])
  return <div className="relative mt-5">
    <div ref={listRef} role="tablist" aria-label="Seções do equipamento" onScroll={update} className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-border bg-surface p-1">{children}</div>
    {edges.left ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-px left-px flex w-14 items-center justify-start rounded-l-lg bg-gradient-to-r from-surface via-surface to-transparent pl-1"><button type="button" tabIndex={-1} onClick={() => listRef.current?.scrollBy({ left: -160, behavior: 'smooth' })} className="pointer-events-auto grid size-7 place-items-center rounded-md text-text-secondary hover:bg-bg"><ChevronLeft size={14} /></button></span> : null}
    {edges.right ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-px right-px flex w-14 items-center justify-end rounded-r-lg bg-gradient-to-l from-surface via-surface to-transparent pr-1"><button type="button" tabIndex={-1} onClick={() => listRef.current?.scrollBy({ left: 160, behavior: 'smooth' })} className="pointer-events-auto grid size-7 place-items-center rounded-md text-text-secondary hover:bg-bg"><ChevronRight size={14} /></button></span> : null}
  </div>
}

function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: number, setActive: (tab: EquipmentTab) => void, availableTabs: typeof tabs) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const offset = event.key === 'ArrowRight' ? 1 : -1
  const next = (current + offset + availableTabs.length) % availableTabs.length
  setActive(availableTabs[next].id)
  document.getElementById(`equipment-tab-${availableTabs[next].id}`)?.focus()
}

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(date)
}

function displayValue(value: unknown) {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return '—'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}
