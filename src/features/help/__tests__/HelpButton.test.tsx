import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { HelpButton } from '../HelpButton'
import { AJUDA, VERSAO_AJUDA } from '../conteudo'

describe('Ajuda curta por tela (Story 34.2)', () => {
  it('cada tela tem de 3 a 6 perguntas com resposta', () => {
    for (const conteudo of Object.values(AJUDA)) {
      expect(conteudo.perguntas.length).toBeGreaterThanOrEqual(3)
      expect(conteudo.perguntas.length).toBeLessThanOrEqual(6)
      for (const item of conteudo.perguntas) expect(item.resposta.trim().length).toBeGreaterThan(0)
    }
  })

  it('abre o painel com as perguntas da tela, o suporte e a versão; fecha com Esc e devolve o foco', async () => {
    const user = userEvent.setup()
    render(<HelpButton topico="chamados" />)
    const botao = screen.getByRole('button', { name: 'Ajuda desta tela' })
    await user.click(botao)
    const painel = screen.getByRole('dialog', { name: 'Chamados' })
    expect(within(painel).getByText('Como um chamado anda?')).toBeInTheDocument()
    expect(within(painel).getByText(/Ainda com dúvida\?/)).toBeInTheDocument()
    expect(within(painel).getByText(`Versão da ajuda: ${VERSAO_AJUDA}`)).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    await new Promise((r) => requestAnimationFrame(r))
    expect(botao).toHaveFocus()
  })
})
