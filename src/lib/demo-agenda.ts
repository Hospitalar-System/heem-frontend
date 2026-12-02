/** Modo demonstração do Epic 27 (agenda das preventivas): itens e indicadores relativos a hoje. */
type Rec = Record<string, unknown>
const dia = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

const base = { hospitalId: 'hospital-demo-1' }
const eq1 = { equipamentoId: 'equipment-demo-1', equipamentoCodigo: 'EQ-1001', equipamentoNome: 'Monitor multiparamétrico', setorId: 'sector-demo-1' }
const eq2 = { equipamentoId: 'equipment-demo-2', equipamentoCodigo: 'EQ-1002', equipamentoNome: 'Ventilador pulmonar', setorId: 'sector-demo-2' }

function itens(): Rec[] {
  return [
    { ...base, ...eq1, tipo: 'ot', data: dia(-9), situacao: 'concluida', origem: 'plano', otId: 'order-demo-3', codigo: 'OT-2026-003', status: 'concluida', planoId: 'plan-demo-1', tecnicoId: 'user-demo-2' },
    { ...base, ...eq2, tipo: 'ot', data: dia(-4), situacao: 'atrasada', origem: 'avulsa', otId: 'order-demo-1', codigo: 'OT-2026-001', status: 'agendada', tecnicoId: 'user-demo-2' },
    { ...base, ...eq1, tipo: 'ot', data: dia(-2), situacao: 'nao_realizada', origem: 'plano', otId: 'order-demo-5', codigo: 'OT-2026-005', status: 'nao_realizada', planoId: 'plan-demo-1', tecnicoId: 'user-demo-2' },
    { ...base, ...eq1, tipo: 'ot', data: dia(1), situacao: 'em_dia', origem: 'campanha', otId: 'order-demo-4', codigo: 'OT-2026-004', status: 'agendada', campanhaId: 'campaign-demo-1', tecnicoId: null },
    { ...base, ...eq2, tipo: 'ot', data: dia(1), situacao: 'em_dia', origem: 'plano', otId: 'order-demo-2', codigo: 'OT-2026-002', status: 'em_execucao', planoId: 'plan-demo-1', tecnicoId: 'user-demo-2' },
    { ...base, ...eq1, tipo: 'ot', data: dia(1), situacao: 'em_dia', origem: 'avulsa', otId: 'order-demo-6', codigo: 'OT-2026-006', status: 'agendada', tecnicoId: 'user-demo-2' },
    { ...base, ...eq2, tipo: 'ot', data: dia(1), situacao: 'em_dia', origem: 'avulsa', otId: 'order-demo-7', codigo: 'OT-2026-007', status: 'agendada', tecnicoId: 'user-demo-2' },
    { ...base, ...eq1, tipo: 'previsao', data: dia(12), situacao: 'prevista', origem: 'plano', planoId: 'plan-demo-1', tecnicoId: 'user-demo-2' },
    { ...base, ...eq2, tipo: 'previsao', data: dia(20), situacao: 'prevista', origem: 'plano', planoId: 'plan-demo-2', tecnicoId: null },
  ]
}

export function handleAgenda(method: string, path: string, params?: Record<string, unknown>): unknown {
  if (path !== '/agenda-preventivas' || method !== 'get') return undefined
  const desde = String(params?.desde ?? dia(-30))
  const ate = String(params?.ate ?? dia(30))
  const lista = itens().filter((i) => String(i.data) >= desde && String(i.data) <= ate
    && (!params?.hospitalId || i.hospitalId === params.hospitalId) && (!params?.setorId || i.setorId === params.setorId) && (!params?.tecnicoId || i.tecnicoId === params.tecnicoId))
  return { desde, ate, itens: lista, truncado: false }
}

/** Indicadores da agenda (aditivo em /relatorios/indicadores). */
export function indicadoresAgendaDemo() {
  const segunda = (offsetSemanas: number) => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offsetSemanas * 7); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  return { concluidas: 8, feitasNaDataPrevista: 6, percentualNaDataPrevista: 75, cargaPorSemana: [0, 1, 2, 3].map((s) => ({ inicio: segunda(s), agendadas: [4, 3, 1, 0][s], previstas: [0, 1, 2, 3][s] })) }
}
