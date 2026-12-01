/**
 * Modo demonstração da Story 35.1 (contrato de SLA por hospital) e da 34.1 (primeiros passos). Estado só em memória.
 */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const id = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const hoje = () => day(0)

const prazosPadrao = [
  { severidade: 'critica', atendimentoMin: 30, resolucaoMin: 240 },
  { severidade: 'alta', atendimentoMin: 60, resolucaoMin: 480 },
  { severidade: 'media', atendimentoMin: 240, resolucaoMin: 1440 },
  { severidade: 'baixa', atendimentoMin: 480, resolucaoMin: 2880 },
]
const contratos: Rec[] = [
  { id: 'contrato-demo-1', hospitalId: 'hospital-demo-1', identificacao: 'Contrato 045/2026', vigenciaInicio: day(-60), vigenciaFim: day(305), ativo: true, prazos: prazosPadrao, atualizadoEm: new Date().toISOString() },
]
const view = (c: Rec): Rec & { vigenteHoje: boolean } => ({ ...c, vigenteHoje: Boolean(c.ativo) && String(c.vigenciaInicio) <= hoje() && String(c.vigenciaFim) >= hoje() })

function validar(body: Rec) {
  const identificacao = typeof body.identificacao === 'string' ? body.identificacao.trim() : ''
  if (!identificacao || identificacao.length > 100) throw problem(400, 'IDENTIFICACAO_INVALIDA')
  if (!body.vigenciaInicio || !body.vigenciaFim || String(body.vigenciaFim) < String(body.vigenciaInicio)) throw problem(400, 'VIGENCIA_INVALIDA')
  const prazos = body.prazos as Rec[] | undefined
  if (!prazos || prazos.length !== 4) throw problem(400, 'PRAZOS_OBRIGATORIOS')
  return identificacao
}

/** Contrato vigente na abertura (para o chamado novo da demo); nulo = política do cliente. */
export function contratoVigente(hospitalId: unknown) {
  return contratos.map(view).find((c) => c.hospitalId === hospitalId && c.vigenteHoje) ?? null
}

let primeirosPassosOculto = false

export function handleSlaContratos(method: string, path: string, body: Rec): unknown {
  const doHospital = path.match(/^\/hospitais\/([^/]+)\/contratos-sla$/)
  if (doHospital && method === 'get') return contratos.filter((c) => c.hospitalId === doHospital[1]).map(view).sort((a, b) => String(b.vigenciaInicio).localeCompare(String(a.vigenciaInicio)))
  if (doHospital && method === 'post') {
    const identificacao = validar(body)
    const sobreposto = contratos.some((c) => c.hospitalId === doHospital[1] && c.ativo && !(String(body.vigenciaFim) < String(c.vigenciaInicio) || String(body.vigenciaInicio) > String(c.vigenciaFim)))
    if (sobreposto) throw problem(409, 'CONTRATO_SOBREPOSTO')
    const novo = { id: id('contrato-demo'), hospitalId: doHospital[1], identificacao, vigenciaInicio: body.vigenciaInicio, vigenciaFim: body.vigenciaFim, ativo: true, prazos: body.prazos, atualizadoEm: new Date().toISOString() }
    contratos.push(novo)
    return view(novo)
  }
  const um = path.match(/^\/contratos-sla\/([^/]+)$/)
  if (um && method === 'put') {
    const c = contratos.find((item) => item.id === um[1])
    if (!c) throw problem(404, 'NAO_ENCONTRADO')
    const identificacao = validar(body)
    Object.assign(c, { identificacao, vigenciaInicio: body.vigenciaInicio, vigenciaFim: body.vigenciaFim, prazos: body.prazos, ativo: body.ativo ?? c.ativo, atualizadoEm: new Date().toISOString() })
    return view(c)
  }
  // Story 34.1: o que o admin já configurou (a demo tem quase tudo pronto, falta o plano preventivo e os técnicos)
  if (path === '/me/primeiros-passos' && method === 'get') return primeirosPassos()
  if (path === '/me/primeiros-passos/oculto' && method === 'put') {
    primeirosPassosOculto = Boolean(body.oculto)
    return primeirosPassos()
  }
  return undefined
}

function primeirosPassos() {
  const itens = [
    { chave: 'hospital', titulo: 'Cadastre um hospital', feito: true },
    { chave: 'setores', titulo: 'Cadastre os setores', feito: true },
    { chave: 'equipamentos', titulo: 'Cadastre os equipamentos', feito: true },
    { chave: 'checklist', titulo: 'Crie um checklist', feito: true },
    { chave: 'plano_preventivo', titulo: 'Programe a preventiva', feito: false },
    { chave: 'usuarios_tecnicos', titulo: 'Convide os técnicos', feito: false },
  ]
  const feitos = itens.filter((i) => i.feito).length
  const concluido = feitos === itens.length
  return { itens, feitos, total: itens.length, concluido, oculto: primeirosPassosOculto, mostrar: !concluido && !primeirosPassosOculto }
}
