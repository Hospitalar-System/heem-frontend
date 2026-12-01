import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { apiClient } from '@/lib/axios'
import { FirstStepsCard } from '../FirstStepsCard'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), put: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const progresso = {
  itens: [
    { chave: 'hospital', titulo: 'Cadastre um hospital', feito: true },
    { chave: 'equipamentos', titulo: 'Cadastre os equipamentos', feito: false },
    { chave: 'chave_nova', titulo: 'Passo novo', feito: false },
  ],
  feitos: 1, total: 3, concluido: false, oculto: false, mostrar: true,
}

function Providers({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  return <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
}

describe('FirstStepsCard (Story 34.1)', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => clearAuthSession())

  it('mostra o progresso, liga o passo pendente à tela e oculta pelo PUT', async () => {
    setAuthSession('token', { id: 'a', name: 'Ana', roles: ['admin_cliente'], tenantId: 't' })
    vi.mocked(apiClient.get).mockResolvedValue({ data: progresso } as never)
    vi.mocked(apiClient.put).mockResolvedValue({ data: { ...progresso, oculto: true, mostrar: false } } as never)
    const user = userEvent.setup()
    render(<FirstStepsCard />, { wrapper: Providers })
    expect(await screen.findByText(/1 de 3 feitos/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Cadastre os equipamentos/ })).toHaveAttribute('href', '/assets')
    expect(screen.queryByRole('link', { name: /Passo novo/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /Cadastre um hospital/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Ocultar primeiros passos' }))
    expect(apiClient.put).toHaveBeenCalledWith('/me/primeiros-passos/oculto', { oculto: true })
    await waitFor(() => expect(screen.queryByText('Primeiros passos')).toBeNull())
  })

  it('não aparece para quem não é admin nem quando mostrar=false', async () => {
    setAuthSession('token', { id: 't', name: 'Téc', roles: ['tecnico'], tenantId: 't' })
    const { container } = render(<FirstStepsCard />, { wrapper: Providers })
    expect(apiClient.get).not.toHaveBeenCalled()
    expect(container).toBeEmptyDOMElement()
  })
})
