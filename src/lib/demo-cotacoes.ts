import { getAuthState } from '@/features/auth/session'
import { dadosDoItemDemo } from '@/lib/demo-estoque'
import { nomeFornecedorDemo } from '@/lib/demo-fornecedores'
import { mudarSituacaoDemo, requisicaoDemo, visaoRequisicaoDemo } from '@/lib/demo-requisicoes'

/** Modo demonstração da Story 37.3: cotações da requisição e o comparativo. Estado só em memória, como o resto da demo. */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString()
const dia = (daysAhead: number) => new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 10)

interface CotacaoDemo { id: string; requisicaoId: string; fornecedorId: string; prazoEntregaDias: number | null; validade: string | null; observacao: string | null; situacao: string; registradaEm: string; editadaEm: string | null; valores: Record<string, number>; anexos: { id: string; nome: string; aposAprovacao: boolean; adicionadoEm: string }[] }
interface HistoricoDemo { cotacaoId: string; requisicaoId: string; campo: string; valorAntigo: string | null; valorNovo: string | null; alteradoPor: string | null; alteradoEm: string }

const cotacoes: CotacaoDemo[] = [
  { id: 'cot-demo-1', requisicaoId: 'req-demo-4', fornecedorId: 'fornecedor-demo-1', prazoEntregaDias: 7, validade: dia(10), observacao: 'Frete incluso.', situacao: 'pendente', registradaEm: iso(2), editadaEm: null, valores: { 'req-item-4-item-demo-luva': 42 }, anexos: [{ id: 'anx-demo-1', nome: 'proposta-medpecas.pdf', aposAprovacao: false, adicionadoEm: iso(2) }] },
  { id: 'cot-demo-2', requisicaoId: 'req-demo-4', fornecedorId: 'fornecedor-demo-2', prazoEntregaDias: 3, validade: dia(-1), observacao: null, situacao: 'pendente', registradaEm: iso(2), editadaEm: null, valores: { 'req-item-4-item-demo-luva': 45.5 }, anexos: [] },
]
const historico: HistoricoDemo[] = [
  { cotacaoId: 'cot-demo-2', requisicaoId: 'req-demo-4', campo: 'registrada', valorAntigo: null, valorNovo: null, alteradoPor: 'user-demo-1', alteradoEm: iso(2) },
  { cotacaoId: 'cot-demo-1', requisicaoId: 'req-demo-4', campo: 'registrada', valorAntigo: null, valorNovo: null, alteradoPor: 'user-demo-1', alteradoEm: iso(2) },
]
const justificativas: Record<string, string> = {}
const vencedoras: Record<string, string> = {}
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`
const dois = (n: number) => Math.round(n * 100) / 100

function comparativo(req: Rec): Rec {
  const itens = req.itens as Rec[]
  const doReq = cotacoes.filter((c) => c.requisicaoId === req.id).sort((a, b) => a.registradaEm.localeCompare(b.registradaEm))
  const totalDe = (c: CotacaoDemo) => dois(itens.reduce((s, i) => s + (c.valores[String(i.id)] ?? 0) * Number(i.quantidadePedida), 0))
  const totais = doReq.map(totalDe)
  const prazos = doReq.map((c) => c.prazoEntregaDias).filter((p): p is number => p !== null)
  const varias = doReq.length >= 2
  const menorTotal = totais.length ? Math.min(...totais) : null
  const menorPrazo = prazos.length ? Math.min(...prazos) : null
  const hoje = new Date().toISOString().slice(0, 10)
  const lista = doReq.map((c, idx) => {
    const dados = itens.map((i) => {
      const v = c.valores[String(i.id)] ?? null
      const todos = doReq.map((o) => o.valores[String(i.id)]).filter((x): x is number => x !== undefined)
      const item = dadosDoItemDemo(i.itemId)
      return { requisicaoItemId: i.id, itemId: i.itemId, nome: item?.nome ?? 'Item', unidade: item?.unidade ?? '', quantidade: i.quantidadePedida, valorUnitario: v, valorTotal: v === null ? null : dois(v * Number(i.quantidadePedida)), menorPreco: varias && v !== null && v === Math.min(...todos) }
    })
    return { id: c.id, fornecedorId: c.fornecedorId, fornecedorNome: nomeFornecedorDemo(c.fornecedorId) ?? 'Fornecedor', prazoEntregaDias: c.prazoEntregaDias, validade: c.validade, observacao: c.observacao, situacao: c.situacao, registradaEm: c.registradaEm, editadaEm: c.editadaEm, total: totais[idx], menorPreco: varias && totais[idx] === menorTotal, menorPrazo: varias && c.prazoEntregaDias !== null && c.prazoEntregaDias === menorPrazo, vencida: c.validade !== null && c.validade < hoje, vencedora: vencedoras[String(req.id)] === c.id, itens: dados, anexos: c.anexos.map((a) => ({ ...a, url: `https://demo.invalid/${a.nome}`, adicionadoPor: null })) }
  })
  const aprovada = !['em_cotacao', 'aguardando_aprovacao', 'rascunho'].includes(String(req.situacao))
  return { requisicaoId: req.id, situacaoRequisicao: req.situacao, cotacoes: lista, menorTotal, menorPrazoDias: menorPrazo, valoresTravados: aprovada, cotacaoVencedoraId: vencedoras[String(req.id)] ?? null, justificativaEscolha: justificativas[String(req.id)] ?? null }
}

function valoresDoCorpo(req: Rec, body: Rec): Record<string, number> {
  const pedidos = Array.isArray(body.valores) ? (body.valores as Rec[]) : []
  const mapa: Record<string, number> = {}
  for (const p of pedidos) if (p.valorUnitario !== null && p.valorUnitario !== undefined && Number(p.valorUnitario) >= 0) mapa[String(p.requisicaoItemId)] = Number(p.valorUnitario)
  if (!(req.itens as Rec[]).every((i) => mapa[String(i.id)] !== undefined)) throw problem(400, 'ITENS_INCOMPLETOS')
  return mapa
}

export function handleCotacoes(method: string, path: string, body: Rec): unknown {
  if (path === '/compras/cotacoes/upload-url' && method === 'post') return { url: 'demo://cotacoes', chave: `demo/cotacoes-compra/${body.nomeArquivo ?? 'cotacao'}`, expiraEm: new Date().toISOString() }
  const m = path.match(/^\/compras\/requisicoes\/([^/]+)\/(iniciar-cotacao|aprovar|cotacoes(?:\/historico|\/([^/]+)(?:\/anexos)?)?)$/)
  if (!m) return undefined
  const admin = getAuthState().user?.roles.includes('admin_cliente') ?? false
  const req = requisicaoDemo(m[1])
  if (!req) return undefined
  const sub = m[2]
  if (sub === 'aprovar' && !body.cotacaoId) return undefined
  if (!admin) throw problem(403, 'ACESSO_NEGADO')
  const autor = getAuthState().user?.id ?? null
  if (sub === 'iniciar-cotacao') {
    if (req.situacao !== 'aguardando_aprovacao') throw problem(409, 'TRANSICAO_INVALIDA')
    mudarSituacaoDemo(req, 'em_cotacao')
    return visaoRequisicaoDemo(req)
  }
  if (sub === 'aprovar') {
    if (req.situacao !== 'em_cotacao') throw problem(409, 'TRANSICAO_INVALIDA')
    const doReq = comparativo(req).cotacoes as Rec[]
    const escolhida = doReq.find((c) => c.id === body.cotacaoId)
    if (!escolhida) throw problem(404, 'NAO_ENCONTRADO')
    const justificativa = String(body.justificativa ?? '').trim()
    if (!escolhida.menorPreco && doReq.length > 1 && !justificativa) throw problem(400, 'JUSTIFICATIVA_OBRIGATORIA')
    for (const c of cotacoes.filter((x) => x.requisicaoId === req.id)) c.situacao = c.id === escolhida.id ? 'escolhida' : 'descartada'
    vencedoras[String(req.id)] = String(escolhida.id)
    if (!escolhida.menorPreco && doReq.length > 1) justificativas[String(req.id)] = justificativa
    req.aprovadaEm = new Date().toISOString()
    req.aprovadaPor = autor
    mudarSituacaoDemo(req, 'aprovada')
    return visaoRequisicaoDemo(req)
  }
  if (sub === 'cotacoes/historico') return historico.filter((h) => h.requisicaoId === req.id).sort((a, b) => b.alteradoEm.localeCompare(a.alteradoEm)).map((h) => ({ cotacaoId: h.cotacaoId, campo: h.campo, valorAntigo: h.valorAntigo, valorNovo: h.valorNovo, alteradoPor: h.alteradoPor, alteradoEm: h.alteradoEm }))
  const log = (cotacaoId: string, campo: string, antigo: string | null, novo: string | null) => historico.push({ cotacaoId, requisicaoId: String(req.id), campo, valorAntigo: antigo, valorNovo: novo, alteradoPor: autor, alteradoEm: new Date().toISOString() })
  if (sub === 'cotacoes') {
    if (method === 'get') return comparativo(req)
    if (req.situacao !== 'em_cotacao') throw problem(409, 'REQUISICAO_FORA_DE_COTACAO')
    const fornecedorId = String(body.fornecedorId ?? '')
    if (!fornecedorId) throw problem(400, 'FORNECEDOR_OBRIGATORIO')
    if (cotacoes.some((c) => c.requisicaoId === req.id && c.fornecedorId === fornecedorId)) throw problem(409, 'COTACAO_DUPLICADA')
    const nova: CotacaoDemo = { id: uid('cot'), requisicaoId: String(req.id), fornecedorId, prazoEntregaDias: body.prazoEntregaDias === null || body.prazoEntregaDias === undefined ? null : Number(body.prazoEntregaDias), validade: (body.validade as string) || null, observacao: (body.observacao as string) || null, situacao: 'pendente', registradaEm: new Date().toISOString(), editadaEm: null, valores: valoresDoCorpo(req, body), anexos: body.anexoChave ? [{ id: uid('anx'), nome: String(body.anexoNome ?? 'anexo.pdf'), aposAprovacao: false, adicionadoEm: new Date().toISOString() }] : [] }
    cotacoes.push(nova)
    log(nova.id, 'registrada', null, null)
    return comparativo(req)
  }
  const cotacao = cotacoes.find((c) => c.id === m[3] && c.requisicaoId === req.id)
  if (!cotacao) throw problem(404, 'NAO_ENCONTRADO')
  if (path.endsWith('/anexos')) {
    cotacao.anexos.push({ id: uid('anx'), nome: String(body.nome ?? 'anexo.pdf'), aposAprovacao: req.situacao !== 'em_cotacao', adicionadoEm: new Date().toISOString() })
    log(cotacao.id, 'anexo', null, String(body.nome ?? ''))
    return comparativo(req)
  }
  if (req.situacao !== 'em_cotacao') throw problem(409, 'COTACAO_TRAVADA')
  const novosValores = valoresDoCorpo(req, body)
  for (const i of req.itens as Rec[]) {
    const antigo = cotacao.valores[String(i.id)]
    if (antigo !== novosValores[String(i.id)]) log(cotacao.id, `valorUnitario: ${dadosDoItemDemo(i.itemId)?.nome ?? 'Item'}`, String(antigo), String(novosValores[String(i.id)]))
  }
  if (cotacao.prazoEntregaDias !== (body.prazoEntregaDias ?? null)) log(cotacao.id, 'prazoEntregaDias', String(cotacao.prazoEntregaDias ?? ''), String(body.prazoEntregaDias ?? ''))
  cotacao.valores = novosValores
  cotacao.prazoEntregaDias = body.prazoEntregaDias === null || body.prazoEntregaDias === undefined ? null : Number(body.prazoEntregaDias)
  cotacao.validade = (body.validade as string) || null
  cotacao.observacao = (body.observacao as string) || null
  cotacao.editadaEm = new Date().toISOString()
  return comparativo(req)
}
