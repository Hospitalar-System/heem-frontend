import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { DashboardSummary } from '../types'
import { DashboardAttention } from '../components/DashboardAttention'

const dashboardSummary: DashboardSummary = {
  activeEquipment: 3,
  activeEquipmentChangePercent: null,
  openWorkOrders: 2,
  newWorkOrdersToday: null,
  inExecutionWorkOrders: 1,
  openTickets: 7,
  criticalTicketsOpen: 1,
  availabilityPercent: 98.6,
  availabilityWeeklyChangePp: null,
  overdueSla: 1,
  overduePreventiveWorkOrders: 0,
  expiringDocuments: 2,
  expiringDocumentsWithinDays: 30,
  emergenciesBySeverity: [
    { severity: 'critical', count: 1 },
    { severity: 'high', count: 5 },
    { severity: 'medium', count: 1 },
    { severity: 'low', count: 0 },
  ],
  workOrdersByStatus: [],
  recentTickets: [],
}

function renderDashboardAttention(data = dashboardSummary) {
  return render(<MemoryRouter><DashboardAttention data={data} /></MemoryRouter>)
}

describe('DashboardAttention', () => {
  it('exibe chamados por severidade em linhas com contagem, total e barras proporcionais', () => {
    renderDashboardAttention()

    const card = screen.getByRole('article', { name: 'Chamados por severidade' })
    expect(within(card).getByText('7 em aberto')).toBeInTheDocument()

    const bars = within(card).getAllByRole('progressbar')
    expect(bars).toHaveLength(4)
    expect(bars.map((bar) => bar.getAttribute('aria-valuenow'))).toEqual(['1', '5', '1', '0'])
    expect(bars.map((bar) => bar.getAttribute('aria-valuemax'))).toEqual(['5', '5', '5', '5'])
    expect(within(card).getByText('5')).toHaveAttribute('style', expect.stringContaining('var(--warning)'))
    expect(within(card).getAllByText('1')[1]).toHaveAttribute('style', expect.stringContaining('var(--severity-medium)'))
    expect(within(card).getByTestId('severity-marker-medium')).toHaveAttribute('style', expect.stringContaining('var(--severity-medium)'))
    expect(within(card).getByTestId('severity-bar-medium')).toHaveAttribute('style', expect.stringContaining('var(--severity-medium)'))

    expect(screen.getByRole('region', { name: 'Chamados por severidade e itens que exigem atenção' })).toHaveClass('xl:grid-cols-2')
    const group = screen.getByRole('group', { name: 'Itens que exigem atenção' })
    expect(group).toHaveClass('sm:grid-cols-2', 'xl:grid-rows-2', 'xl:h-full')
    expect(screen.getByRole('link', { name: /Documentos vencendo/ })).toHaveClass('sm:col-span-2', 'xl:h-full')
    const slaCard = screen.getByRole('article', { name: 'SLAs vencidos' })
    expect(within(slaCard).getByRole('heading', { name: 'SLAs vencidos' })).toHaveClass('text-xs')
    expect(within(slaCard).getByText('1')).toHaveClass('text-[26px]', 'text-text-primary')
    expect(within(group).getByRole('note', { name: 'Priorize os chamados fora do prazo' })).toHaveClass('badge-danger')
    expect(within(group).getByRole('note', { name: 'Preventivas em dia' })).toHaveClass('badge-success')
    expect(within(group).getByRole('note', { name: 'Revise a validade antes do vencimento' })).toHaveClass('badge-warning')
  })

  it('exibe uma dica acessível ao focalizar o ícone de informação', () => {
    renderDashboardAttention()

    const infoButton = screen.getByRole('button', { name: 'Sobre chamados por severidade' })
    const tooltip = screen.getByRole('tooltip')

    expect(tooltip).toHaveAttribute('role', 'tooltip')
    expect(infoButton).toHaveAttribute('aria-describedby', tooltip.id)
    expect(tooltip).toHaveTextContent('Distribuição dos chamados abertos por severidade')
    expect(tooltip).toHaveClass('group-focus-within:opacity-100', 'group-hover:opacity-100')
  })

  it('mantém as quatro severidades visíveis quando não há chamados', () => {
    const emptySummary = {
      ...dashboardSummary,
      openTickets: 0,
      criticalTicketsOpen: 0,
      emergenciesBySeverity: dashboardSummary.emergenciesBySeverity.map((item) => ({ ...item, count: 0 })),
    }
    renderDashboardAttention(emptySummary)

    const card = screen.getByRole('article', { name: 'Chamados por severidade' })
    expect(within(card).getByText('0 em aberto')).toBeInTheDocument()
    expect(within(card).getByText('Crítica')).toBeInTheDocument()
    expect(within(card).getByText('Alta')).toBeInTheDocument()
    expect(within(card).getByText('Média')).toBeInTheDocument()
    expect(within(card).getByText('Baixa')).toBeInTheDocument()
    expect(within(card).getAllByRole('progressbar').every((bar) => bar.getAttribute('aria-valuenow') === '0')).toBe(true)
  })
})
