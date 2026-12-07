import { getAuthState } from '@/features/auth/session'
import { dadosDoItemDemo } from '@/lib/demo-estoque'

/** Modo demonstração da Story 37.2: requisições de compra. Estado só em memória, como o resto da demo. */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString()
const CUSTO: Record<string, number> = { 'item-demo-spo2': 180, 'item-demo-luva': 42, 'item-demo-bateria': 950 }
const ABERTAS = ['rascunho', 'em_cotacao', 'aguardando_aprovacao', 'aprovada']

const linha = (n: number, itemId: string, pedida: number, sugerida: number | null = null): Rec => ({ id: `req-item-${n}-${itemId}`, itemId, quantidadePedida: pedida, quantidadeSugerida: sugerida, quantidadeRecebida: 0, observacao: null })
const requisicoes: Rec[] = [
  { id: 'req-demo-1', codigo: 'REQ-0001', situacao: 'aguardando_aprovacao', hospitalId: 'hospital-demo-1', solicitanteId: 'user-demo-2', solicitanteNome: 'Rafael Costa', justificativa: 'Sensores acabando; há dois monitores com leitura oscilante.', motivoCancelamento: null, enviadaEm: iso(1), aprovadaEm: null, aprovadaPor: null, canceladaEm: null, criadoEm: iso(2), atualizadoEm: iso(1), itens: [linha(1, 'item-demo-spo2', 6, 6), linha(1, 'item-demo-bateria', 2, 2)] },
  { id: 'req-demo-2', codigo: 'REQ-0002', situacao: 'rascunho', hospitalId: null, solicitanteId: 'user-demo-2', solicitanteNome: 'Rafael Costa', justificativa: null, motivoCancelamento: null, enviadaEm: null, aprovadaEm: null, aprovadaPor: null, canceladaEm: null, criadoEm: iso(0), atualizadoEm: iso(0), itens: [linha(2, 'item-demo-luva', 20)] },
  { id: 'req-demo-4', codigo: 'REQ-0004', situacao: 'em_cotacao', hospitalId: null, solicitanteId: 'user-demo-1', solicitanteNome: 'Clara Mendes', justificativa: 'Luvas para o trimestre: comparar duas propostas.', motivoCancelamento: null, enviadaEm: iso(4), aprovadaEm: null, aprovadaPor: null, canceladaEm: null, criadoEm: iso(5), atualizadoEm: iso(3), itens: [linha(4, 'item-demo-luva', 30)] },
  { id: 'req-demo-3', codigo: 'REQ-0003', situacao: 'aprovada', hospitalId: null, solicitanteId: 'user-demo-1', solicitanteNome: 'Clara Mendes', justificativa: 'Reposição trimestral.', motivoCancelamento: null, enviadaEm: iso(9), aprovadaEm: iso(8), aprovadaPor: 'user-demo-1', canceladaEm: null, criadoEm: iso(10), atualizadoEm: iso(8), itens: [linha(3, 'item-demo-luva', 30)] },
]
const historico0: Rec[] = [
  { id: 'req-demo-5', codigo: 'REQ-0005', situacao: 'aprovada', hospitalId: null, solicitanteId: 'user-demo-1', solicitanteNome: 'Clara Mendes', justificativa: 'Sensores para a UTI.', motivoCancelamento: null, enviadaEm: iso(3), aprovadaEm: iso(2), aprovadaPor: 'user-demo-1', canceladaEm: null, criadoEm: iso(4), atualizadoEm: iso(2), itens: [linha(5, 'item-demo-spo2', 6)] },
]
requisicoes.push(...historico0)
const historico: Record<string, Rec[]> = {
  'req-demo-4': [
    { evento: 'situacao', situacaoAnterior: 'aguardando_aprovacao', situacaoNova: 'em_cotacao', detalhe: null, autorId: 'user-demo-1', em: iso(3) },
    { evento: 'situacao', situacaoAnterior: 'rascunho', situacaoNova: 'aguardando_aprovacao', detalhe: null, autorId: 'user-demo-1', em: iso(4) },
    { evento: 'criada', situacaoAnterior: null, situacaoNova: 'rascunho', detalhe: null, autorId: 'user-demo-1', em: iso(5) },
  ],
  'req-demo-1': [
    { evento: 'situacao', situacaoAnterior: 'rascunho', situacaoNova: 'aguardando_aprovacao', detalhe: null, autorId: 'user-demo-2', em: iso(1) },
    { evento: 'criada', situacaoAnterior: null, situacaoNova: 'rascunho', detalhe: null, autorId: 'user-demo-2', em: iso(2) },
  ],
  'req-demo-2': [{ evento: 'criada', situacaoAnterior: null, situacaoNova: 'rascunho', detalhe: null, autorId: 'user-demo-2', em: iso(0) }],
  'req-demo-5': [
    { evento: 'situacao', situacaoAnterior: 'aguardando_aprovacao', situacaoNova: 'aprovada', detalhe: null, autorId: 'user-demo-1', em: iso(2) },
    { evento: 'situacao', situacaoAnterior: 'rascunho', situacaoNova: 'aguardando_aprovacao', detalhe: null, autorId: 'user-demo-1', em: iso(3) },
    { evento: 'criada', situacaoAnterior: null, situacaoNova: 'rascunho', detalhe: null, autorId: 'user-demo-1', em: iso(4) },
  ],
  'req-demo-3': [
    { evento: 'situacao', situacaoAnterior: 'aguardando_aprovacao', situacaoNova: 'aprovada', detalhe: null, autorId: 'user-demo-1', em: iso(8) },
    { evento: 'situacao', situacaoAnterior: 'rascunho', situacaoNova: 'aguardando_aprovacao', detalhe: null, autorId: 'user-demo-1', em: iso(9) },
    { evento: 'criada', situacaoAnterior: null, situacaoNova: 'rascunho', detalhe: null, autorId: 'user-demo-1', em: iso(10) },
  ],
}
let sequencia = requisicoes.length

function quem() {
  const { user } = getAuthState()
  const admin = user?.roles.includes('admin_cliente') ?? false
  // A pessoa do técnico na demonstração é a Rafael Costa (user-demo-2): as requisições dela aparecem como "minhas".
  return { id: user?.id ?? '', admin, ehMeu: (r: Rec) => admin || r.solicitanteId === user?.id || (!admin && r.solicitanteId === 'user-demo-2') }
}

/** Visão da requisição: o técnico nunca recebe valores. */
function visao(r: Rec, admin: boolean): Rec {
  const { id: meuId } = quem()
  // Na demonstração, as requisições da Rafael Costa passam a ser do técnico logado (o dono do rascunho edita e envia).
  const solicitanteId = !admin && r.solicitanteId === 'user-demo-2' && meuId ? meuId : r.solicitanteId
  const itens = (r.itens as Rec[]).map((i) => {
    const dados = dadosDoItemDemo(i.itemId)
    const custo = CUSTO[String(i.itemId)]
    return { ...i, nome: dados?.nome ?? 'Item', unidade: dados?.unidade ?? '', codigoInterno: dados?.codigoInterno ?? null, custoMedio: admin && custo !== undefined ? custo : null, valorEstimado: admin && custo !== undefined ? custo * Number(i.quantidadePedida) : null }
  })
  const valores = itens.map((i) => i.valorEstimado).filter((v): v is number => typeof v === 'number')
  return { ...r, solicitanteId, itens, valorEstimado: admin && valores.length ? valores.reduce((a, b) => a + b, 0) : null }
}

/** Story 37.4: a entrada pela nota confere os itens contra a requisição aprovada e a deixa parcialmente atendida ou atendida. */
export function atenderPelaNotaDemo(requisicaoId: string, numeroNota: string, recebido: { itemId: string; quantidade: number }[], foraDaRequisicao: { nome: string; quantidade: number }[]) {
  const r = requisicaoDemo(requisicaoId)
  if (!r) throw problem(404, 'REQUISICAO_NAO_ENCONTRADA')
  if (!['aprovada', 'parcialmente_atendida'].includes(String(r.situacao))) throw problem(409, 'REQUISICAO_NAO_APROVADA')
  const itens = r.itens as Rec[]
  const agora = new Map<string, number>()
  for (const rec of recebido) {
    const alvo = itens.find((i) => i.itemId === rec.itemId)
    if (alvo) { alvo.quantidadeRecebida = Number(alvo.quantidadeRecebida) + rec.quantidade; agora.set(String(rec.itemId), (agora.get(String(rec.itemId)) ?? 0) + rec.quantidade) }
  }
  const completa = itens.every((i) => Number(i.quantidadeRecebida) >= Number(i.quantidadePedida))
  mudarSituacaoDemo(r, completa ? 'atendida' : 'parcialmente_atendida', `Nota ${numeroNota}`)
  return {
    requisicaoId, codigo: r.codigo, situacao: completa ? 'atendida' : 'parcialmente_atendida',
    linhas: itens.map((i) => { const d = dadosDoItemDemo(i.itemId); return { itemId: i.itemId, nome: d?.nome ?? 'Item', unidade: d?.unidade ?? '', quantidadePedida: i.quantidadePedida, recebidaAgora: agora.get(String(i.itemId)) ?? 0, recebidaTotal: i.quantidadeRecebida, diferenca: Number(i.quantidadePedida) - Number(i.quantidadeRecebida) } }),
    foraDaRequisicao: foraDaRequisicao.map((f) => ({ itemId: null, nome: f.nome, quantidade: f.quantidade })),
  }
}

/** Ajuda da demonstração de cotações (37.3): a requisição pelo id e a mudança de situação com histórico. */
export function requisicaoDemo(id: string) { return requisicoes.find((x) => x.id === id) }
export function visaoRequisicaoDemo(r: Rec) { return visao(r, quem().admin) }
export function mudarSituacaoDemo(r: Rec, nova: string, detalhe: string | null = null) {
  const anterior = String(r.situacao)
  r.situacao = nova
  r.atualizadoEm = new Date().toISOString()
  registrar(r, 'situacao', anterior, nova, detalhe)
}

function registrar(r: Rec, evento: string, anterior: string | null, nova: string | null, detalhe: string | null) {
  ;(historico[String(r.id)] ??= []).unshift({ evento, situacaoAnterior: anterior, situacaoNova: nova, detalhe, autorId: quem().id, em: new Date().toISOString() })
}

function itensDoCorpo(body: Rec, n: number): Rec[] {
  const pedidos = Array.isArray(body.itens) ? (body.itens as Rec[]) : []
  if (pedidos.length === 0) throw problem(400, 'SEM_ITENS')
  const vistos = new Set<string>()
  return pedidos.map((p) => {
    const itemId = String(p.itemId)
    if (vistos.has(itemId)) throw problem(400, 'ITEM_REPETIDO')
    vistos.add(itemId)
    const dados = dadosDoItemDemo(itemId)
    if (!dados) throw problem(400, 'ITEM_INVALIDO')
    const sugerida = dados.estoqueMinimo !== null && dados.saldoTotal <= dados.estoqueMinimo ? dados.estoqueMinimo - dados.saldoTotal : null
    const quantidade = p.quantidade === null || p.quantidade === undefined ? sugerida : Number(p.quantidade)
    if (quantidade === null) throw problem(400, 'QUANTIDADE_OBRIGATORIA')
    if (!(quantidade > 0)) throw problem(400, 'QUANTIDADE_INVALIDA')
    return { ...linha(n, itemId, quantidade, sugerida), observacao: p.observacao ?? null }
  })
}

export function handleRequisicoes(method: string, path: string, body: Rec, params?: Record<string, unknown>): unknown {
  if (!path.startsWith('/compras/requisicoes')) return undefined
  const { id: meuId, admin, ehMeu } = quem()
  if (path === '/compras/requisicoes/sugestao') {
    const ids = String(params?.itemIds ?? '').split(',').filter(Boolean)
    return ids.flatMap((itemId) => {
      const d = dadosDoItemDemo(itemId)
      if (!d) return []
      const sugerida = d.estoqueMinimo !== null && d.saldoTotal <= d.estoqueMinimo ? d.estoqueMinimo - d.saldoTotal : null
      return [{ itemId: d.itemId, nome: d.nome, unidade: d.unidade, quantidadeSugerida: sugerida, estoqueMinimo: d.estoqueMinimo, saldoTotal: admin ? d.saldoTotal : null }]
    })
  }
  if (path === '/compras/requisicoes') {
    if (method === 'get') {
      return requisicoes
        .filter(ehMeu)
        .filter((r) => !params?.situacao || r.situacao === params.situacao)
        .filter((r) => !params?.solicitanteId || r.solicitanteId === params.solicitanteId)
        .filter((r) => !params?.hospitalId || r.hospitalId === params.hospitalId)
        .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)))
        .map((r) => visao(r, admin))
    }
    if (method === 'post') {
      sequencia += 1
      const novo: Rec = { id: `req-${Math.random().toString(36).slice(2, 9)}`, codigo: `REQ-${String(sequencia).padStart(4, '0')}`, situacao: 'rascunho', hospitalId: body.hospitalId ?? null, solicitanteId: meuId, solicitanteNome: getAuthState().user?.name ?? null, justificativa: body.justificativa ?? null, motivoCancelamento: null, enviadaEm: null, aprovadaEm: null, aprovadaPor: null, canceladaEm: null, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString(), itens: itensDoCorpo(body, sequencia) }
      requisicoes.push(novo)
      registrar(novo, 'criada', null, 'rascunho', null)
      return visao(novo, admin)
    }
  }
  const um = path.match(/^\/compras\/requisicoes\/([^/]+)(?:\/(historico|enviar|aprovar|cancelar))?$/)
  if (!um) return undefined
  const r = requisicoes.find((x) => x.id === um[1])
  if (!r || !ehMeu(r)) throw problem(404, 'NAO_ENCONTRADO')
  const acao = um[2]
  if (acao === 'historico') return historico[String(r.id)] ?? []
  if (!acao) {
    if (method === 'put') {
      if (r.situacao !== 'rascunho') throw problem(409, 'REQUISICAO_NAO_EDITAVEL')
      if (!admin && r.solicitanteId !== meuId && r.solicitanteId !== 'user-demo-2') throw problem(404, 'NAO_ENCONTRADO')
      Object.assign(r, { hospitalId: body.hospitalId ?? null, justificativa: body.justificativa ?? null, itens: itensDoCorpo(body, Number(String(r.codigo).slice(4))), atualizadoEm: new Date().toISOString() })
      registrar(r, 'itens', null, null, null)
      return visao(r, admin)
    }
    return visao(r, admin)
  }
  const anterior = String(r.situacao)
  const mudar = (nova: string, detalhe: string | null = null) => { r.situacao = nova; r.atualizadoEm = new Date().toISOString(); registrar(r, 'situacao', anterior, nova, detalhe) }
  if (acao === 'enviar') {
    if (anterior !== 'rascunho') throw problem(409, 'TRANSICAO_INVALIDA')
    r.enviadaEm = new Date().toISOString()
    mudar('aguardando_aprovacao')
  } else if (acao === 'aprovar') {
    if (!admin) throw problem(403, 'ACESSO_NEGADO')
    if (anterior !== 'aguardando_aprovacao') throw problem(409, 'TRANSICAO_INVALIDA')
    r.aprovadaEm = new Date().toISOString()
    r.aprovadaPor = meuId
    mudar('aprovada')
  } else {
    if (!admin) throw problem(403, 'ACESSO_NEGADO')
    if (!ABERTAS.includes(anterior)) throw problem(409, 'TRANSICAO_INVALIDA')
    const motivo = String(body.motivo ?? '').trim()
    if (!motivo) throw problem(400, 'MOTIVO_OBRIGATORIO')
    r.motivoCancelamento = motivo
    r.canceladaEm = new Date().toISOString()
    mudar('cancelada', motivo)
  }
  return visao(r, admin)
}
