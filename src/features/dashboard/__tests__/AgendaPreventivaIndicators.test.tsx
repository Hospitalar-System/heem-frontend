import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AgendaPreventivaIndicators } from '../components/AgendaPreventivaIndicators'

describe('AgendaPreventivaIndicators', () => {
  it('concorda o número: 1 agendada + 1 prevista, 3 agendadas + 2 previstas', () => {
    render(<AgendaPreventivaIndicators data={{ concluidas: 4, feitasNaDataPrevista: 3, percentualNaDataPrevista: 75, cargaPorSemana: [{ inicio: '2026-12-07', agendadas: 1, previstas: 1 }, { inicio: '2026-12-14', agendadas: 3, previstas: 2 }, { inicio: '2026-12-21', agendadas: 1, previstas: 0 }] }} />)
    const lista = screen.getByRole('list', { name: 'Carga por semana' })
    expect(lista).toHaveTextContent('1 agendada + 1 prevista')
    expect(lista).toHaveTextContent('3 agendadas + 2 previstas')
    expect(lista).toHaveTextContent('1 agendada')
    expect(lista).not.toHaveTextContent('1 agendadas')
    expect(lista).not.toHaveTextContent('1 previstas')
  })
})
