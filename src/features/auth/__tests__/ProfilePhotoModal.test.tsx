import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { clearAuthSession, getAuthState, setAuthSession } from '../session'
import { ProfilePhotoModal } from '../components/ProfilePhotoModal'
import { DashboardUserMenu } from '@/features/dashboard/components/DashboardUserMenu'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('@/features/auth/api/logout', () => ({ logout: vi.fn() }))

const base = { id: 'user-1', name: 'Ana Silva', email: 'ana@hospital.com.br', roles: ['admin_cliente' as const], tenantId: 'tenant-1' }

describe('Foto de perfil', () => {
  afterEach(() => { clearAuthSession(); vi.clearAllMocks() })

  it('sem foto, o avatar mostra as iniciais e o menu oferece "Foto de perfil"', async () => {
    setAuthSession('token', { ...base, fotoUrl: null })
    const user = userEvent.setup()
    render(<MemoryRouter><DashboardUserMenu /></MemoryRouter>)
    const botao = screen.getByRole('button', { name: 'Conta de Ana Silva' })
    expect(botao).toHaveTextContent('AS')
    await user.click(botao)
    await user.click(screen.getByRole('button', { name: 'Foto de perfil' }))
    expect(screen.getByRole('button', { name: /Escolher foto/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remover foto/ })).not.toBeInTheDocument()
  })

  it('com foto, o avatar mostra a imagem no lugar das iniciais', () => {
    setAuthSession('token', { ...base, fotoUrl: 'https://cdn/foto.jpg' })
    render(<MemoryRouter><DashboardUserMenu /></MemoryRouter>)
    expect(screen.getByRole('presentation')).toHaveAttribute('src', 'https://cdn/foto.jpg')
    expect(screen.getByRole('button', { name: 'Conta de Ana Silva' })).not.toHaveTextContent('AS')
  })

  it('remover apaga a foto (DELETE /me/foto) e volta para as iniciais', async () => {
    setAuthSession('token', { ...base, fotoUrl: 'https://cdn/foto.jpg' })
    vi.mocked(apiClient.delete).mockResolvedValue({ data: undefined })
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<ProfilePhotoModal onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: /Remover foto/ }))
    expect(apiClient.delete).toHaveBeenCalledWith('/me/foto')
    expect(getAuthState().user?.fotoUrl).toBeNull()
    expect(onClose).toHaveBeenCalled()
  })

  it('falha ao remover mostra o erro e mantém a foto', async () => {
    setAuthSession('token', { ...base, fotoUrl: 'https://cdn/foto.jpg' })
    vi.mocked(apiClient.delete).mockRejectedValue(new Error('x'))
    const user = userEvent.setup()
    render(<ProfilePhotoModal onClose={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: /Remover foto/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível remover a foto')
    expect(getAuthState().user?.fotoUrl).toBe('https://cdn/foto.jpg')
  })
})
