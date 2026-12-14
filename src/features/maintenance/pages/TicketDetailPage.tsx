import { pauseReasonLabel, pausedFor, PAUSE_REASONS_STOP_SLA, timelineLabel } from '../utils/pausa'
import { enderecoDaLista } from '@/lib/ultima-lista'
import { AlertTriangle, ArrowLeft, CalendarClock, ClipboardPlus, MapPin, UserRound } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode, type RefObject } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { Modal } from '@/components/ui/Modal'
import { useEquipment, useHospitals, useSectorsForHospitals } from '@/features/assets/api/assets'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { useUserHospitalLinks } from '@/features/tenants-users/api/users'
import type { TenantUser } from '@/features/tenants-users/types'
import { apiClient } from '@/lib/axios'
import { ticketActionErrorMessage, useAddTicketParts, useAssignTicketResponsible, useAssumeTicket, useChangeTicketStatus, useCreateCorrectiveWorkOrder, useReopenTicket, useSetTicketType, useTicket, useTicketHistory, useTicketParts } from '../api/tickets'
import { TicketSlaBadge } from '../components/TicketSlaBadge'
import { formatSlaDeadline } from '../utils/sla'
import { ticketCauseCategories, ticketCauseLabels, ticketTypeLabel, ticketTypeLabels, ticketTypes, type TicketCauseCategory, type TicketPartInput, type TicketStatus, type TicketType } from '../types'
import { Select } from '@/components/ui/Select'
import { ticketCode } from '../utils/ticket-code'
import { finalidadeOptions, type Finalidade } from '../utils/finalidade'
import { severityTone, ticketStatusTone } from '@/lib/status-tones'
import { Badge } from '@/components/ui/Badge'
import { comprovanteChamadoBody } from '@/features/dashboard/api/documents'
import { EXPORT_BACKEND_SUPPORT } from '@/features/dashboard/components/export-builder-model'
import { GenerateDocumentButton } from '@/features/dashboard/components/GenerateDocumentButton'
import { FinalizeSignatureModal } from '../components/FinalizeSignatureModal'
import { SignaturesSection } from '../components/SignaturesSection'
import { ContratoNoAtendimento } from '@/features/contratos/components/ContratoNoAtendimento'
import { OrcamentosSection } from '../components/OrcamentosSection'
import { UserAvatar } from '@/features/auth/components/ProfilePhotoModal'
import { hasSignature } from '../types/signatures'

const fieldClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const severityLabel: Record<string, string> = { CRITICA: 'Crítica', ALTA: 'Alta', MEDIA: 'Média', BAIXA: 'Baixa' }
const statusLabel: Record<string, string> = { ABERTO: 'Aberto', EM_ANDAMENTO: 'Em andamento', AGUARDANDO_PECA: 'Aguardando peça', PAUSADO: 'Pausado', RESOLVIDO: 'Resolvido', CANCELADO: 'Cancelado' }
const textareaClass = 'min-h-24 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const dangerButton = 'h-9 rounded-md border border-danger/40 px-3 text-xs font-semibold text-danger hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:cursor-not-allowed disabled:opacity-50'
const actionLabel: Record<string, string> = { ABRIR_CHAMADO: 'Chamado aberto', TRANSICIONAR_CHAMADO: 'Status atualizado', GERAR_OT_CORRETIVA: 'OT corretiva gerada', DEFINIR_TIPO_CHAMADO: 'Tipo do chamado alterado', REGISTRAR_PECA: 'Peça trocada registrada' }
const PART_DESCRIPTION_MAX = 200
const PART_CODE_MAX = 60

function normalizeStatus(status: TicketStatus) {
  return status.toLocaleUpperCase('pt-BR').replace('Ç', 'C')
}

const statusTone = ticketStatusTone

export function TicketDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const isAdmin = auth.user?.roles.includes('admin_cliente') ?? false
  const isTechnician = auth.user?.roles.includes('tecnico') ?? false
  const isInternal = auth.user?.roles.includes('interno_hospital') ?? false
  const ticket = useTicket(id)
  const parts = useTicketParts(id, !ticket.isLoading && !ticket.isError)
  const history = useTicketHistory(id, !ticket.isLoading && !ticket.isError)
  const hospitals = useHospitals()
  const hospitalIds = useMemo(() => hospitals.data?.map(({ id: hospitalId }) => hospitalId) ?? [], [hospitals.data])
  const sectors = useSectorsForHospitals(hospitalIds)
  const equipment = useEquipment(ticket.data?.equipamentoId ?? '')
  const actor = useQuery({
    queryKey: ['tenant-users', ticket.data?.abertoPor],
    queryFn: async () => (await apiClient.get<{ id: string; nome: string; email: string }>(`/users/${ticket.data?.abertoPor}`)).data,
    enabled: Boolean(ticket.data?.abertoPor && isAdmin),
  })
  const users = useQuery({
    queryKey: ['tenant-users'],
    queryFn: async () => (await apiClient.get<TenantUser[]>('/users')).data,
    enabled: isAdmin,
  })
  const hospitalLinks = useUserHospitalLinks(isAdmin ? users.data ?? [] : [])
  const createWorkOrder = useCreateCorrectiveWorkOrder()
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [tecnicoId, setTecnicoId] = useState('')
  const [finalidade, setFinalidade] = useState('')
  const assumeTicket = useAssumeTicket()
  const assignResponsible = useAssignTicketResponsible()
  const changeStatus = useChangeTicketStatus()
  const reopenTicket = useReopenTicket()
  const setTicketType = useSetTicketType()
  const addParts = useAddTicketParts()
  const [dialog, setDialog] = useState<TicketDialog>(null)
  const [typeValue, setTypeValue] = useState('')
  const [part, setPart] = useState<PartForm>(emptyPart)
  const [partMissing, setPartMissing] = useState(false)
  const partDescriptionRef = useRef<HTMLInputElement>(null)
  const [responsibleId, setResponsibleId] = useState('')
  const [motivo, setMotivo] = useState('')
  const [solucao, setSolucao] = useState('')
  const [causa, setCausa] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const actionPending = assumeTicket.isPending || assignResponsible.isPending || changeStatus.isPending || reopenTicket.isPending || setTicketType.isPending || addParts.isPending

  const hospital = hospitals.data?.find((item) => item.id === ticket.data?.hospitalId)
  const sector = sectors.data?.find((item) => item.id === ticket.data?.setorId)
  const activeTechnicians = useMemo(() => {
    const linked = (users.data ?? []).flatMap((user, index) =>
      user.role === 'tecnico' && user.ativo
        ? (hospitalLinks[index]?.data ?? []).filter((hospitalId) => hospitalId === ticket.data?.hospitalId).map(() => user)
        : [],
    )
    if (isAdmin) return linked
    if (isTechnician && auth.user) return [{ id: auth.user.id, nome: auth.user.name, role: 'tecnico', ativo: true }]
    return []
  }, [auth.user, hospitalLinks, isAdmin, isTechnician, ticket.data?.hospitalId, users.data])
  const normalizedStatus = ticket.data ? normalizeStatus(ticket.data.status) : ''
  const isStaff = isAdmin || isTechnician
  const hasResponsible = Boolean(ticket.data?.tecnicoResponsavelId)
  const canAssume = isTechnician && normalizedStatus === 'ABERTO' && !hasResponsible
  const canHold = isStaff && normalizedStatus === 'EM_ANDAMENTO'
  // Story 29.3: de PAUSADO o PUT /status só retoma (em_andamento) ou cancela; pausar é só pelo app.
  const canResume = isStaff && (normalizedStatus === 'AGUARDANDO_PECA' || normalizedStatus === 'PAUSADO')
  const canResolve = isStaff && normalizedStatus === 'EM_ANDAMENTO'
  const canCancel = isStaff && (normalizedStatus === 'ABERTO' || normalizedStatus === 'EM_ANDAMENTO' || normalizedStatus === 'PAUSADO')
  const canAssign = isAdmin && ['ABERTO', 'EM_ANDAMENTO', 'AGUARDANDO_PECA'].includes(normalizedStatus)
  const canReopen = isAdmin && normalizedStatus === 'RESOLVIDO'
  const isClosed = normalizedStatus === 'RESOLVIDO' || normalizedStatus === 'CANCELADO'
  // Story 25.1: os três papéis definem o tipo enquanto o chamado não estiver encerrado; 25.2: peça só Admin e Técnico.
  const canEditType = Boolean(ticket.data) && !isClosed && (isStaff || isInternal)
  const canAddParts = Boolean(ticket.data) && !isClosed && isStaff
  const isPartReplacement = ticket.data?.tipo === 'peca_reposicao'
  const isResolved = normalizedStatus === 'RESOLVIDO'
  // Epic 22: só o técnico assina pelo painel (o nome e o CREA vêm do cadastro de quem está logado).
  const canSign = isTechnician && isResolved
  const technicianSigned = hasSignature(ticket.data?.assinaturas, 'tecnico')
  const managerSigned = hasSignature(ticket.data?.assinaturas, 'responsavel_hospital')
  const canGenerateReceipt = EXPORT_BACKEND_SUPPORT.comprovanteChamado && isResolved && (isAdmin || isTechnician)
  const [isSignOpen, setIsSignOpen] = useState(false)
  const partList = parts.data ?? []
  const resolveNeedsPart = isPartReplacement && !parts.isLoading && partList.length === 0
  // Depois do PECA_OBRIGATORIA o campo da peça aparece (chamado recarregado): o foco vai para ele.
  useEffect(() => {
    if (partMissing && resolveNeedsPart) partDescriptionRef.current?.focus()
  }, [partMissing, resolveNeedsPart])
  const hasActions = canAssume || canHold || canResume || canResolve || canCancel || canAssign || canReopen || canEditType
  const notReadyToResolve = ticket.data?.prontoParaResolver === false
  const responsibleId0 = ticket.data?.tecnicoResponsavelId
  const responsibleName = responsibleId0
    ? (users.data?.find((user) => user.id === responsibleId0)?.nome
      ?? (auth.user && auth.user.id === responsibleId0 ? auth.user.name : responsibleId0.slice(0, 8)))
    : null
  const causeText = ticket.data?.causaCategoria ? (ticketCauseLabels[ticket.data.causaCategoria as TicketCauseCategory] ?? ticket.data.causaCategoria) : null
  const reopenings = ticket.data?.reaberturas ?? 0
  const canGenerateCorrective = normalizedStatus === 'ABERTO' || normalizedStatus === 'AGUARDANDO_PECA'

  function openDialog(next: Exclude<TicketDialog, null>) {
    setActionError(null)
    setMotivo('')
    setSolucao('')
    setCausa('')
    setPart(emptyPart)
    setPartMissing(false)
    setTypeValue(ticket.data?.tipo ?? '')
    setResponsibleId(ticket.data?.tecnicoResponsavelId ?? '')
    setDialog(next)
  }

  async function submitType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticket.data) return
    const tipo = typeValue ? typeValue as TicketType : null
    await runAction(() => setTicketType.mutateAsync({ id: ticket.data.id, tipo }), 'Tipo do chamado atualizado.')
  }

  async function submitPart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = partInput(part)
    if (!ticket.data || !input) return
    await runAction(() => addParts.mutateAsync({ id: ticket.data.id, pecas: [input] }), 'Peça registrada.')
  }

  function closeDialog() {
    if (actionPending) return
    setDialog(null)
    setActionError(null)
  }

  async function runAction(action: () => Promise<unknown>, successMessage: string, closeOnSuccess = true) {
    setActionError(null)
    try {
      await action()
      toast.success(successMessage)
      if (closeOnSuccess) setDialog(null)
    } catch (error) {
      setActionError(ticketActionErrorMessage(error))
    }
  }

  async function submitAssign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticket.data || !responsibleId) return
    await runAction(() => assignResponsible.mutateAsync({ id: ticket.data.id, tecnicoId: responsibleId }), 'Responsável atribuído.')
  }

  async function submitResolve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticket.data || !solucao.trim()) return
    // Story 25.2: chamado de reposição sem peça registrada leva a peça na própria resolução.
    const input = resolveNeedsPart ? partInput(part) : null
    if (resolveNeedsPart && !input) return
    setActionError(null)
    try {
      await changeStatus.mutateAsync({
        id: ticket.data.id, novoStatus: 'RESOLVIDO', solucao: solucao.trim(), ...(causa ? { causaCategoria: causa as TicketCauseCategory } : {}),
        ...(input ? { pecas: [input] } : {}),
      })
      toast.success('Chamado resolvido.')
      setDialog(null)
      // Tela Finalizar: a assinatura do técnico vem logo depois da resolução.
      if (isTechnician) setIsSignOpen(true)
    } catch (error) {
      setActionError(ticketActionErrorMessage(error))
      // O tipo pode ter virado peça de reposição depois que a tela carregou: atualiza o chamado para mostrar o campo
      // da peça, marca-o como inválido e leva o foco até ele.
      if (problemCode(error) === 'PECA_OBRIGATORIA') {
        await ticket.refetch()
        setPartMissing(true)
      }
    }
  }

  async function submitCancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticket.data || !motivo.trim()) return
    await runAction(() => changeStatus.mutateAsync({ id: ticket.data.id, novoStatus: 'CANCELADO', motivo: motivo.trim() }), 'Chamado cancelado.')
  }

  async function submitReopen(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticket.data || !motivo.trim()) return
    await runAction(() => reopenTicket.mutateAsync({ id: ticket.data.id, motivo: motivo.trim() }), 'Chamado reaberto.')
  }

  async function submitAssume() {
    if (!ticket.data) return
    await runAction(() => assumeTicket.mutateAsync(ticket.data.id), 'Chamado assumido.', false)
  }

  async function submitHold(novoStatus: 'AGUARDANDO_PECA' | 'EM_ANDAMENTO') {
    if (!ticket.data) return
    await runAction(() => changeStatus.mutateAsync({ id: ticket.data.id, novoStatus }), novoStatus === 'EM_ANDAMENTO' ? 'Atendimento retomado.' : 'Chamado aguardando peça.', false)
  }

  async function submitCorrectiveWorkOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ticket.data || !codigo.trim() || !tecnicoId) return
    try {
      const created = await createWorkOrder.mutateAsync({ codigo: codigo.trim(), chamadoId: ticket.data.id, tecnicoId, ...(finalidade ? { finalidade: finalidade as Finalidade } : {}) })
      toast.success(`OT corretiva ${created.codigo} criada.`, created.id ? {
        action: { label: 'Abrir OT', onClick: () => navigate(`/work-orders/${created.id}`) },
      } : undefined)
      setIsCreateOpen(false)
      setCodigo('')
      setTecnicoId('')
      setFinalidade('')
    } catch {
      // Keep the form open to allow correction or retry.
    }
  }

  if (ticket.isLoading) return <AdminPageShell help="chamados" title="Chamados de Emergência" subtitle="Detalhe do chamado"><DetailSkeleton /></AdminPageShell>
  if (ticket.isError || !ticket.data) return <AdminPageShell help="chamados" title="Chamados de Emergência" subtitle="Detalhe do chamado"><section role="alert" className="grid min-h-64 place-items-center rounded-lg border border-border bg-surface p-8 text-center"><div><h2 className="text-base font-semibold text-text-primary">Não foi possível carregar este chamado</h2><p className="mt-2 max-w-md text-sm text-text-secondary">{getErrorMessage(ticket.error)}</p><div className="mt-4 flex justify-center gap-2"><button type="button" onClick={() => void ticket.refetch()} className="h-9 rounded-md border border-border px-3 text-xs font-medium hover:bg-bg">Tentar novamente</button><button type="button" onClick={() => navigate('/tickets')} className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand">Voltar à lista</button></div></div></section></AdminPageShell>

  return <AdminPageShell help="chamados" title="Chamados de Emergência" subtitle="Detalhe e histórico do chamado">
    <div className="space-y-4">
      <Link to={enderecoDaLista('chamados')} className="inline-flex items-center gap-2 rounded text-xs font-medium text-text-secondary outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft aria-hidden="true" size={15} />Voltar aos chamados</Link>

      <section className="rounded-lg border border-border bg-surface p-5 xl:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><p className="text-xs font-medium text-text-muted">Chamado {ticketCode(ticket.data)}</p><Badge variant={severityTone(ticket.data.severidade)}>{severityLabel[ticket.data.severidade] ?? 'Severidade não informada'}</Badge><Badge variant={statusTone(normalizedStatus)}>{statusLabel[normalizedStatus] ?? ticket.data.status}</Badge></div>
            <h2 className="mt-3 text-xl font-semibold text-text-primary">{equipment.data?.nome ?? 'Chamado de emergência'}</h2>
            <p className="mt-1 text-sm text-text-secondary">{equipment.data?.codigo ?? ticket.data.equipamentoId}</p>
          </div>
          <div className="flex flex-wrap items-start justify-end gap-3 max-sm:w-full max-sm:justify-start">{canGenerateReceipt ? <GenerateDocumentButton label="Gerar comprovante" body={comprovanteChamadoBody(ticket.data.id)} filename={`comprovante-${ticketCode(ticket.data)}.pdf`} align="start" fullWidthMobile className="max-sm:w-full" /> : null}
          {canGenerateCorrective && (isAdmin || isTechnician) && <button type="button" onClick={() => setIsCreateOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ClipboardPlus aria-hidden="true" size={15} />Gerar OT corretiva</button>}</div>
        </div>
        <div className="mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metadata icon={<MapPin size={15} />} label="Hospital / setor" value={`${hospital?.nome ?? '—'}${sector?.nome ? ` · ${sector.nome}` : ''}`} />
          <Metadata icon={<CalendarClock size={15} />} label="Aberto em" value={formatDate(ticket.data.abertoEm)} />
          <Metadata icon={<UserRound size={15} />} label="Aberto por" value={actor.data?.nome ?? (isAdmin && actor.isLoading ? 'Carregando…' : ticket.data.abertoPor)} />
          <Metadata icon={<AlertTriangle size={15} />} label="Equipamento" value={equipment.data ? `${equipment.data.codigo} · ${equipment.data.nome}` : ticket.data.equipamentoId} />
        </div>
        {ticket.data.otOrigemId ? <p className="mt-4 text-xs text-text-secondary">Aberto a partir da preventiva que saiu Não apto: <Link to={`/work-orders/${ticket.data.otOrigemId}`} className="font-medium text-primary underline">abrir OT de origem</Link>{ticket.data.abertoAutomaticamente ? <span className="ml-2"><Badge variant="info" outline>Aberto automaticamente</Badge></span> : null}</p> : null}
      </section>

      <ContratoNoAtendimento equipamentoId={ticket.data.equipamentoId} alvo={{ chamadoId: ticket.data.id }} />

      {normalizedStatus === 'PAUSADO' ? <section aria-label="Atendimento pausado" className="rounded-lg border border-border bg-surface px-5 py-4 text-xs text-text-secondary">
        <h3 className="text-sm font-semibold text-text-primary">Atendimento pausado: {pauseReasonLabel(ticket.data.pausaMotivo)}</h3>
        <p className="mt-1">{ticket.data.pausadoEm ? `Desde ${formatDate(ticket.data.pausadoEm)} (${pausedFor(ticket.data.pausadoEm) ?? ''})${ticket.data.pausadoPorNome ? `, por ${ticket.data.pausadoPorNome}` : ''}.` : 'Sem a data da pausa.'} {ticket.data.pausaMotivo && PAUSE_REASONS_STOP_SLA.includes(ticket.data.pausaMotivo) ? 'Esta pausa não conta no prazo de resolução.' : 'Esta pausa conta no prazo de resolução.'}</p>
        {ticket.data.pausaDescricao ? <p className="mt-1 break-words">Descrição: {ticket.data.pausaDescricao}</p> : null}
        <p className="mt-1 text-[11px] text-text-muted">O técnico retoma o atendimento pelo app.</p>
      </section> : null}

      {ticket.data.slaStatus && <section aria-label="Prazos de SLA" className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-surface px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-text-primary">Acordo de nível de serviço</h3><TicketSlaBadge status={ticket.data.slaStatus} /></div>
          <p className="mt-1 text-[11px] text-text-muted">Situação calculada pelo backend; os prazos são congelados na abertura do chamado.</p>
          {/* Story 35.1: a política gravada na abertura (contrato do hospital ou a do cliente). */}
          {ticket.data.slaContratoId !== undefined ? <p className="mt-1 text-xs text-text-secondary">Política aplicada: <span className="font-medium text-text-primary">{ticket.data.slaContratoId ? (ticket.data.slaContratoIdentificacao ?? 'Contrato do hospital') : 'Política do cliente'}</span></p> : null}
        </div>
        <dl className="grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
          <div><dt className="text-text-muted">Atendimento até</dt><dd className="mt-0.5 font-medium text-text-primary">{formatSlaDeadline(ticket.data.slaAtendimentoAte) ?? '—'}</dd></div>
          <div><dt className="text-text-muted">Resolução até</dt><dd className="mt-0.5 font-medium text-text-primary">{formatSlaDeadline(ticket.data.slaResolucaoAte) ?? '—'}</dd></div>
        </dl>
      </section>}

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
        <div className="space-y-4">
          <section aria-labelledby="description-title" className="rounded-lg border border-border bg-surface p-5">
            <h3 id="description-title" className="text-sm font-semibold text-text-primary">Descrição do problema</h3>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{ticket.data.descricao || 'Nenhuma descrição foi informada.'}</p>
          </section>
          <section aria-labelledby="attachments-title" className="rounded-lg border border-border bg-surface p-5">
            <h3 id="attachments-title" className="text-sm font-semibold text-text-primary">Anexos</h3>
            <p className="mt-3 text-xs text-text-muted">O contrato atual do chamado não retorna anexos.</p>
          </section>
        </div>

        <section aria-labelledby="history-title" className="rounded-lg border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3"><div><h3 id="history-title" className="text-sm font-semibold text-text-primary">Linha do tempo</h3><p className="mt-1 text-xs text-text-muted">Abertura, início, pausas, retomadas e resolução</p></div>{history.isError && <button type="button" onClick={() => void history.refetch()} className="text-xs font-medium text-primary hover:underline">Tentar novamente</button>}</div>
          {history.isLoading ? <div aria-label="Carregando histórico" aria-busy="true" className="mt-5 space-y-4"><span className="sr-only">Carregando histórico.</span>{[0, 1, 2].map((item) => <div key={item} className="h-12 animate-pulse rounded bg-bg" />)}</div> : history.isError ? <p role="alert" className="mt-5 text-xs text-danger">Não foi possível carregar o histórico.</p> : history.data?.length ? <ol className="mt-5 space-y-0">{[...history.data].sort((a, b) => Date.parse(a.ocorridoEm) - Date.parse(b.ocorridoEm)).map((item, index) => <li key={`${item.ocorridoEm}-${item.acao}-${index}`} className="relative flex gap-3 pb-5 last:pb-0"><span aria-hidden="true" className={`relative mt-1 flex size-3 shrink-0 items-center justify-center rounded-full border-2 ${item.statusNovo === 'PAUSADO' ? 'border-warning' : 'border-primary'} bg-surface after:absolute after:top-[10px] after:h-[calc(100%+12px)] after:w-px after:bg-border last:after:hidden`} /><div className="min-w-0"><p className="text-xs font-medium text-text-primary">{timelineLabel(item, actionLabel)}</p>{item.statusNovo === 'PAUSADO' && item.pausaDescricao ? <p className="mt-0.5 break-words text-[11px] text-text-secondary">{item.pausaDescricao}</p> : null}<p className="mt-1 flex items-center gap-1.5 text-[11px] text-text-muted">{item.atorFotoUrl ? <UserAvatar name={item.atorNome ?? ''} fotoUrl={item.atorFotoUrl} size={16} /> : null}{item.atorNome ?? (item.atorId ? `Usuário ${item.atorId}` : 'Sistema')} · {formatDate(item.ocorridoEm)}</p></div></li>)}</ol> : <p className="mt-5 rounded-md border border-dashed border-border px-4 py-6 text-center text-xs text-text-muted">Nenhum evento de histórico foi retornado.</p>}
        </section>
      </section>

      <section aria-labelledby="care-title" className="rounded-lg border border-border bg-surface p-5">
        <h3 id="care-title" className="text-sm font-semibold text-text-primary">Atendimento</h3>
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
          <div><dt className="text-text-muted">Tipo</dt><dd className={`mt-0.5 font-medium ${ticket.data.tipo ? 'text-text-primary' : 'text-text-muted'}`}>{ticketTypeLabel(ticket.data.tipo)}</dd></div>
          <div><dt className="text-text-muted">Responsável</dt><dd className="mt-0.5 font-medium text-text-primary">{responsibleName ?? 'Sem responsável'}</dd></div>
          <div><dt className="text-text-muted">Primeira resposta</dt><dd className="mt-0.5 font-medium text-text-primary">{ticket.data.primeiraRespostaEm ? formatDate(ticket.data.primeiraRespostaEm) : 'Ainda sem resposta'}</dd></div>
          {ticket.data.canceladoEm && <div><dt className="text-text-muted">Cancelado em</dt><dd className="mt-0.5 font-medium text-text-primary">{formatDate(ticket.data.canceladoEm)}</dd></div>}
          {reopenings > 0 && <div><dt className="text-text-muted">Reaberturas</dt><dd className="mt-0.5 font-medium text-text-primary">{reopenings}</dd></div>}
        </dl>
        {normalizedStatus === 'RESOLVIDO' && (ticket.data.solucao || causeText) && <dl className="mt-4 grid gap-3 border-t border-border pt-4 text-xs">
          {ticket.data.solucao && <div><dt className="text-text-muted">Solução aplicada</dt><dd className="mt-0.5 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{ticket.data.solucao}</dd></div>}
          {causeText && <div><dt className="text-text-muted">Causa</dt><dd className="mt-0.5 font-medium text-text-primary">{causeText}</dd></div>}
        </dl>}
        {hasActions && <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {canAssume && <button type="button" disabled={actionPending} onClick={() => void submitAssume()} className={primaryButton}>{assumeTicket.isPending ? 'Assumindo…' : 'Assumir chamado'}</button>}
          {canAssign && <button type="button" disabled={actionPending} onClick={() => openDialog('assign')} className={secondaryButton}>Atribuir responsável</button>}
          {canHold && <button type="button" disabled={actionPending} onClick={() => void submitHold('AGUARDANDO_PECA')} className={secondaryButton}>Aguardando peça</button>}
          {canResume && <button type="button" disabled={actionPending} onClick={() => void submitHold('EM_ANDAMENTO')} className={secondaryButton}>Retomar atendimento</button>}
          {canEditType && <button type="button" disabled={actionPending} onClick={() => openDialog('type')} className={secondaryButton}>{ticket.data.tipo ? 'Alterar tipo' : 'Informar tipo'}</button>}
          {canResolve && <button type="button" disabled={actionPending || notReadyToResolve} aria-describedby={notReadyToResolve ? 'resolve-hint' : undefined} onClick={() => openDialog('resolve')} className={primaryButton}>Resolver</button>}
          {canReopen && <button type="button" disabled={actionPending} onClick={() => openDialog('reopen')} className={secondaryButton}>Reabrir</button>}
          {canCancel && <button type="button" disabled={actionPending} onClick={() => openDialog('cancel')} className={dangerButton}>Cancelar chamado</button>}
        </div>}
        {canResolve && notReadyToResolve && <p id="resolve-hint" className="mt-2 text-xs text-text-muted">Ainda não é possível resolver: conclua ou cancele a OT corretiva em aberto deste chamado.</p>}
        {!dialog && actionError && <p role="alert" className="mt-3 text-xs text-danger">{actionError}</p>}
      </section>

      <section aria-labelledby="parts-title" className="rounded-lg border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 id="parts-title" className="text-sm font-semibold text-text-primary">Peças trocadas</h3><p className="mt-1 text-xs text-text-muted">Registro permanente: para corrigir, registre de novo.</p></div>
          {canAddParts && <button type="button" disabled={actionPending} onClick={() => openDialog('part')} className={secondaryButton}>Registrar peça</button>}
        </div>
        {parts.isLoading ? <div aria-label="Carregando peças" aria-busy="true" className="mt-4 space-y-2"><span className="sr-only">Carregando peças.</span>{[0, 1].map((item) => <div key={item} className="h-10 animate-pulse rounded bg-bg" />)}</div>
          : parts.isError ? <p role="alert" className="mt-4 text-xs text-danger">Não foi possível carregar as peças. <button type="button" onClick={() => void parts.refetch()} className="font-medium text-primary hover:underline">Tentar novamente</button></p>
            : partList.length ? <ul className="mt-4 divide-y divide-border rounded-md border border-border">{partList.map((item) => <li key={item.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 py-3">
              <div className="min-w-0"><p className="text-sm font-medium text-text-primary">{item.descricao}</p><p className="mt-0.5 text-[11px] text-text-muted">{item.codigo ? `Código ${item.codigo} · ` : ''}{item.registradoPorNome ? `Trocada por ${item.registradoPorNome}` : 'Registrada'} · {formatDate(item.registradoEm)}</p></div>
              <p className="shrink-0 text-xs font-medium text-text-secondary">Qtd. {item.quantidade}</p>
            </li>)}</ul>
              : <p className="mt-4 rounded-md border border-dashed border-border px-4 py-6 text-center text-xs text-text-muted">Nenhuma peça trocada registrada neste chamado.</p>}
        {isPartReplacement && !isClosed && !parts.isLoading && partList.length === 0 && <p role="status" className="mt-3 text-xs text-warning">Chamado de peça de reposição: registre a peça trocada antes de resolver.</p>}
      </section>

      <OrcamentosSection alvo={{ chamadoId: ticket.data.id }} aberto={!isClosed} />

      {isResolved ? <SignaturesSection signatures={ticket.data.assinaturas} emptyText="Chamado resolvido sem assinatura." actions={canSign && !managerSigned ? <button type="button" onClick={() => setIsSignOpen(true)} className={primaryButton}>{technicianSigned ? 'Assinatura do responsável' : 'Finalizar e assinar'}</button> : null} /> : null}
    </div>

    {isSignOpen && <FinalizeSignatureModal target={{ tipo: 'chamado', id: ticket.data.id }} title="Finalizar chamado" description={`Chamado ${ticketCode(ticket.data)} resolvido`} technicianSigned={technicianSigned} onClose={() => setIsSignOpen(false)} />}
    {isCreateOpen && <Modal title="Gerar OT corretiva" description={`Chamado ${ticketCode(ticket.data)}`} busy={createWorkOrder.isPending} onClose={() => setIsCreateOpen(false)}>
      <form className="space-y-4" onSubmit={(event) => void submitCorrectiveWorkOrder(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Código da OT<input autoFocus required maxLength={40} value={codigo} onChange={(event) => setCodigo(event.target.value)} placeholder="Ex.: OT-2042" className={fieldClass} /></label>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Técnico responsável<Select required value={tecnicoId} onChange={setTecnicoId} placeholder="Selecione um técnico" options={activeTechnicians.map((user) => ({ value: user.id, label: user.nome }))} /></label>
        {isAdmin && !users.isLoading && !hospitalLinks.some((query) => query.isLoading) && activeTechnicians.length === 0 && <p role="status" className="text-xs text-warning">Não há técnicos ativos vinculados ao hospital deste chamado.</p>}
        {isTechnician && <p className="text-xs text-text-muted">A OT será atribuída a você; o backend validará seu vínculo com o hospital.</p>}
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Finalidade (opcional)<Select aria-label="Finalidade" value={finalidade} onChange={setFinalidade} options={finalidadeOptions} /></label>
        {createWorkOrder.isError && <p role="alert" className="text-xs text-danger">{getErrorMessage(createWorkOrder.error)}</p>}
        <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={createWorkOrder.isPending} onClick={() => setIsCreateOpen(false)} className="h-9 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg">Cancelar</button><button type="submit" disabled={!codigo.trim() || !tecnicoId || createWorkOrder.isPending} className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">{createWorkOrder.isPending ? 'Criando…' : 'Criar OT'}</button></div>
      </form>
    </Modal>}
    {dialog === 'assign' && <Modal title="Atribuir responsável" description={`Chamado ${ticketCode(ticket.data)}`} busy={assignResponsible.isPending} onClose={closeDialog}>
      <form className="space-y-4" onSubmit={(event) => void submitAssign(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Técnico responsável<Select required value={responsibleId} onChange={setResponsibleId} placeholder="Selecione um técnico" options={activeTechnicians.map((user) => ({ value: user.id, label: user.nome }))} /></label>
        {!users.isLoading && !hospitalLinks.some((query) => query.isLoading) && activeTechnicians.length === 0 && <p role="status" className="text-xs text-warning">Não há técnicos ativos vinculados ao hospital deste chamado.</p>}
        <DialogFooter error={actionError} pending={actionPending} onCancel={closeDialog} cancelLabel="Voltar" submitLabel="Atribuir" pendingLabel="Atribuindo…" disabled={!responsibleId} />
      </form>
    </Modal>}
    {dialog === 'resolve' && <Modal title="Resolver chamado" description={`Chamado ${ticketCode(ticket.data)}`} busy={changeStatus.isPending} onClose={closeDialog}>
      <form className="space-y-4" onSubmit={(event) => void submitResolve(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Solução aplicada<textarea autoFocus required maxLength={4000} value={solucao} onChange={(event) => setSolucao(event.target.value)} placeholder="Descreva o que foi feito para resolver" className={textareaClass} /></label>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Causa (opcional)<Select value={causa} onChange={setCausa} placeholder="Não informada" options={[{ value: '', label: 'Não informada' }, ...ticketCauseCategories.map((value) => ({ value, label: ticketCauseLabels[value] }))]} /></label>
        {resolveNeedsPart && <fieldset className="grid gap-3 border-t border-border pt-4">
          <legend className="text-xs font-medium text-text-secondary">Peça trocada (obrigatória em chamado de peça de reposição)</legend>
          <PartFields value={part} onChange={(next) => { setPart(next); if (next.descricao.trim()) setPartMissing(false) }} invalid={partMissing} descriptionRef={partDescriptionRef} />
        </fieldset>}
        <DialogFooter error={actionError} pending={actionPending} onCancel={closeDialog} cancelLabel="Voltar" submitLabel="Resolver chamado" pendingLabel="Resolvendo…" disabled={!solucao.trim() || (resolveNeedsPart && !partInput(part))} />
      </form>
    </Modal>}
    {dialog === 'type' && <Modal title={ticket.data.tipo ? 'Alterar tipo do chamado' : 'Informar tipo do chamado'} description={`Chamado ${ticketCode(ticket.data)}`} busy={setTicketType.isPending} onClose={closeDialog}>
      <form className="space-y-4" onSubmit={(event) => void submitType(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Tipo<Select value={typeValue} onChange={setTypeValue} placeholder="Não informado" options={[{ value: '', label: 'Não informado' }, ...ticketTypes.map((value) => ({ value, label: ticketTypeLabels[value] }))]} /></label>
        <p className="text-[11px] text-text-muted">O tipo separa falha, peça de reposição e instalação nos indicadores. O status do chamado não muda.</p>
        <DialogFooter error={actionError} pending={actionPending} onCancel={closeDialog} cancelLabel="Voltar" submitLabel="Salvar tipo" pendingLabel="Salvando…" disabled={typeValue === (ticket.data.tipo ?? '')} />
      </form>
    </Modal>}
    {dialog === 'part' && <Modal title="Registrar peça trocada" description={`Chamado ${ticketCode(ticket.data)}`} busy={addParts.isPending} onClose={closeDialog}>
      <form className="space-y-4" onSubmit={(event) => void submitPart(event)}>
        <PartFields value={part} onChange={setPart} autoFocus />
        <p className="text-[11px] text-text-muted">O registro não pode ser editado depois; para corrigir, registre a peça de novo.</p>
        <DialogFooter error={actionError} pending={actionPending} onCancel={closeDialog} cancelLabel="Voltar" submitLabel="Registrar peça" pendingLabel="Registrando…" disabled={!partInput(part)} />
      </form>
    </Modal>}
    {dialog === 'cancel' && <Modal title="Cancelar chamado" description="O cancelamento é definitivo e não pode ser desfeito." busy={changeStatus.isPending} onClose={closeDialog}>
      <form className="space-y-4" onSubmit={(event) => void submitCancel(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Motivo do cancelamento<textarea autoFocus required maxLength={1000} value={motivo} onChange={(event) => setMotivo(event.target.value)} className={textareaClass} /></label>
        <DialogFooter error={actionError} pending={actionPending} onCancel={closeDialog} cancelLabel="Voltar" submitLabel="Confirmar cancelamento" pendingLabel="Cancelando…" disabled={!motivo.trim()} danger />
      </form>
    </Modal>}
    {dialog === 'reopen' && <Modal title="Reabrir chamado" description={`Chamado ${ticketCode(ticket.data)}`} busy={reopenTicket.isPending} onClose={closeDialog}>
      <form className="space-y-4" onSubmit={(event) => void submitReopen(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Motivo da reabertura<textarea autoFocus required maxLength={1000} value={motivo} onChange={(event) => setMotivo(event.target.value)} className={textareaClass} /></label>
        <DialogFooter error={actionError} pending={actionPending} onCancel={closeDialog} cancelLabel="Voltar" submitLabel="Reabrir chamado" pendingLabel="Reabrindo…" disabled={!motivo.trim()} />
      </form>
    </Modal>}
  </AdminPageShell>
}

type TicketDialog = 'assign' | 'resolve' | 'cancel' | 'reopen' | 'type' | 'part' | null

interface PartForm { descricao: string; quantidade: string; codigo: string }
const emptyPart: PartForm = { descricao: '', quantidade: '1', codigo: '' }

/** Peça válida para a API (descrição até 200, quantidade inteira > 0, código até 60) ou null. */
function partInput(form: PartForm): TicketPartInput | null {
  const descricao = form.descricao.trim()
  const quantidade = Number(form.quantidade)
  const codigo = form.codigo.trim()
  if (!descricao || descricao.length > PART_DESCRIPTION_MAX) return null
  if (!Number.isInteger(quantidade) || quantidade < 1) return null
  if (codigo.length > PART_CODE_MAX) return null
  return { descricao, quantidade, ...(codigo ? { codigo } : {}) }
}

function PartFields({ value, onChange, autoFocus = false, invalid = false, descriptionRef }: { value: PartForm; onChange: (next: PartForm) => void; autoFocus?: boolean; /** Servidor recusou por falta de peça: campo marcado como inválido. */ invalid?: boolean; descriptionRef?: RefObject<HTMLInputElement | null> }) {
  return <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_96px]">
    <label className="grid gap-1.5 text-xs font-medium text-text-secondary sm:col-span-2">Peça<input ref={descriptionRef} autoFocus={autoFocus} required maxLength={PART_DESCRIPTION_MAX} value={value.descricao} onChange={(event) => onChange({ ...value, descricao: event.target.value })} placeholder="Ex.: Bateria 12V 7Ah" aria-invalid={invalid || undefined} className={`${fieldClass} aria-[invalid=true]:border-danger`} /></label>
    <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Código (opcional)<input maxLength={PART_CODE_MAX} value={value.codigo} onChange={(event) => onChange({ ...value, codigo: event.target.value })} className={fieldClass} /></label>
    <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Quantidade<input required type="number" inputMode="numeric" min={1} step={1} value={value.quantidade} onChange={(event) => onChange({ ...value, quantidade: event.target.value })} className={fieldClass} /></label>
  </div>
}

function DialogFooter({ error, pending, onCancel, cancelLabel, submitLabel, pendingLabel, disabled, danger = false }: { error: string | null; pending: boolean; onCancel: () => void; cancelLabel: string; submitLabel: string; pendingLabel: string; disabled: boolean; danger?: boolean }) {
  return <>
    {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={pending} onClick={onCancel} className={secondaryButton}>{cancelLabel}</button><button type="submit" disabled={disabled || pending} className={danger ? dangerButton : primaryButton}>{pending ? pendingLabel : submitLabel}</button></div>
  </>
}

function Metadata({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="min-w-0"><p className="flex items-center gap-1.5 text-[11px] text-text-muted">{icon}{label}</p><p className="mt-1 truncate text-xs font-medium text-text-primary" title={value}>{value}</p></div>
}

function DetailSkeleton() {
  return <div aria-label="Carregando chamado" aria-busy="true" className="space-y-4"><div className="h-48 animate-pulse rounded-lg border border-border bg-surface" /><div className="grid gap-4 xl:grid-cols-2"><div className="h-64 animate-pulse rounded-lg border border-border bg-surface" /><div className="h-64 animate-pulse rounded-lg border border-border bg-surface" /></div></div>
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('pt-BR')
}

/** `code` do ProblemDetail da resposta de erro, se houver. */
function problemCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'response' in error
    ? (error as { response?: { data?: { code?: string } } }).response?.data?.code
    : undefined
}

function getErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { detail?: string; code?: string } } }).response
    return response?.data?.detail ?? response?.data?.code ?? 'O chamado não existe ou você não tem acesso a ele.'
  }
  return 'O chamado não existe ou você não tem acesso a ele.'
}
