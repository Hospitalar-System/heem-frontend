import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmprestimoBadge, EmprestimoIcon } from '../components/EmprestimoBadge'

describe('EmprestimoBadge (Story 24.6)', () => {
  it('emprestado até a data prevista', () => {
    render(<EmprestimoBadge emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: '2026-12-15', atrasado: false, diasDeAtraso: 0 }} />)
    expect(screen.getByText('Emprestado até 15/12')).toBeInTheDocument()
  })

  it('em atraso desde a data prevista, com os dias', () => {
    render(<EmprestimoBadge emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: '2026-11-28', atrasado: true, diasDeAtraso: 3 }} />)
    expect(screen.getByText('Em atraso desde 28/11 (3 dias)')).toBeInTheDocument()
  })

  it('sem data prevista e sem empréstimo', () => {
    const { container, rerender } = render(<EmprestimoBadge emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: null, atrasado: false, diasDeAtraso: 0 }} />)
    expect(screen.getByText('Emprestado (sem data prevista)')).toBeInTheDocument()
    rerender(<EmprestimoBadge emprestimo={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('versão curta na lista, com o texto completo no title (390 px)', () => {
    const { rerender } = render(<EmprestimoBadge compact emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: '2026-11-28', atrasado: true, diasDeAtraso: 3 }} />)
    expect(screen.getByText('Atrasado 3 d')).toHaveAttribute('title', 'Em atraso desde 28/11 (3 dias)')
    rerender(<EmprestimoBadge compact emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: '2026-12-15', atrasado: false, diasDeAtraso: 0 }} />)
    expect(screen.getByText('Emprestado até 15/12')).toBeInTheDocument()
    rerender(<EmprestimoBadge compact emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: null, atrasado: false, diasDeAtraso: 0 }} />)
    expect(screen.getByText('Emprestado')).toBeInTheDocument()
  })
})

describe('EmprestimoIcon (lista de equipamentos)', () => {
  it('ícone azul com o texto completo no nome acessível; vermelho quando atrasado', () => {
    const { rerender } = render(<EmprestimoIcon emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: '2026-12-15', atrasado: false, diasDeAtraso: 0 }} />)
    expect(screen.getByRole('button', { name: 'Emprestado até 15/12' })).toBeInTheDocument()
    expect(screen.getByTestId('emprestimo-icone')).toHaveClass('text-info')
    rerender(<EmprestimoIcon emprestimo={{ movimentacaoId: 'm', devolucaoPrevista: '2026-11-28', atrasado: true, diasDeAtraso: 3 }} />)
    expect(screen.getByRole('button', { name: 'Em atraso desde 28/11 (3 dias)' })).toBeInTheDocument()
    expect(screen.getByTestId('emprestimo-icone')).toHaveClass('text-danger')
  })

  it('nada sem empréstimo', () => {
    const { container } = render(<EmprestimoIcon emprestimo={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
