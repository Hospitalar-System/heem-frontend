import { CalendarCheck } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { WorkOrdersTabs } from '../components/WorkOrdersTabs'
import { Select } from '@/components/ui/Select'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { useHospitals } from '@/features/assets/api/assets'
import { useCampaigns } from '../api/preventive-campaigns'
import { CampaignCompletionBar, CampaignStatusBadge } from '../components/CampaignParts'
import type { Campaign, CampaignStatus } from '../types/campaigns'
import { formatPlanDate } from '../utils/preventive-plans'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { campaignApiError, campaignStatusLabels, plural, nextRunLabel, recurrenceLabel } from '../utils/preventive-campaigns'

const statusOptions = [{ value: '', label: 'Todos os status' }, ...(Object.keys(campaignStatusLabels) as CampaignStatus[]).map((value) => ({ value, label: campaignStatusLabels[value] }))]
const linkClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

export function PreventiveCampaignsPage() {
  const [searchParams] = useSearchParams()
  const pagination = usePaginationParams()
  // Hospital e status filtram no servidor e ficam na URL junto com a página.
  const hospitalId = searchParams.get('hospitalId') ?? ''
  const rawStatus = searchParams.get('status') ?? ''
  const status = rawStatus in campaignStatusLabels ? rawStatus : ''
  const hospitals = useHospitals()
  const campaigns = useCampaigns({ ...pagination.apiParams, hospitalId: hospitalId || undefined, status: (status || undefined) as CampaignStatus | undefined })
  const total = campaigns.data?.total ?? 0
  usePageClamp(pagination, campaigns.data?.total, !campaigns.isPlaceholderData)
  const hospitalById = useMemo(() => new Map((hospitals.data ?? []).map((item) => [item.id, item.nome])), [hospitals.data])
  const filtersActive = Boolean(hospitalId || status)
  const forbidden = campaigns.isError && campaignApiError(campaigns.error, '').status === 403

  const dash = <span className="text-text-muted">—</span>
  const hospitalName = (campaign: Campaign) => hospitalById.get(campaign.hospitalId) ?? '—'
  const subtitle = (campaign: Campaign) => `${hospitalName(campaign)} · Início ${formatPlanDate(campaign.dataInicio)}`
  const completion = (campaign: Campaign) => campaign.status === 'cancelada' ? dash : <CampaignCompletionBar conclusao={campaign.conclusao} compact />
  const campaignColumns: DataColumn<Campaign>[] = [
    { key: 'nome', header: 'Campanha', className: 'min-w-[13rem]', headerClassName: 'whitespace-nowrap', cell: (campaign) => <><Link to={`/work-orders/campanhas/${campaign.id}`} className={`font-medium text-primary hover:underline ${linkClass}`}>{campaign.nome}</Link><span className="block text-[11px] text-text-muted">{subtitle(campaign)}</span></> },
    { key: 'status', header: 'Status', headerClassName: 'whitespace-nowrap', className: 'whitespace-nowrap', cell: (campaign) => <CampaignStatusBadge status={campaign.status} /> },
    { key: 'recorrencia', header: 'Recorrência', headerClassName: 'whitespace-nowrap', className: 'whitespace-nowrap', cell: (campaign) => <span className="text-text-secondary">{recurrenceLabel(campaign.recorrencia, campaign.intervalo)}{nextRunLabel(campaign) ? <span className="block text-[11px] text-text-muted">{nextRunLabel(campaign)}</span> : null}</span> },
    { key: 'conclusao', header: 'Conclusão', width: '13rem', headerClassName: 'whitespace-nowrap', cell: completion },
    { key: 'execucao', header: 'Última execução', headerClassName: 'whitespace-nowrap', className: 'whitespace-nowrap', cell: (campaign) => campaign.status === 'cancelada' ? dash : <span className="text-text-secondary"><span className="block">{plural(campaign.execucao.geradas, 'gerada', 'geradas')}</span><span className="block text-[11px] text-text-muted">{plural(campaign.execucao.puladas, 'pulada', 'puladas')} · {plural(campaign.execucao.pendencias, 'pendência', 'pendências')}</span></span> },
  ]
  const campaignCard = (campaign: Campaign) => <div className="space-y-2">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0"><Link to={`/work-orders/campanhas/${campaign.id}`} className={`font-medium text-primary hover:underline ${linkClass}`}>{campaign.nome}</Link><span className="block text-[11px] text-text-muted">{subtitle(campaign)}</span></div>
      <CampaignStatusBadge status={campaign.status} />
    </div>
    {campaign.status !== 'cancelada' && <CampaignCompletionBar conclusao={campaign.conclusao} compact />}
    <p className="text-[11px] text-text-muted">{[recurrenceLabel(campaign.recorrencia, campaign.intervalo), nextRunLabel(campaign), campaign.status === 'cancelada' ? 'sem conclusão' : null].filter(Boolean).join(' · ')}</p>
  </div>
  return <AdminPageShell tabs={<WorkOrdersTabs />} title="Campanha de preventiva" subtitle="Gere as OTs preventivas do parque de um hospital de uma só vez" action={<PageAction to="/work-orders/campanhas/new" collapseLabelOnMobile>Nova campanha</PageAction>}>
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 md:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><CalendarCheck aria-hidden="true" size={17} /></span>
          <div><h2 className="text-sm font-semibold text-text-primary">Campanhas do parque</h2><p className="mt-1 text-xs text-text-secondary">Escolha hospital, setores e categorias; confira a prévia e gere as OTs com atribuição automática.</p></div>
        </div>
      </section>

      <FilterBar label="Filtros de campanhas">
        <Select size="sm" aria-label="Filtrar por hospital" value={hospitalId} onChange={(next) => pagination.setFilters({ hospitalId: next })} options={[{ value: '', label: 'Todos os hospitais' }, ...(hospitals.data ?? []).map((item) => ({ value: item.id, label: item.nome }))]} />
        <Select size="sm" aria-label="Filtrar por status" value={status} onChange={(next) => pagination.setFilters({ status: next })} options={statusOptions} />
      </FilterBar>

      <DataTable
        label="Lista de campanhas"
        columns={campaignColumns}
        rows={campaigns.data?.items ?? []}
        pagination={{ page: pagination.page, size: pagination.size, total, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
        getRowId={(campaign) => campaign.id}
        minWidth="780px"
        rowHeightClass="h-20"
        mobileCard={campaignCard}
        cardsBelow={900}
        isLoading={campaigns.isLoading}
        loadingLabel="Carregando campanhas"
        error={campaigns.isError ? { message: forbidden ? 'Acesso não permitido. Apenas o administrador do cliente gerencia campanhas de preventiva.' : campaignApiError(campaigns.error, 'Não foi possível carregar as campanhas.').message, onRetry: forbidden ? undefined : () => void campaigns.refetch() } : null}
        empty={campaigns.data ? {
          icon: <CalendarCheck size={22} />,
          title: filtersActive ? 'Nenhuma campanha encontrada' : 'Nenhuma campanha criada',
          description: filtersActive ? 'Ajuste os filtros para consultar outras campanhas.' : 'Crie uma campanha para gerar as OTs preventivas do parque de um hospital.',
          action: filtersActive
            ? <button type="button" onClick={() => pagination.setFilters({ hospitalId: undefined, status: undefined })} className={`rounded-md px-3 py-2 text-xs font-medium text-primary hover:bg-bg ${linkClass}`}>Limpar filtros</button>
            : <PageAction to="/work-orders/campanhas/new" fullWidthMobile>Criar primeira campanha</PageAction>,
        } : undefined}
      />
    </div>
  </AdminPageShell>
}
