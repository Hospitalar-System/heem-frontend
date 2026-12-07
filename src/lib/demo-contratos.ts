import { orcamentoDemoPorId } from '@/lib/demo-custos'
import { nomeFornecedorDemo } from '@/lib/demo-fornecedores'

/** Modo demonstração do Epic 38 (contratos de manutenção). Estado só em memória, como o resto da demo. */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const id = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString()
const HOSPITAIS: Record<string, string> = { 'hospital-demo-1': 'Hospital São Lucas', 'hospital-demo-2': 'Clínica Vital Norte' }

const contratos: Rec[] = [
  { id: 'contrato-m-1', tipo: 'prestacao_servico', identificacao: 'Contrato 045/2026', hospitalId: 'hospital-demo-1', fornecedorId: null, vigenciaInicio: day(-60), vigenciaFim: day(305), valor: null, periodicidade: null, renovacaoAutomatica: false, avisoDias: null, observacoes: null, pdfNome: null, geridoPeloSla: true, encerradoEm: null, criadoEm: iso(60), atualizadoEm: iso(60) },
  { id: 'contrato-m-2', tipo: 'terceirizado', identificacao: 'Manutenção de ventiladores 2026', hospitalId: 'hospital-demo-1', fornecedorId: 'fornecedor-demo-2', vigenciaInicio: day(-120), vigenciaFim: day(245), valor: 1800, periodicidade: 'mensal', renovacaoAutomatica: true, avisoDias: 45, observacoes: 'Inclui peças de desgaste.', pdfNome: 'contrato-ventiladores.pdf', geridoPeloSla: false, encerradoEm: null, criadoEm: iso(120), atualizadoEm: iso(30) },
  { id: 'contrato-m-3', tipo: 'terceirizado', identificacao: 'Bombas de infusão', hospitalId: 'hospital-demo-2', fornecedorId: 'fornecedor-demo-1', vigenciaInicio: day(-340), vigenciaFim: day(20), valor: 9600, periodicidade: 'anual', renovacaoAutomatica: false, avisoDias: null, observacoes: null, pdfNome: null, geridoPeloSla: false, encerradoEm: null, criadoEm: iso(340), atualizadoEm: iso(340) },
]
const historico: Record<string, Rec[]> = {
  'contrato-m-2': [{ campo: 'valor', valorAntigo: '1650.00', valorNovo: '1800.00', alteradoPor: 'user-demo-1', alteradoEm: iso(30) }],
}

/** Itens da cobertura (38.2): um contrato cobre equipamentos, setores ou categorias do hospital dele. */
const coberturas: Record<string, Rec[]> = {
  'contrato-m-2': [{ tipo: 'equipamento', alvoId: 'equipment-demo-1', nome: 'EQ-1001 · Monitor multiparamétrico' }, { tipo: 'equipamento', alvoId: 'equipment-demo-2', nome: 'EQ-1002 · Ventilador pulmonar' }],
  'contrato-m-3': [{ tipo: 'setor', alvoId: 'sector-demo-3', nome: 'Emergência' }],
}
/** Dados da demo que vivem no demo-api (equipamentos e setores), passados a cada chamada. */
export interface ContextoDemo { equipment: Rec[]; sectors: Rec[] }

export const hospitalNomeDemo = (hospitalId: unknown) => HOSPITAIS[String(hospitalId)] ?? null

/** Situação na data de hoje: encerrado, vencendo (fim em até 30 dias) ou vigente. */
export function situacaoContratoDemo(c: Rec): 'vigente' | 'vencendo' | 'encerrado' {
  const hoje = day(0)
  if (c.encerradoEm || String(c.vigenciaFim) < hoje) return 'encerrado'
  return String(c.vigenciaFim) <= day(30) ? 'vencendo' : 'vigente'
}

const view = (c: Rec, comPdf = false): Rec => ({
  ...c,
  hospitalNome: hospitalNomeDemo(c.hospitalId),
  fornecedorNome: c.fornecedorId ? nomeFornecedorDemo(String(c.fornecedorId)) : null,
  situacao: situacaoContratoDemo(c),
  pdfUrl: comPdf && c.pdfNome ? 'demo://contrato.pdf' : null,
})

/** Contratos terceirizados vigentes de um hospital (38.2 e 38.3 usam). */
export const contratosTerceirizadosVigentesDemo = () => contratos.filter((c) => c.tipo === 'terceirizado' && situacaoContratoDemo(c) !== 'encerrado')
export const contratosDemo = () => contratos
export const contratoPorIdDemo = (cid: unknown) => contratos.find((c) => c.id === cid)

function validar(body: Rec, atual?: Rec) {
  const identificacao = typeof body.identificacao === 'string' ? body.identificacao.trim() : ''
  if (!identificacao || identificacao.length > 100) throw problem(400, 'IDENTIFICACAO_INVALIDA')
  if (!body.vigenciaInicio || !body.vigenciaFim || String(body.vigenciaFim) < String(body.vigenciaInicio)) throw problem(400, 'VIGENCIA_INVALIDA')
  if (!atual || atual.tipo === 'terceirizado') {
    if (!body.fornecedorId) throw problem(400, 'FORNECEDOR_OBRIGATORIO')
    if (!nomeFornecedorDemo(String(body.fornecedorId))) throw problem(400, 'FORNECEDOR_INVALIDO')
  }
  if (body.valor != null && !body.periodicidade) throw problem(400, 'PERIODICIDADE_OBRIGATORIA')
  const sobreposto = contratos.some((c) => c.id !== atual?.id && c.tipo === 'terceirizado' && !c.encerradoEm && c.fornecedorId === body.fornecedorId && c.hospitalId === (atual?.hospitalId ?? body.hospitalId)
    && String(c.vigenciaInicio) <= String(body.vigenciaFim) && String(c.vigenciaFim) >= String(body.vigenciaInicio))
  if (sobreposto) throw problem(409, 'CONTRATO_SOBREPOSTO')
  return identificacao
}

function registrar(c: Rec, body: Rec) {
  const campos = ['identificacao', 'fornecedorId', 'vigenciaInicio', 'vigenciaFim', 'valor', 'periodicidade', 'renovacaoAutomatica', 'avisoDias', 'observacoes']
  const lista = historico[String(c.id)] ?? (historico[String(c.id)] = [])
  for (const campo of campos) {
    if (body[campo] === undefined || String(body[campo] ?? '') === String(c[campo] ?? '')) continue
    lista.unshift({ campo, valorAntigo: c[campo] == null ? null : String(c[campo]), valorNovo: body[campo] == null ? null : String(body[campo]), alteradoPor: 'user-demo-1', alteradoEm: new Date().toISOString() })
  }
}

const hospitalDoEquipamento = (e: Rec, ctx: ContextoDemo) => ctx.sectors.find((x) => x.id === e.setorId)?.hospitalId

/** Contrato terceirizado vigente que cobre o equipamento (ou nulo). */
export function contratoDoEquipamentoDemo(e: Rec, ctx: ContextoDemo): Rec | null {
  return contratosTerceirizadosVigentesDemo().find((c) => c.hospitalId === hospitalDoEquipamento(e, ctx)
    && (coberturas[String(c.id)] ?? []).some((i) => (i.tipo === 'equipamento' && i.alvoId === e.id) || (i.tipo === 'setor' && i.alvoId === e.setorId) || (i.tipo === 'categoria' && i.alvoId === e.categoriaId))) ?? null
}

const equipamentosCobertos = (c: Rec, ctx: ContextoDemo) => ctx.equipment.filter((e) => contratoDoEquipamentoDemo(e, ctx)?.id === c.id)
const setorNome = (e: Rec, ctx: ContextoDemo) => String(ctx.sectors.find((x) => x.id === e.setorId)?.nome ?? '')

/** Cobertura, selo e lista de equipamentos por contrato (Story 38.2). */
function handleCobertura(method: string, path: string, body: Rec, params: Record<string, unknown> | undefined, ctx: ContextoDemo): unknown {
  const selo = path.match(/^\/contratos\/equipamentos\/([^/]+)\/cobertura$/)
  if (selo && method === 'get') {
    const e = ctx.equipment.find((x) => x.id === selo[1])
    if (!e) throw problem(404, 'NAO_ENCONTRADO')
    const c = contratoDoEquipamentoDemo(e, ctx)
    if (!c) return { coberto: false }
    const v = view(c)
    return { coberto: true, contratoId: c.id, identificacao: c.identificacao, fornecedorId: c.fornecedorId, fornecedorNome: v.fornecedorNome, contatoNome: 'Ana Souza', contatoEmail: 'contato@fornecedor.example', contatoTelefone: '(51) 3000-1000', vigenciaFim: c.vigenciaFim }
  }
  if (path === '/contratos/equipamentos' && method === 'get') {
    const hoje = day(0), limite = day(30)
    return ctx.equipment
      .filter((e) => !params?.hospitalId || hospitalDoEquipamento(e, ctx) === params.hospitalId)
      .filter((e) => !params?.setorId || e.setorId === params.setorId)
      .map((e) => ({ e, c: contratoDoEquipamentoDemo(e, ctx) }))
      .filter(({ c }) => params?.situacao === 'sem' ? !c : params?.situacao === 'vencendo' ? Boolean(c) && String(c?.vigenciaFim) >= hoje && String(c?.vigenciaFim) <= limite : params?.situacao === 'com' ? Boolean(c) : true)
      .map(({ e, c }) => ({ id: e.id, codigo: e.codigo, nome: e.nome, setorNome: setorNome(e, ctx), hospitalId: hospitalDoEquipamento(e, ctx), contratoId: c?.id ?? null, fornecedorId: c?.fornecedorId ?? null, fornecedorNome: c ? view(c).fornecedorNome : null, vigenciaFim: c?.vigenciaFim ?? null }))
  }
  const um = path.match(/^\/contratos\/([^/]+)\/cobertura(?:\/(equipamentos|importar))?$/)
  if (!um) return undefined
  const c = contratos.find((x) => x.id === um[1])
  if (!c) throw problem(404, 'NAO_ENCONTRADO')
  const itens = coberturas[String(c.id)] ?? (coberturas[String(c.id)] = [])
  if (!um[2] && method === 'get') return itens
  if (!um[2] && method === 'put') {
    if (situacaoContratoDemo(c) === 'encerrado') throw problem(409, 'CONTRATO_ENCERRADO')
    const novos = ((body.itens as Rec[] | undefined) ?? []).map((i) => ({ tipo: i.tipo, alvoId: i.alvoId, nome: nomeDoAlvo(i, ctx) }))
    const provisorio = { ...coberturas, [String(c.id)]: novos }
    const conflito = ctx.equipment.some((e) => {
      const donos = contratosTerceirizadosVigentesDemo().filter((x) => x.hospitalId === hospitalDoEquipamento(e, ctx) && (provisorio[String(x.id)] ?? []).some((i) => (i.tipo === 'equipamento' && i.alvoId === e.id) || (i.tipo === 'setor' && i.alvoId === e.setorId) || (i.tipo === 'categoria' && i.alvoId === e.categoriaId)))
      return donos.length > 1 && donos.some((x) => x.id === c.id)
    })
    if (conflito) throw problem(409, 'EQUIPAMENTO_JA_COBERTO')
    coberturas[String(c.id)] = novos
    return novos
  }
  if (um[2] === 'equipamentos' && method === 'get') return equipamentosCobertos(c, ctx).map((e) => ({ id: e.id, codigo: e.codigo, nome: e.nome, setorNome: setorNome(e, ctx) }))
  if (um[2] === 'importar' && method === 'post') {
    const codigos = ((body.codigos as string[] | undefined) ?? []).map((x) => String(x).trim()).filter(Boolean)
    const adicionados: string[] = [], jaCobertos: string[] = [], naoEncontrados: string[] = []
    for (const codigo of codigos) {
      const e = ctx.equipment.find((x) => String(x.codigo).toLowerCase() === codigo.toLowerCase() && hospitalDoEquipamento(x, ctx) === c.hospitalId)
      if (!e) naoEncontrados.push(codigo)
      else if (itens.some((i) => i.tipo === 'equipamento' && i.alvoId === e.id)) jaCobertos.push(codigo)
      else { itens.push({ tipo: 'equipamento', alvoId: e.id, nome: `${e.codigo} · ${e.nome}` }); adicionados.push(codigo) }
    }
    return { adicionados: adicionados.length, jaCobertos: jaCobertos.length, naoEncontrados }
  }
  return undefined
}

const nomeDoAlvo = (i: Rec, ctx: ContextoDemo) => i.tipo === 'equipamento' ? (() => { const e = ctx.equipment.find((x) => x.id === i.alvoId); return e ? `${e.codigo} · ${e.nome}` : String(i.alvoId) })()
  : i.tipo === 'setor' ? String(ctx.sectors.find((x) => x.id === i.alvoId)?.nome ?? i.alvoId) : String(i.alvoId)

const acionamentos: Rec[] = [
  { id: 'acionamento-demo-1', contratoId: 'contrato-m-2', identificacao: 'Manutenção de ventiladores 2026', chamadoId: 'ticket-demo-3', ordemTrabalhoId: null, data: day(-2), protocolo: 'BT-4521', observacao: 'Fornecedor agendou a visita para a semana.', criadoPor: 'user-demo-1', criadoEm: iso(2) },
]

/** Acionamento do contrato e serviço externo coberto (Story 38.3). */
function handleAtendimento(method: string, path: string, body: Rec, params: Record<string, unknown> | undefined, ctx: ContextoDemo): unknown {
  if (path === '/contratos/acionamentos') {
    if (method === 'get') {
      return acionamentos.filter((a) => (!params?.chamadoId || a.chamadoId === params.chamadoId) && (!params?.ordemTrabalhoId || a.ordemTrabalhoId === params.ordemTrabalhoId) && (!params?.contratoId || a.contratoId === params.contratoId))
        .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)))
    }
    if (method === 'post') {
      const c = contratos.find((x) => x.id === body.contratoId)
      if (!c) throw problem(404, 'NAO_ENCONTRADO')
      if (c.tipo !== 'terceirizado') throw problem(400, 'CONTRATO_SEM_ACIONAMENTO')
      if (situacaoContratoDemo(c) === 'encerrado') throw problem(409, 'CONTRATO_ENCERRADO')
      if (Boolean(body.chamadoId) === Boolean(body.ordemTrabalhoId)) throw problem(400, 'ALVO_OBRIGATORIO')
      const novo = { id: id('acionamento'), contratoId: c.id, identificacao: c.identificacao, chamadoId: body.chamadoId ?? null, ordemTrabalhoId: body.ordemTrabalhoId ?? null, data: body.data, protocolo: body.protocolo ?? null, observacao: body.observacao ?? null, criadoPor: 'user-demo-1', criadoEm: new Date().toISOString() }
      acionamentos.push(novo)
      return novo
    }
  }
  if (path === '/contratos/servicos-cobertos' && method === 'get') {
    return String(params?.orcamentoIds ?? '').split(',').filter(Boolean).flatMap((oid) => {
      const o = orcamentoDemoPorId(oid)
      const e = o && ctx.equipment.find((x) => x.id === o.equipamentoId)
      const c = e && o?.tipo === 'servico_externo' ? contratoDoEquipamentoDemo(e, ctx) : null
      return c ? [{ orcamentoId: oid, contratoId: c.id, identificacao: c.identificacao, fornecedorId: c.fornecedorId, fornecedorNome: view(c).fornecedorNome }] : []
    })
  }
  return undefined
}

export function handleContratos(method: string, path: string, body: Rec, params: Record<string, unknown> | undefined, ctx: ContextoDemo): unknown {
  const cobertura = handleCobertura(method, path, body, params, ctx)
  if (cobertura !== undefined) return cobertura
  const atendimento = handleAtendimento(method, path, body, params, ctx)
  if (atendimento !== undefined) return atendimento

  if (path === '/contratos') {
    if (method === 'get') {
      return contratos.map((c) => view(c))
        .filter((c) => !params?.tipo || c.tipo === params.tipo)
        .filter((c) => !params?.hospitalId || c.hospitalId === params.hospitalId)
        .filter((c) => !params?.fornecedorId || c.fornecedorId === params.fornecedorId)
        // como no servidor, 'vigente' inclui os que estão vencendo
        .filter((c) => !params?.situacao || c.situacao === params.situacao || (params.situacao === 'vigente' && c.situacao === 'vencendo'))
        .sort((a, b) => String(a.vigenciaFim).localeCompare(String(b.vigenciaFim)))
    }
    if (method === 'post') {
      if (body.tipo !== 'terceirizado') throw problem(400, 'TIPO_VIA_SLA')
      const identificacao = validar(body)
      const novo = { ...body, id: id('contrato-m'), identificacao, tipo: 'terceirizado', pdfNome: null, geridoPeloSla: false, encerradoEm: null, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString() }
      contratos.push(novo)
      return view(novo)
    }
  }
  if (path === '/contratos/pdf/upload-url' && method === 'post') return { url: 'demo://upload', chave: `demo/${id('pdf')}.pdf`, expiraEm: new Date(Date.now() + 900000).toISOString() }
  const um = path.match(/^\/contratos\/([^/]+)(?:\/(historico|encerrar|pdf))?$/)
  if (!um || um[1] === 'equipamentos' || um[1] === 'acionamentos' || um[1] === 'servicos-cobertos') return undefined
  const c = contratos.find((x) => x.id === um[1])
  if (!c) throw problem(404, 'NAO_ENCONTRADO')
  if (um[2] === 'historico') return historico[String(c.id)] ?? []
  if (um[2] === 'encerrar' && method === 'post') {
    if (c.geridoPeloSla) throw problem(409, 'CONTRATO_GERIDO_PELO_SLA')
    c.encerradoEm = new Date().toISOString()
    ;(historico[String(c.id)] ??= []).unshift({ campo: 'encerrado', valorAntigo: null, valorNovo: 'true', alteradoPor: 'user-demo-1', alteradoEm: c.encerradoEm })
    return view(c)
  }
  if (um[2] === 'pdf' && method === 'put') {
    if (situacaoContratoDemo(c) === 'encerrado') throw problem(409, 'CONTRATO_ENCERRADO')
    c.pdfNome = body.chave ? String(body.nome ?? 'contrato.pdf') : null
    return view(c, true)
  }
  if (!um[2] && method === 'get') return view(c, true)
  if (!um[2] && method === 'put') {
    if (situacaoContratoDemo(c) === 'encerrado') throw problem(409, 'CONTRATO_ENCERRADO')
    if (c.geridoPeloSla && (body.identificacao !== c.identificacao || body.vigenciaInicio !== c.vigenciaInicio || body.vigenciaFim !== c.vigenciaFim)) throw problem(409, 'CONTRATO_GERIDO_PELO_SLA')
    validar({ ...body, hospitalId: c.hospitalId }, c)
    registrar(c, body)
    Object.assign(c, { ...body, id: c.id, tipo: c.tipo, hospitalId: c.hospitalId, atualizadoEm: new Date().toISOString() })
    return view(c)
  }
  return undefined
}
