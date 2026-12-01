import { render, screen, within } from '@testing-library/react'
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

  describe('identidade no menu da conta (antes ficava no rodapé da barra lateral)', () => {
    const uuid = '344425e3-260b-4406-a6c1-111111111111'
    async function abrir(name: string, email?: string) {
      setAuthSession('token', { id: uuid, name, email, roles: ['admin_cliente'], tenantId: null })
      const user = userEvent.setup()
      render(<MemoryRouter><DashboardUserMenu /></MemoryRouter>)
      await user.click(screen.getByRole('button', { name: /^Conta de / }))
      return screen.getByRole('dialog', { name: 'Conta do usuário' })
    }

    it('mostra nome, e-mail, iniciais e papel', async () => {
      const dialog = await abrir('Administrador Demo', 'admin@heem.dev')
      expect(within(dialog).getByText('Administrador Demo')).toBeInTheDocument()
      expect(within(dialog).getByText('admin@heem.dev')).toBeInTheDocument()
      expect(within(dialog).getByText('Admin do Cliente')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Conta de Administrador Demo' })).toHaveTextContent('AD')
      expect(screen.queryByText(new RegExp(uuid.slice(0, 8)))).not.toBeInTheDocument()
    })

    it('sem nome usa o e-mail e nunca o UUID', async () => {
      const dialog = await abrir('', 'maria.silva@heem.dev')
      expect(within(dialog).getAllByText('maria.silva@heem.dev').length).toBeGreaterThan(0)
      expect(screen.getByRole('button', { name: 'Conta de maria.silva@heem.dev' })).toHaveTextContent('MS')
      expect(screen.queryByText(new RegExp(uuid.slice(0, 8)))).not.toBeInTheDocument()
    })

    it('sem nome e sem e-mail mostra "Usuário" e o papel', async () => {
      const dialog = await abrir('')
      expect(within(dialog).getByText('Usuário')).toBeInTheDocument()
      expect(within(dialog).getByText('Admin do Cliente')).toBeInTheDocument()
      expect(screen.queryByText(new RegExp(uuid.slice(0, 8)))).not.toBeInTheDocument()
    })
  })
})
