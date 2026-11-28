import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { chooseOption } from '@/test/select-helpers'
import type { NotDoneVisits, ReportIndicators, TicketRatings } from '../api/reports'
import { ReportIndicatorCards } from '../components/ReportIndicatorCards'
import { ReportNotDoneVisits } from '../components/ReportNotDoneVisits'
import { ReportTicketRatings } from '../components/ReportTicketRatings'

const notDone: NotDoneVisits = {
  encerradas: 24, naoRealizadas: 3, percentual: 12.5,
  porHospital: [{ id: 'h1', nome: 'Hospital São Lucas', encerradas: 24, naoRealizadas: 3, percentual: 12.5 }],
  porSetor: [{ id: 's1', nome: 'UTI Adulto', encerradas: 15, naoRealizadas: 2, percentual: 13.3 }],
  porTecnico: [{ id: 't1', nome: 'Bruno Técnico', encerradas: 24, naoRealizadas: 3, percentual: 12.5 }],
  emUsoSeguidas: [{ equipamentoId: 'e2', codigo: 'EQ-1002', nome: 'Ventilador pulmonar', hospitalNome: 'Hospital São Lucas', setorNome: 'Centro Cirúrgico', seguidas: 2, ultimaEm: '2026-11-20T10:00:00Z' }],
}

describe('Visitas não realizadas (Story 23.7)', () => {
  it('mostra totais, agrupa por hospital, setor ou técnico e lista os equipamentos com visitas seguidas', async () => {
    render(<MemoryRouter><ReportNotDoneVisits data={notDone} /></MemoryRouter>)
    const section = screen.getByRole('region', { name: 'Visitas não realizadas (equipamento em uso)' })
    expect(within(section).getAllByText('24').length).toBeGreaterThan(0)
    expect(within(section).getByRole('table', { name: 'Visitas não realizadas por hospital' })).toHaveTextContent('Hospital São Lucas')
    await chooseOption(userEvent.setup(), 'Agrupar visitas não realizadas por', 'Técnico')
    expect(within(section).getByRole('table', { name: 'Visitas não realizadas por técnico' })).toHaveTextContent('Bruno Técnico')
    const streak = within(section).getByRole('table', { name: 'Equipamentos com visitas seguidas não realizadas' })
    expect(within(streak).getByRole('link', { name: 'Ventilador pulmonar' })).toHaveAttribute('href', '/assets/e2')
  })

  it('sem preventiva encerrada mostra estado vazio e tolera listas ausentes', () => {
    render(<MemoryRouter><ReportNotDoneVisits data={{ encerradas: 0, naoRealizadas: 0, percentual: null } as unknown as NotDoneVisits} /></MemoryRouter>)
    expect(screen.getByText('Nenhuma preventiva encerrada no período para os filtros selecionados.')).toBeInTheDocument()
    expect(screen.getByText('Nenhum equipamento nessa situação.')).toBeInTheDocument()
  })
})

describe('Avaliação dos solicitantes (Story 23.5)', () => {
  const ratings: TicketRatings = { quantidade: 9, media: 4.4, porTecnico: [{ id: 't1', nome: 'Bruno Técnico', quantidade: 7, media: 4.6 }, { id: null, nome: 'x', quantidade: 2, media: 3.5 }], porHospital: [{ id: 'h1', nome: 'Hospital São Lucas', quantidade: 9, media: 4.4 }] }

  it('mostra a média em escala de 5, por técnico (sem responsável nomeado) e por hospital', async () => {
    render(<ReportTicketRatings data={ratings} />)
    const section = screen.getByRole('region', { name: 'Avaliação dos solicitantes' })
    expect(within(section).getAllByText('4,4 / 5').length).toBeGreaterThan(0)
    const table = within(section).getByRole('table', { name: 'Avaliações por técnico' })
    expect(table).toHaveTextContent('Bruno Técnico')
    expect(table).toHaveTextContent('Sem responsável')
    await chooseOption(userEvent.setup(), 'Agrupar avaliações por', 'Hospital')
    expect(within(section).getByRole('table', { name: 'Avaliações por hospital' })).toHaveTextContent('Hospital São Lucas')
  })

  it('sem avaliação mostra estado vazio e média "—"', () => {
    render(<ReportTicketRatings data={{ quantidade: 0, media: null, porTecnico: [], porHospital: [] }} />)
    expect(screen.getByText('Nenhuma avaliação no período para os filtros selecionados.')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})

describe('Resolução e assinaturas (Story 29.2)', () => {
  const base = { mtbfHoras: 1, mttaHoras: 1, triagemHoras: 1, mttrHoras: 1, esperaPecaHoras: 1, slaAtendimentoPct: 90, slaResolucaoPct: 90, disponibilidadePercentual: 99, qtdOtsPreventivas: 1, qtdOtsCorretivas: 1, preventiva: { atrasadas: 0, concluidasNoPrazo: 0, concluidasForaDoPrazo: 0, percentualNoPrazo: null, canceladas: 0 }, severidadesConsideradas: [] } as ReportIndicators

  it('mostra resolvidos com e sem OT, % sem OT e assinaturas pendentes', () => {
    render(<ReportIndicatorCards metrics={{ ...base, chamadosResolvidosComOt: 6, chamadosResolvidosSemOt: 4, resolvidosSemOtPct: 40, assinaturasPendentes: { ots: 2, chamados: 1, campanhas: 0 } }} />)
    const section = screen.getByRole('region', { name: 'Resolução, assinaturas e chamados da preventiva' })
    const resolucao = within(section).getByRole('group', { name: 'Resolução e assinaturas' })
    expect(within(resolucao).getByRole('group', { name: 'Com OT' })).toHaveTextContent('6')
    expect(within(resolucao).getByRole('group', { name: 'Sem OT' })).toHaveTextContent('4')
    expect(within(resolucao).getByRole('group', { name: 'Sem OT (%)' })).toHaveTextContent('40')
    const assinaturas = within(resolucao).getByRole('group', { name: 'Assinaturas pendentes' })
    expect(within(assinaturas).getByRole('group', { name: 'OTs' })).toHaveTextContent('2')
    expect(within(assinaturas).getByRole('group', { name: 'Campanhas' })).toHaveTextContent('0')
    expect(within(section).queryByRole('group', { name: 'Chamados da preventiva Não apto' })).not.toBeInTheDocument()
  })

  it('backend antigo (sem os campos) não mostra a seção', () => {
    render(<ReportIndicatorCards metrics={base} />)
    expect(screen.queryByRole('region', { name: 'Resolução, assinaturas e chamados da preventiva' })).not.toBeInTheDocument()
  })
})
describe('Equipamentos reincidentes (Story 23.8)', () => {
  it('mostra a regra, a lista com link para a ficha e o estado vazio', async () => {
    const { ReportRecurrentEquipment } = await import('../components/ReportRecurrentEquipment')
    const { unmount } = render(<MemoryRouter><ReportRecurrentEquipment data={{ chamadosMinimos: 3, dias: 90, equipamentos: [{ equipamentoId: 'e2', codigo: 'EQ-1002', nome: 'Ventilador pulmonar', hospitalId: 'h1', hospitalNome: 'Hospital São Lucas', setorId: 's2', setorNome: 'Centro Cirúrgico', chamados: 3 }] }} /></MemoryRouter>)
    const section = screen.getByRole('region', { name: 'Equipamentos reincidentes' })
    expect(section).toHaveTextContent('3 ou mais chamados de falha (ou sem tipo) nos últimos 90 dias')
    expect(within(within(section).getByRole('table', { name: 'Equipamentos reincidentes' })).getByRole('link', { name: 'Ventilador pulmonar' })).toHaveAttribute('href', '/assets/e2')
    // Abaixo de sm, cards empilhados com o hospital e o setor inteiros.
    const cards = within(section).getByRole('list', { name: 'Equipamentos reincidentes' })
    expect(within(cards).getByRole('listitem')).toHaveTextContent('EQ-1002 · Hospital São Lucas · Centro Cirúrgico')
    expect(within(cards).getByRole('link', { name: 'Ventilador pulmonar' })).toHaveAttribute('href', '/assets/e2')
    unmount()
    render(<MemoryRouter><ReportRecurrentEquipment data={{ chamadosMinimos: 3, dias: 90, equipamentos: [] }} /></MemoryRouter>)
    expect(screen.getByText('Nenhum equipamento reincidente para os filtros selecionados.')).toBeInTheDocument()
  })
})

describe('Espera por motivo de pausa (29.3) e chamados de preventiva (29.6)', () => {
  const base = { mtbfHoras: 1, mttaHoras: 1, triagemHoras: 1, mttrHoras: 1, esperaPecaHoras: 1, slaAtendimentoPct: 90, slaResolucaoPct: 90, disponibilidadePercentual: 99, qtdOtsPreventivas: 1, qtdOtsCorretivas: 1, preventiva: { atrasadas: 0, concluidasNoPrazo: 0, concluidasForaDoPrazo: 0, percentualNoPrazo: null, canceladas: 0 }, severidadesConsideradas: [] } as ReportIndicators

  it('mostra a tabela de espera por motivo e os chamados de preventiva manuais e automáticos', () => {
    render(<ReportIndicatorCards metrics={{ ...base, esperaPorMotivo: [{ motivo: 'aguardando_orcamento', chamados: 2, horasTotais: 52, horasMedias: 26 }], chamadosDePreventiva: { manuais: 2, automaticos: 1 } }} />)
    const wait = screen.getByRole('table', { name: 'Espera por motivo de pausa' })
    expect(within(wait).getAllByRole('row')[1]).toHaveTextContent('Aguardando orçamento')
    expect(within(wait).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Motivo', 'Chamados', 'Média', 'Total'])
    expect(within(screen.getByRole('list', { name: 'Espera por motivo de pausa' })).getByRole('listitem')).toHaveTextContent('2 chamados · média')
    const preventiva = screen.getByRole('group', { name: 'Chamados da preventiva Não apto' })
    expect(within(preventiva).getByRole('group', { name: 'Abertos à mão' })).toHaveTextContent('2')
    expect(within(preventiva).getByRole('group', { name: 'Automáticos' })).toHaveTextContent('1')
  })

  it('cards do celular concordam o plural: "1 chamado", "2 chamados"', () => {
    render(<ReportIndicatorCards metrics={{ ...base, esperaPorMotivo: [{ motivo: 'aguardando_orcamento', chamados: 1, horasTotais: 18, horasMedias: 18 }, { motivo: 'fornecedor_externo', chamados: 2, horasTotais: 10, horasMedias: 5 }] }} />)
    const [um, dois] = within(screen.getByRole('list', { name: 'Espera por motivo de pausa' })).getAllByRole('listitem')
    expect(um).toHaveTextContent('1 chamado · média')
    expect(dois).toHaveTextContent('2 chamados · média')
  })

  it('lista vazia mostra a mensagem; backend antigo não mostra as seções', () => {
    const { unmount } = render(<ReportIndicatorCards metrics={{ ...base, esperaPorMotivo: [] }} />)
    expect(screen.getByText('Nenhum chamado pausado no período.')).toBeInTheDocument()
    unmount()
    render(<ReportIndicatorCards metrics={base} />)
    expect(screen.queryByRole('region', { name: 'Espera por motivo de pausa' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Chamados da preventiva Não apto' })).not.toBeInTheDocument()
  })
})
