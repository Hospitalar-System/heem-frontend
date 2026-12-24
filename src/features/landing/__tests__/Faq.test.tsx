/* eslint-disable testing-library/no-node-access, testing-library/no-container -- <details> nativos: lê o atributo open */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { faq, respostaEmTexto } from '../content/faq'
import { PerguntasFrequentes } from '../components/PerguntasFrequentes'

function montar() {
  return render(<MemoryRouter><PerguntasFrequentes /></MemoryRouter>)
}

describe('FAQ', () => {
  it('tem 5 perguntas, com a de dados aberta por padrão', () => {
    const { container } = montar()
    const itens = Array.from(container.querySelectorAll('details'))
    expect(itens).toHaveLength(5)
    expect(itens[0].querySelector('summary')).toHaveTextContent('Onde ficam os dados e quem pode vê-los?')
    expect(itens.map((d) => d.open)).toEqual([true, false, false, false, false])
  })

  it('as perguntas e respostas do JSX seguem o texto de content/faq.ts (a marcação estruturada não diverge)', () => {
    const { container } = montar()
    const itens = Array.from(container.querySelectorAll('details'))
    faq.forEach((item, i) => {
      expect(itens[i].querySelector('summary')?.textContent).toBe(item.pergunta)
      const resposta = (itens[i].querySelector('div')?.textContent ?? '').replace(/\s+/g, ' ').trim()
      const esperado = respostaEmTexto(item).replace(/\s+/g, ' ').trim()
      expect(resposta.replace(/[\s:;.]/g, '')).toBe(esperado.replace(/[\s:;.]/g, ''))
    })
  })

  it('a pergunta é um botão de resumo acessível por teclado e a de offline cita Android e iOS', async () => {
    const user = userEvent.setup()
    montar()
    const resumo = screen.getByText('Funciona sem internet?', { selector: 'summary' })
    await user.click(resumo)
    const painel = resumo.parentElement as HTMLElement
    expect(painel).toHaveAttribute('open')
    expect(painel).toHaveTextContent('Painel web: precisa de conexão com a internet.')
    expect(painel).toHaveTextContent('Android e iOS')
  })

  it('a resposta da LGPD liga à Política de Privacidade sem e-mail nem 100% conforme', () => {
    montar()
    const resumo = screen.getByText('O VERON está de acordo com a LGPD?', { selector: 'summary' })
    const painel = resumo.parentElement as HTMLElement
    expect(within(painel).getByRole('link', { name: 'Política de Privacidade', hidden: true })).toHaveAttribute('href', '/privacidade')
    expect(painel.textContent).not.toMatch(/@|100\s*%/)
  })

  it('publica a marcação estruturada só com as respostas finais', () => {
    const { container } = montar()
    const script = container.querySelector('script[type="application/ld+json"]')
    const dados = JSON.parse(script?.textContent ?? '{}')
    expect(dados['@type']).toBe('FAQPage')
    expect(dados.mainEntity).toHaveLength(faq.length)
    expect(dados.mainEntity[0].acceptedAnswer.text).toBe(respostaEmTexto(faq[0]))
    expect(JSON.stringify(dados)).not.toMatch(/a definir|preço|SLA/i)
  })
})
