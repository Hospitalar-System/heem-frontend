import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { parseBRL } from '@/lib/money'
import { MoneyInput } from '../MoneyInput'

function Campo({ onValor }: { onValor: (n: number | null) => void }) {
  const [valor, setValor] = useState('')
  return <label>Valor<MoneyInput value={valor} onValueChange={(v) => { setValor(v); onValor(parseBRL(v)) }} /></label>
}

describe('MoneyInput', () => {
  it('aceita vírgula, formata em pt-BR ao sair e entrega o número', async () => {
    let ultimo: number | null = null
    const user = userEvent.setup()
    render(<Campo onValor={(n) => { ultimo = n }} />)
    const campo = screen.getByLabelText('Valor')
    await user.type(campo, '1250,5')
    expect(ultimo).toBe(1250.5)
    await user.tab()
    expect(campo).toHaveValue('1.250,50')
    expect(ultimo).toBe(1250.5)
  })

  it('aceita ponto, ignora letras e marca valor inválido', async () => {
    const user = userEvent.setup()
    render(<Campo onValor={() => undefined} />)
    const campo = screen.getByLabelText('Valor')
    await user.type(campo, '12a.5')
    expect(campo).toHaveValue('12.5')
    await user.tab()
    expect(campo).toHaveValue('12,50')
    await user.clear(campo)
    await user.type(campo, '1,234')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
  })
})
