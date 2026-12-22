import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { EquipmentListTable } from '../components/EquipmentListTable'
import type { Equipment } from '../types'

vi.mock('../components/EquipmentPhotoSection', () => ({ EquipmentThumb: () => null }))

const base = {
  setorId: 'sector-1', modelo: 'X', numeroSerie: '1', marca: 'M', fotoUrl: null, categoriaNome: null, dadosGerais: {}, classeRiscoAnvisa: 'II',
  statusCicloVida: 'ATIVO', criticidade: 'MEDIA', tipoProtecao: 'CLASSE_I', parteAplicada: 'TIPO_B', modoOperacao: 'CONTINUO',
  dataInstalacao: null, dataGarantiaFim: null, nivelRisco: 'BAIXO', ultimaManutencaoEm: null,
}
const items = [
  { ...base, id: 'e1', codigo: 'EQ-1', nome: 'Ventilador', emprestimo: { movimentacaoId: 'm1', devolucaoPrevista: '2026-12-15', atrasado: false, diasDeAtraso: 0 } },
  { ...base, id: 'e2', codigo: 'EQ-2', nome: 'Monitor', emprestimo: { movimentacaoId: 'm2', devolucaoPrevista: '2026-11-28', atrasado: true, diasDeAtraso: 3 } },
  { ...base, id: 'e3', codigo: 'EQ-3', nome: 'Bomba' },
] as unknown as Equipment[]

describe('empréstimo na lista de equipamentos', () => {
  it('vira ícone na coluna Status (com o texto completo), e o nome fica sozinho em uma linha', () => {
    render(<MemoryRouter><EquipmentListTable items={items} sectorNameById={new Map([['sector-1', 'UTI']])} /></MemoryRouter>)
    // as linhas da lista têm role="link" (clicáveis)
    const linha = (codigo: string, nome: string) => screen.getByRole('link', { name: `Abrir ${codigo}, ${nome}` })
    expect(within(linha('EQ-1', 'Ventilador')).getByRole('button', { name: 'Emprestado até 15/12' })).toBeInTheDocument()
    expect(within(linha('EQ-2', 'Monitor')).getByRole('button', { name: 'Em atraso desde 28/11 (3 dias)' })).toBeInTheDocument()
    expect(within(linha('EQ-3', 'Bomba')).queryByRole('button', { name: /Empresta|atraso/ })).not.toBeInTheDocument()
    // o selo de texto não aparece mais sob o nome
    expect(screen.queryByText('Atrasado 3 d')).not.toBeInTheDocument()
    expect(screen.queryByText('Emprestado até 15/12')).not.toBeInTheDocument()
  })
})
