import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardKpis } from '../components/DashboardKpis'
import { faixaDe } from '../components/faixas-disponibilidade'

const base = { activeEquipment: 10, activeEquipmentChangePercent: null, openWorkOrders: 2, newWorkOrdersToday: null, inExecutionWorkOrders: 1, openTickets: 1, criticalTicketsOpen: 0, availabilityWeeklyChangePp: null }
const montar = (availabilityPercent: number | null) => render(<DashboardKpis data={{ ...base, availabilityPercent } as never} />)
const cartao = () => screen.getByRole('article', { name: 'Disponibilidade' })

describe('Medidor do cartão Disponibilidade', () => {
  it('mostra o percentual no medidor, com o estado em texto, só nesse cartão', () => {
    montar(98.6)
    const medidor = within(cartao()).getByRole('img', { name: 'Disponibilidade 98,6%: Ótimo' })
    expect(medidor).toHaveAttribute('title', 'Disponibilidade 98,6%: Ótimo')
    expect(within(cartao()).getByText('98,6%')).toBeInTheDocument()
    // a palavra tem dois lugares (ao lado do medidor e, no cartão estreito, dentro do arco); o CSS mostra um
    expect(within(cartao()).getByTestId('estado-disponibilidade')).toHaveTextContent('Ótimo')
    for (const marco of ['25%', '50%', '75%', '100%']) expect(within(medidor).getByText(marco)).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(1)
  })

  it.each([[0, 'Crítico'], [74.9, 'Crítico'], [75, 'Ruim'], [84.9, 'Ruim'], [85, 'Atenção'], [94.9, 'Atenção'], [94.96, 'Ótimo'], [95, 'Ótimo'], [100, 'Ótimo']])('%s%% fica na faixa %s', (percentual, estado) => {
    expect(faixaDe(percentual).estado).toBe(estado)
  })

  it('sem valor não há medidor e o cartão mostra o traço', () => {
    montar(null)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(within(cartao()).getByText('—')).toBeInTheDocument()
  })
})
