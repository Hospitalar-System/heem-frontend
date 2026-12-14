import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { EquipmentIndicatorsCard } from '../components/EquipmentIndicatorsCard'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn() } }))

const response = { desde: '2025-12-14', ate: '2026-12-14', mtbfHoras: 312.4, mttrHoras: 6.5, disponibilidadePercentual: 98.6, chamados: 4, otsConcluidas: 3 }

function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
}

describe('EquipmentIndicatorsCard (Story F3.4)', () => {
  beforeEach(() => vi.mocked(apiClient.get).mockReset())

  it('mostra MTBF, disponibilidade, MTTR, OTs e chamados dos últimos 12 meses', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: response })
    render(<EquipmentIndicatorsCard equipmentId="eq-1" enabled />, { wrapper })
    const card = screen.getByRole('region', { name: 'Indicadores' })
    expect(await within(card).findByText('312,4 h')).toBeInTheDocument()
    expect(within(card).getByText('98,6%')).toBeInTheDocument()
    expect(within(card).getByText('6,5 h')).toBeInTheDocument()
    expect(within(card).getByText('Últimos 12 meses')).toBeInTheDocument()
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/equipamentos/eq-1/indicadores')
  })

  it('sem dado suficiente mostra traço com explicação, nunca zero', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { ...response, mtbfHoras: null, mttrHoras: null, chamados: 1 } })
    render(<EquipmentIndicatorsCard equipmentId="eq-1" enabled />, { wrapper })
    expect(await screen.findByText('Precisa de pelo menos 2 chamados.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum chamado resolvido no período.')).toBeInTheDocument()
    expect(screen.getAllByText('—')).toHaveLength(2)
    expect(screen.queryByText('0 h')).not.toBeInTheDocument()
  })

  it('erro mostra aviso com nova tentativa', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(Object.assign(new Error('x'), { response: { status: 404 } })).mockResolvedValue({ data: response })
    const user = userEvent.setup()
    render(<EquipmentIndicatorsCard equipmentId="eq-1" enabled />, { wrapper })
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os indicadores.')
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('312,4 h')).toBeInTheDocument()
  })

  it('perfil sem acesso não consulta a API', () => {
    render(<EquipmentIndicatorsCard equipmentId="eq-1" enabled={false} />, { wrapper })
    expect(screen.getByText('Os indicadores não estão disponíveis para o seu perfil.')).toBeInTheDocument()
    expect(apiClient.get).not.toHaveBeenCalled()
  })
})
