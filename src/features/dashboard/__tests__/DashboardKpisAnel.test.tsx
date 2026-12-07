import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardKpis } from '../components/DashboardKpis'

const base = { activeEquipment: 10, activeEquipmentChangePercent: null, openWorkOrders: 2, newWorkOrdersToday: null, inExecutionWorkOrders: 1, openTickets: 1, criticalTicketsOpen: 0, availabilityWeeklyChangePp: null }
const montar = (availabilityPercent: number | null) => render(<DashboardKpis data={{ ...base, availabilityPercent } as never} />)
const cartao = () => screen.getByRole('article', { name: 'Disponibilidade' })

describe('Anel do cartão Disponibilidade', () => {
  it('acompanha a porcentagem e fica fora da leitura de tela, só nesse cartão', () => {
    montar(98.6)
    expect(within(cartao()).getByTestId('anel-percentual')).toHaveAttribute('data-percentual', '98.6')
    expect(within(cartao()).getByTestId('anel-percentual')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getAllByTestId('anel-percentual')).toHaveLength(1)
  })

  it('mostra o anel em 0% e em 100%', () => {
    const view = montar(0)
    expect(screen.getByTestId('anel-percentual')).toHaveAttribute('data-percentual', '0')
    view.unmount()
    montar(100)
    expect(screen.getByTestId('anel-percentual')).toHaveAttribute('data-percentual', '100')
  })

  it('sem valor não há anel e o cartão mostra o traço', () => {
    montar(null)
    expect(screen.queryByTestId('anel-percentual')).not.toBeInTheDocument()
    expect(within(cartao()).getByText('—')).toBeInTheDocument()
  })
})
