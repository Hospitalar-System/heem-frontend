import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PasswordInput } from '../PasswordInput'

describe('PasswordInput', () => {
  it('mostra e oculta a senha pelo botão de olho e volta a ocultar ao enviar o formulário', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault())
    render(<form onSubmit={(e) => onSubmit(e.nativeEvent as SubmitEvent)}><label htmlFor="s">Senha</label><PasswordInput id="s" defaultValue="segredo" /><button type="submit">Entrar</button></form>)
    const campo = screen.getByLabelText('Senha')
    expect(campo).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(campo).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(onSubmit).toHaveBeenCalled()
    expect(campo).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toBeInTheDocument()
  })

  it('o botão não envia o formulário e fica desabilitado junto com o campo', async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    const { rerender } = render(<form onSubmit={onSubmit}><PasswordInput aria-label="Senha" /></form>)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(onSubmit).not.toHaveBeenCalled()
    rerender(<form onSubmit={onSubmit}><PasswordInput aria-label="Senha" disabled /></form>)
    expect(screen.getByRole('button', { name: /senha/ })).toBeDisabled()
  })
})
