import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { faq, respostaEmTexto } from '../content/faq'
import { PerguntasFrequentes } from '../components/PerguntasFrequentes'

function montar() {
  return render(<MemoryRouter><PerguntasFrequentes /></MemoryRouter>)
}

describe('FAQ (Story 48.8)', () => {
  it('tem 5 perguntas, com a de dados aberta por padrão', () => {
    montar()
    const botoes = screen.getAllByRole('button')
    expect(botoes).toHaveLength(5)
    expect(botoes[0]).toHaveTextContent('Onde ficam os dados e quem pode vê-los?')
    expect(botoes[0]).toHaveAttribute('aria-expanded', 'true')
    for (const botao of botoes.slice(1)) expect(botao).toHaveAttribute('aria-expanded', 'false')
  })

  it('abre e fecha com clique e teclado, e o painel acompanha aria-expanded', async () => {
    const user = userEvent.setup()
    montar()
    const botao = screen.getByRole('button', { name: 'Funciona sem internet?' })
    expect(screen.queryByRole('region', { name: 'Funciona sem internet?' })).not.toBeInTheDocument()
    await user.click(botao)
    expect(botao).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('region', { name: 'Funciona sem internet?' })).toHaveTextContent('Painel web: precisa de conexão com a internet.')
    botao.focus()
    await user.keyboard('{Enter}')
    expect(botao).toHaveAttribute('aria-expanded', 'false')
  })

  it('a resposta da LGPD liga à Política de Privacidade sem repetir e-mail nem afirmar 100% conforme', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'O Veron está de acordo com a LGPD?' }))
    const painel = screen.getByRole('region', { name: 'O Veron está de acordo com a LGPD?' })
    expect(within(painel).getByRole('link', { name: 'Ler a Política de Privacidade' })).toHaveAttribute('href', '/privacidade')
    expect(painel.textContent).not.toMatch(/@|100\s*%/)
  })

  it('publica a marcação estruturada só com as respostas finais', () => {
    const { container } = montar()
    const script = container.querySelector('script[type="application/ld+json"]') // eslint-disable-line testing-library/no-container, testing-library/no-node-access
    const dados = JSON.parse(script?.textContent ?? '{}')
    expect(dados['@type']).toBe('FAQPage')
    expect(dados.mainEntity).toHaveLength(faq.length)
    expect(dados.mainEntity[0].acceptedAnswer.text).toBe(respostaEmTexto(faq[0]))
    expect(JSON.stringify(dados)).not.toMatch(/a definir|preço|SLA/i)
  })
})
