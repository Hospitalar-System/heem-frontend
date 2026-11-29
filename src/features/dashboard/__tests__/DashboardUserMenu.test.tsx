import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { DashboardUserMenu } from '../components/DashboardUserMenu'

vi.mock('@/features/auth/api/logout', () => ({ logout: vi.fn() }))

describe('DashboardUserMenu', () => {
  afterEach(() => clearAuthSession())

  it('inclui acesso à central de notificações e fecha o menu ao navegar', async () => {
    setAuthSession('token', { id: 'user-1', name: 'Ana Silva', email: 'ana@hospital.com.br', roles: ['admin_cliente'], tenantId: 'tenant-1' })
    const user = userEvent.setup()
    render(<MemoryRouter initialEntries={['/dashboard']}><Routes>
      <Route path="/dashboard" element={<DashboardUserMenu />} />
      <Route path="/notifications" element={<h1>Central de notificações</h1>} />
    </Routes></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: 'Conta de Ana Silva' }))
    await user.click(screen.getByRole('link', { name: 'Notificações' }))
    expect(await screen.findByRole('heading', { name: 'Central de notificações' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Conta do usuário' })).not.toBeInTheDocument()
  })
})
