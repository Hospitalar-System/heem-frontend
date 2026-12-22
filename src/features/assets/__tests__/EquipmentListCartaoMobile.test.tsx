import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EquipmentListTable } from '../components/EquipmentListTable'
import type { Equipment } from '../types'

vi.mock('../components/EquipmentPhotoSection', () => ({ EquipmentThumb: () => null }))

const base = {
  setorId: 'sector-1', modelo: 'X', numeroSerie: '1', marca: 'M', fotoUrl: null, categoriaNome: 'Ventilador', dadosGerais: {}, classeRiscoAnvisa: 'II',
  statusCicloVida: 'ATIVO', criticidade: 'MEDIA', tipoProtecao: 'CLASSE_I', parteAplicada: 'TIPO_B', modoOperacao: 'CONTINUO',
  dataInstalacao: null, dataGarantiaFim: null, nivelRisco: 'BAIXO', ultimaManutencaoEm: null,
}
const item = {
  ...base, id: 'e1', codigo: 'EQ-1', nome: 'Ventilador pulmonar',
  reincidencia: { chamados: 4, dias: 90, chamadosMinimos: 3 },
  emprestimo: { movimentacaoId: 'm1', devolucaoPrevista: '2026-11-28', atrasado: true, diasDeAtraso: 3 },
} as unknown as Equipment

const comCelular = (mobile: boolean) => Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: (q: string) => ({ matches: mobile && q.includes('max-width'), addEventListener: () => {}, removeEventListener: () => {} }) })

describe('lista de equipamentos no celular', () => {
  afterEach(() => { Reflect.deleteProperty(window, 'matchMedia') })

  it('vira cartão com nome, código, setor, estado, reincidência e empréstimo à vista, sem rolar', () => {
    comCelular(true)
    render(<MemoryRouter><EquipmentListTable items={[item]} sectorNameById={new Map([['sector-1', 'UTI']])} /></MemoryRouter>)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    const lista = screen.getByRole('list', { name: 'Equipamentos' })
    const cartao = within(lista)
    expect(cartao.getByText('Ventilador pulmonar')).toBeInTheDocument()
    expect(cartao.getByText('EQ-1 · Ventilador · X')).toBeInTheDocument()
    expect(cartao.getByText('UTI')).toBeInTheDocument()
    expect(cartao.getByText(/Reincidente/)).toBeInTheDocument()
    expect(cartao.getByText('Atrasado 3 d')).toHaveAttribute('title', 'Em atraso desde 28/11 (3 dias)')
  })

  it('largo continua sendo tabela, com o ícone de empréstimo na coluna Status', () => {
    comCelular(false)
    render(<MemoryRouter><EquipmentListTable items={[item]} sectorNameById={new Map([['sector-1', 'UTI']])} /></MemoryRouter>)
    expect(screen.getByRole('table', { name: 'Equipamentos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Em atraso desde 28/11 (3 dias)' })).toBeInTheDocument()
  })
})
