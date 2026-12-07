import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { StockIdleSection } from '../components/StockIdleSection'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const config = { janelaQualidadeAnaliseDias: 30, padrao: true, atualizadoEm: null, atualizadoPor: null, estoqueParadoDias: 90 }

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('StockIdleSection (Story 36.1)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra o padrão de 90 dias e salva o novo prazo', async () => {
    const user = userEvent.setup()
    vi.mocked(apiClient.put).mockResolvedValue({ data: { ...config, estoqueParadoDias: 120 } })
    render(<Providers><StockIdleSection config={config} /></Providers>)
    const campo = screen.getByLabelText('Dias')
    expect(campo).toHaveValue(90)
    const salvar = screen.getByRole('button', { name: 'Salvar prazo' })
    expect(salvar).toBeDisabled()
    await user.clear(campo)
    await user.type(campo, '120')
    await user.click(salvar)
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/configuracao-cliente', { estoqueParadoDias: 120 }))
  })

  it('não deixa salvar fora de 7 a 730 dias', async () => {
    const user = userEvent.setup()
    render(<Providers><StockIdleSection config={config} /></Providers>)
    const campo = screen.getByLabelText('Dias')
    await user.clear(campo)
    await user.type(campo, '5')
    expect(screen.getByRole('alert')).toHaveTextContent('Entre 7 e 730 dias')
    expect(screen.getByRole('button', { name: 'Salvar prazo' })).toBeDisabled()
    await user.clear(campo)
    await user.type(campo, '731')
    expect(screen.getByRole('button', { name: 'Salvar prazo' })).toBeDisabled()
    expect(apiClient.put).not.toHaveBeenCalled()
  })
})
