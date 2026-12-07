import { getAuthState } from '@/features/auth/session'
import { vidaUtilDaReferencia } from '@/lib/demo-vida-util'
import { atenderPelaNotaDemo } from '@/lib/demo-requisicoes'

/**
 * Modo demonstração do Épico K (Epics 28 e 32): orçamentos do chamado/OT. Estado só em memória, como o resto da demo.
 */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const id = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const iso = (hoursAgo = 0) => new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString()
const day = (daysAhead: number) => new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 10)

const papeis = () => getAuthState().user?.roles ?? []
const veValor = () => papeis().some((role) => role === 'admin_cliente' || role === 'interno_hospital')

const orcamentos: Rec[] = [
  { id: 'orcamento-demo-1', equipamentoId: 'equipment-demo-1', hospitalId: 'hospital-demo-1', chamadoId: 'ticket-demo-3', ordemTrabalhoId: null, tipo: 'servico_externo', fornecedor: 'Biotec Assistência', descricao: 'Troca do sensor de SpO2 e calibração em bancada.', valor: 1850, validade: day(10), situacao: 'pendente', anexoNome: 'orcamento-biotec.pdf', anexoChave: 'demo/orcamentos/biotec.pdf', registradoPor: 'user-demo-2', registradoEm: iso(30), decididoPor: null, decididoEm: null, decisaoOrigem: null, motivo: null, assinanteNome: null, assinanteCargo: null },
  { id: 'orcamento-demo-2', equipamentoId: 'equipment-demo-1', hospitalId: 'hospital-demo-1', chamadoId: 'ticket-demo-3', ordemTrabalhoId: null, tipo: 'servico_externo', fornecedor: 'MedServ', descricao: 'Reparo da placa de aquisição.', valor: 3200, validade: day(-2), situacao: 'reprovado', anexoNome: null, anexoChave: null, registradoPor: 'user-demo-2', registradoEm: iso(52), decididoPor: 'user-demo-1', decididoEm: iso(40), decisaoOrigem: 'sistema', motivo: 'Valor acima do orçado para o trimestre.', assinanteNome: 'Marta Ribeiro', assinanteCargo: 'Coordenadora de enfermagem' },
  { id: 'orcamento-demo-3', equipamentoId: 'equipment-demo-2', hospitalId: 'hospital-demo-1', chamadoId: null, ordemTrabalhoId: 'order-demo-2', tipo: 'peca', fornecedor: 'Respira Peças', descricao: 'Válvula exalatória (2 unidades).', valor: 640.5, validade: day(20), situacao: 'aprovado', anexoNome: 'cotacao-valvula.pdf', anexoChave: 'demo/orcamentos/valvula.pdf', registradoPor: 'user-demo-2', registradoEm: iso(20), decididoPor: 'user-demo-1', decididoEm: iso(18), decisaoOrigem: 'externa', motivo: null, assinanteNome: null, assinanteCargo: null },
]
const eventos: Record<string, Rec[]> = {
  'orcamento-demo-1': [{ de: null, para: 'pendente', atorId: 'user-demo-2', motivo: null, ocorridoEm: iso(30) }],
  'orcamento-demo-2': [{ de: null, para: 'pendente', atorId: 'user-demo-2', motivo: null, ocorridoEm: iso(52) }, { de: 'pendente', para: 'reprovado', atorId: 'user-demo-1', motivo: 'Valor acima do orçado para o trimestre.', ocorridoEm: iso(40) }],
  'orcamento-demo-3': [{ de: null, para: 'pendente', atorId: 'user-demo-2', motivo: null, ocorridoEm: iso(20) }, { de: 'pendente', para: 'aprovado', atorId: 'user-demo-1', motivo: null, ocorridoEm: iso(18) }],
}
/** Segundos já pausados por aguardando_orcamento em cada chamado (o chamado 3 ficou 22 h parado antes). */
const pausado: Record<string, number> = { 'ticket-demo-3': 22 * 3600 }

/** Chamados da demo com orçamento pendente (selo na lista). */
/** Orçamento da demo por id (o selo de serviço coberto por contrato, Story 38.3, consulta). */
export const orcamentoDemoPorId = (id: string) => orcamentos.find((o) => o.id === id)
export const chamadoAguardaOrcamento = (chamadoId: string) => orcamentos.some((o) => o.chamadoId === chamadoId && o.situacao === 'pendente')

const url = (chave: unknown) => (typeof chave === 'string' && chave ? `data:text/plain,${encodeURIComponent('Arquivo de demonstração')}` : null)
// Ajuste do Épico K (V113): vários anexos por orçamento; o primeiro também sai em anexoNome/anexoUrl.
const anexosOrc: Record<string, Rec[]> = {
  'orcamento-demo-1': [{ id: 'anexo-orc-1', categoria: 'cotacao', nome: 'orcamento-biotec.pdf', chave: 'demo/orcamentos/biotec.pdf', adicionadoPor: 'user-demo-2', adicionadoPorNome: 'Rafael Costa', adicionadoEm: iso(30), aposDecisao: false }],
  'orcamento-demo-3': [{ id: 'anexo-orc-3', categoria: 'cotacao', nome: 'cotacao-valvula.pdf', chave: 'demo/orcamentos/valvula.pdf', adicionadoPor: 'user-demo-2', adicionadoPorNome: 'Rafael Costa', adicionadoEm: iso(20), aposDecisao: false }],
}
const anexoView = ({ chave, ...a }: Rec) => ({ ...a, url: url(chave) })
function view(o: Rec, comUrls: boolean) {
  const { anexoChave, evidenciaChave, assinaturaChave, ...rest } = o
  const anexos = anexosOrc[String(o.id)] ?? []
  return { ...rest, valor: veValor() ? o.valor : null, anexoNome: anexos[0]?.nome ?? o.anexoNome ?? null, anexoUrl: comUrls ? url(anexos[0]?.chave ?? anexoChave) : null, evidenciaUrl: comUrls ? url(evidenciaChave) : null, assinaturaUrl: comUrls ? url(assinaturaChave) : null, anexos: comUrls ? anexos.map(anexoView) : null, qtdAnexos: anexos.length, editadoEm: o.editadoEm ?? null }
}
const texto = (value: unknown, code: string) => { const t = typeof value === 'string' ? value.trim() : ''; if (!t) throw problem(400, code); return t }

export function handleOrcamentos(method: string, path: string, body: Rec, params?: Record<string, unknown>): unknown {
  const doChamado = path.match(/^\/chamados\/([^/]+)\/orcamentos$/)
  if (doChamado && method === 'get') {
    const lista = orcamentos.filter((o) => o.chamadoId === doChamado[1]).sort((a, b) => String(b.registradoEm).localeCompare(String(a.registradoEm)))
    return { aguardandoAprovacao: lista.some((o) => o.situacao === 'pendente'), segundosPausado: pausado[doChamado[1]] ?? 0, orcamentos: lista.map((o) => view(o, false)) }
  }
  if (path === '/orcamentos/upload-url' && method === 'post') return { url: 'demo://orcamentos', chave: `demo/orcamentos/${id('arquivo')}-${String(body.nomeArquivo ?? 'arquivo')}`, expiraEm: iso() }
  if (path === '/orcamentos' && method === 'get') {
    return orcamentos.filter((o) => (!params?.chamadoId || o.chamadoId === params.chamadoId) && (!params?.ordemTrabalhoId || o.ordemTrabalhoId === params.ordemTrabalhoId)
      && (!params?.equipamentoId || o.equipamentoId === params.equipamentoId) && (!params?.situacao || o.situacao === params.situacao))
      .sort((a, b) => String(b.registradoEm).localeCompare(String(a.registradoEm))).map((o) => view(o, false))
  }
  if (path === '/orcamentos' && method === 'post') {
    if (Boolean(body.chamadoId) === Boolean(body.ordemTrabalhoId)) throw problem(400, 'ALVO_INVALIDO')
    const novo: Rec = {
      id: id('orcamento-demo'), equipamentoId: 'equipment-demo-1', hospitalId: 'hospital-demo-1', chamadoId: body.chamadoId ?? null, ordemTrabalhoId: body.ordemTrabalhoId ?? null,
      tipo: body.tipo ?? 'servico_externo', fornecedor: texto(body.fornecedor, 'FORNECEDOR_OBRIGATORIO'), descricao: texto(body.descricao, 'DESCRICAO_OBRIGATORIA'), valor: Number(body.valor), validade: texto(body.validade, 'VALIDADE_OBRIGATORIA'),
      situacao: 'pendente', anexoNome: body.anexoNome ?? null, anexoChave: body.anexoChave ?? null, registradoPor: getAuthState().user?.id ?? null, registradoEm: iso(), decididoPor: null, decididoEm: null, decisaoOrigem: null, motivo: null, assinanteNome: null, assinanteCargo: null,
    }
    orcamentos.push(novo)
    eventos[String(novo.id)] = [{ tipo: 'situacao', de: null, para: 'pendente', atorId: novo.registradoPor, motivo: null, ocorridoEm: novo.registradoEm }]
    if (body.anexoChave) anexosOrc[String(novo.id)] = [{ id: id('anexo-orc'), categoria: 'cotacao', nome: body.anexoNome ?? 'anexo', chave: body.anexoChave, adicionadoPor: novo.registradoPor, adicionadoPorNome: getAuthState().user?.name ?? null, adicionadoEm: iso(), aposDecisao: false }]
    return view(novo, true)
  }
  const anexo = path.match(/^\/orcamentos\/([^/]+)\/anexos(?:\/([^/]+))?$/)
  if (anexo) {
    const o = orcamentos.find((item) => item.id === anexo[1])
    if (!o) throw problem(404, 'NAO_ENCONTRADO')
    const lista = anexosOrc[String(o.id)] ?? []
    if (method === 'get') return lista.map(anexoView)
    if (method === 'post') {
      const novo = { id: id('anexo-orc'), categoria: body.categoria ?? 'outro', nome: String(body.nome ?? 'anexo'), chave: body.chave, adicionadoPor: getAuthState().user?.id ?? null, adicionadoPorNome: getAuthState().user?.name ?? null, adicionadoEm: iso(), aposDecisao: o.situacao !== 'pendente' }
      anexosOrc[String(o.id)] = [...lista, novo]
      eventos[String(o.id)]?.push({ tipo: 'anexo_adicionado', anexoId: novo.id, anexoNome: novo.nome, atorId: novo.adicionadoPor, ocorridoEm: iso() })
      return anexoView(novo)
    }
    if (method === 'delete' && anexo[2]) {
      if (o.situacao !== 'pendente') throw problem(409, 'ORCAMENTO_JA_DECIDIDO')
      const alvo = lista.find((a) => a.id === anexo[2])
      anexosOrc[String(o.id)] = lista.filter((a) => a.id !== anexo[2])
      eventos[String(o.id)]?.push({ tipo: 'anexo_removido', anexoId: anexo[2], anexoNome: alvo?.nome ?? null, atorId: getAuthState().user?.id ?? null, ocorridoEm: iso() })
      return null
    }
  }
  const um = path.match(/^\/orcamentos\/([^/]+)(\/historico|\/aprovar|\/reprovar|\/cancelar)?$/)
  if (!um) return undefined
  const o = orcamentos.find((item) => item.id === um[1])
  if (!o) throw problem(404, 'NAO_ENCONTRADO')
  if (!um[2] && method === 'get') return view(o, true)
  if (!um[2] && method === 'put') {
    if (o.situacao !== 'pendente') throw problem(409, 'ORCAMENTO_JA_DECIDIDO')
    const campos = ['tipo', 'fornecedor', 'descricao', 'validade', ...(veValor() ? ['valor'] : [])]
    const alteracoes = campos.filter((c) => body[c] !== undefined && body[c] !== null && body[c] !== o[c]).map((c) => ({ campo: c, antes: o[c] === null || o[c] === undefined ? null : String(o[c]), depois: String(body[c]) }))
    if (alteracoes.length) {
      for (const a of alteracoes) o[a.campo] = body[a.campo]
      o.editadoEm = iso()
      eventos[String(o.id)]?.push({ tipo: 'edicao', alteracoes: veValor() ? alteracoes : alteracoes.filter((a) => a.campo !== 'valor'), atorId: getAuthState().user?.id ?? null, ocorridoEm: iso() })
    }
    return view(o, true)
  }
  // #314: atorNome (nulo = sistema)
  if (um[2] === '/historico' && method === 'get') return (eventos[String(o.id)] ?? []).map((e) => ({ ...e, atorNome: e.atorNome ?? (e.atorId === 'user-demo-2' ? 'Rafael Costa' : e.atorId === 'user-demo-1' ? 'Marta Ribeiro' : e.atorId ? getAuthState().user?.name ?? null : null) }))
  if (method !== 'post') return undefined
  if (o.situacao !== 'pendente') throw problem(409, 'ORCAMENTO_JA_DECIDIDO')
  const ator = getAuthState().user?.id ?? null
  if (um[2] === '/cancelar') {
    const motivo = texto(body.motivo, 'MOTIVO_OBRIGATORIO')
    Object.assign(o, { situacao: 'cancelado', motivo })
    eventos[String(o.id)]?.push({ de: 'pendente', para: 'cancelado', atorId: ator, motivo, ocorridoEm: iso() })
    return view(o, true)
  }
  const aprovar = um[2] === '/aprovar'
  const interno = papeis().includes('interno_hospital') && !papeis().includes('admin_cliente')
  if (!aprovar && !(typeof body.motivo === 'string' && body.motivo.trim())) throw problem(400, 'MOTIVO_OBRIGATORIO')
  if (interno && (!body.assinaturaChave || !body.assinanteNome)) throw problem(400, 'ASSINATURA_OBRIGATORIA')
  if (!interno && !body.evidenciaChave) throw problem(400, 'EVIDENCIA_OBRIGATORIA')
  const mesmoAlvo = (item: Rec) => (o.chamadoId ? item.chamadoId === o.chamadoId : item.ordemTrabalhoId === o.ordemTrabalhoId)
  if (aprovar && orcamentos.some((item) => item !== o && mesmoAlvo(item) && item.situacao === 'aprovado')) throw problem(409, 'ORCAMENTO_JA_APROVADO')
  Object.assign(o, {
    situacao: aprovar ? 'aprovado' : 'reprovado', motivo: typeof body.motivo === 'string' && body.motivo.trim() ? body.motivo.trim() : null, decididoPor: ator, decididoEm: iso(), decisaoOrigem: interno ? 'sistema' : 'externa',
    evidenciaChave: body.evidenciaChave ?? null, assinaturaChave: body.assinaturaChave ?? null, assinanteNome: body.assinanteNome ?? null, assinanteCargo: body.assinanteCargo ?? null,
  })
  eventos[String(o.id)]?.push({ de: 'pendente', para: o.situacao, atorId: ator, motivo: o.motivo, ocorridoEm: iso() })
  return view(o, true)
}

// ---- Epic 32: aquisição, lançamentos, notas fiscais e configuração ----------------------------------------------------

const VIDA_UTIL_PADRAO = 10
const DEMO_FILE = `data:text/plain,${encodeURIComponent('Arquivo de demonstração')}`
const aquisicoes: Record<string, Rec> = {
  'equipment-demo-1': { valorAquisicao: 85000, dataAquisicao: '2021-03-15', fornecedor: 'Philips Medical', vidaUtilInformadaAnos: 8, notaFiscalId: null, atualizadoEm: iso(400), atualizadoPor: 'user-demo-1' },
  'equipment-demo-2': { valorAquisicao: 120000, dataAquisicao: '2014-06-01', fornecedor: 'Dräger', vidaUtilInformadaAnos: null, notaFiscalId: null, atualizadoEm: iso(800), atualizadoPor: 'user-demo-1' },
}
const historicos: Record<string, Rec[]> = {
  'aquisicao:equipment-demo-1': [{ campo: 'vidaUtilAnos', valorAntigo: null, valorNovo: '8', motivo: null, alteradoPor: 'user-demo-1', alteradoEm: iso(400) }],
  'lancamento:custo-demo-2': [{ campo: 'valor', valorAntigo: '400.00', valorNovo: '450.00', motivo: null, alteradoPor: 'user-demo-1', alteradoEm: iso(60) }],
}
const lancamentoBase = { hospitalId: 'hospital-demo-1', setorId: null, fornecedor: null, ordemTrabalhoId: null, chamadoId: null, origemId: null, itemEstoqueId: null, quantidade: null, notaFiscalId: null, cancelado: false, canceladoEm: null, motivoCancelamento: null, anexos: [] as Rec[] }
const lancamentos: Rec[] = [
  { ...lancamentoBase, id: 'custo-demo-1', equipamentoId: 'equipment-demo-1', tipo: 'peca', valor: 320, data: day(-20), descricao: 'Sensor de SpO2 (baixa do estoque)', origem: 'baixa_estoque', quantidade: 1, criadoPor: 'user-demo-2', criadoEm: iso(480), atualizadoEm: iso(480), anexos: [] },
  { ...lancamentoBase, id: 'custo-demo-2', equipamentoId: 'equipment-demo-1', tipo: 'mao_de_obra', valor: 450, data: day(-10), fornecedor: 'Biotec Assistência', descricao: 'Calibração em bancada', origem: 'manual', criadoPor: 'user-demo-1', criadoEm: iso(240), atualizadoEm: iso(60), anexos: [{ id: 'anexo-demo-1', nome: 'comprovante-biotec.pdf', url: DEMO_FILE, criadoEm: iso(240) }] },
  { ...lancamentoBase, id: 'custo-demo-3', equipamentoId: 'equipment-demo-1', tipo: 'outro', valor: 90, data: day(-5), descricao: 'Frete duplicado', origem: 'manual', cancelado: true, canceladoEm: iso(100), motivoCancelamento: 'Lançado em dobro.', criadoPor: 'user-demo-1', criadoEm: iso(120), atualizadoEm: iso(100), anexos: [] },
  { ...lancamentoBase, id: 'custo-demo-4', equipamentoId: 'equipment-demo-2', tipo: 'peca', valor: 640.5, data: day(-1), fornecedor: 'Respira Peças', descricao: 'Válvula exalatória (orçamento aprovado)', ordemTrabalhoId: 'order-demo-2', origem: 'orcamento', origemId: 'orcamento-demo-3', criadoPor: null, criadoEm: iso(18), atualizadoEm: iso(18), anexos: [] },
]
let razaoLimite = 0.5
const notas: Rec[] = [
  {
    id: 'nota-demo-1', chaveAcesso: '35261112345678000195550010000012341000012345', cnpjEmitente: '12345678000195', nomeEmitente: 'Respira Peças Ltda', numero: '1234', serie: '1', dataEmissao: day(-3), valorTotal: 1281, xmlChave: 'demo/notas/1234.xml', pdfChave: null, entradaEstoqueEm: null, criadoEm: iso(70),
    itens: [{ indice: 1, codigo: 'VLV-01', descricao: 'Válvula exalatória', quantidade: 2, unidade: 'un', valorUnitario: 320.25, valorTotal: 640.5 }, { indice: 2, codigo: 'FLT-09', descricao: 'Filtro bacteriológico', quantidade: 10, unidade: 'un', valorUnitario: 64.05, valorTotal: 640.5 }],
  },
]
const itemLido = { indice: 1, codigo: 'SNS-SPO2', descricao: 'Sensor de SpO2 adulto', quantidade: 4, unidade: 'un', valorUnitario: 245, valorTotal: 980 }

const anosEntre = (desde: string) => (Date.now() - Date.parse(`${desde}T12:00:00`)) / (365.25 * 86400000)
function aquisicaoView(equipamentoId: string) {
  const a = aquisicoes[equipamentoId] ?? {}
  // Story 32.7: a informada no equipamento vence; senão a referência mais específica; senão o padrão.
  const informada = a.vidaUtilInformadaAnos !== null && a.vidaUtilInformadaAnos !== undefined
  const referencia = informada ? null : vidaUtilDaReferencia(equipamentoId)
  const vida = informada ? Number(a.vidaUtilInformadaAnos) : referencia?.anos ?? VIDA_UTIL_PADRAO
  const valor = typeof a.valorAquisicao === 'number' ? a.valorAquisicao : null
  const data = typeof a.dataAquisicao === 'string' ? a.dataAquisicao : null
  const decorrido = valor !== null && data ? Math.min(100, Math.max(0, (anosEntre(data) / vida) * 100)) : null
  return {
    equipamentoId, valorAquisicao: valor, dataAquisicao: data, fornecedor: a.fornecedor ?? null, vidaUtilInformadaAnos: a.vidaUtilInformadaAnos ?? null, vidaUtilAnos: vida, notaFiscalId: a.notaFiscalId ?? null,
    valorDepreciado: decorrido === null || valor === null ? null : Math.round(valor * decorrido) / 100, vidaUtilDecorridaPercentual: decorrido === null ? null : Math.round(decorrido * 10) / 10,
    vidaUtilEsgotada: decorrido !== null && decorrido >= 100, atualizadoEm: a.atualizadoEm ?? null, atualizadoPor: a.atualizadoPor ?? null,
    vidaUtilOrigem: informada ? 'equipamento' : referencia?.origem ?? 'padrao', vidaUtilFonte: referencia?.fonte ?? null, vidaUtilReferencia: referencia?.referencia ?? null,
  }
}
const textoHistorico = (campo: string, value: unknown) => (value === null || value === undefined || value === '' ? null : typeof value === 'number' && /valor/i.test(campo) ? value.toFixed(2) : String(value))
function anotar(chave: string, campo: string, antigo: unknown, novo: unknown, motivo: string | null = null) {
  const a = textoHistorico(campo, antigo)
  const n = textoHistorico(campo, novo)
  if (a === n) return
  historicos[chave] = [...(historicos[chave] ?? []), { campo, valorAntigo: a, valorNovo: n, motivo, alteradoPor: getAuthState().user?.id ?? null, alteradoEm: iso() }]
}
const ativos = (lista: Rec[]) => lista.filter((l) => !l.cancelado)
const soma = (lista: Rec[]) => Math.round(ativos(lista).reduce((total, l) => total + Number(l.valor), 0) * 100) / 100

/** Indicadores de custo da demo (aditivo em /relatorios/indicadores). */
export function indicadoresCustosDemo() {
  const porEquipamento = new Map<string, number>()
  for (const l of ativos(lancamentos)) porEquipamento.set(String(l.equipamentoId), (porEquipamento.get(String(l.equipamentoId)) ?? 0) + Number(l.valor))
  const nomes: Record<string, [string, string, string]> = { 'equipment-demo-1': ['EQ-1001', 'Monitor multiparamétrico', 'UTI Adulto'], 'equipment-demo-2': ['EQ-1002', 'Ventilador pulmonar', 'Centro Cirúrgico'] }
  const lista = [...porEquipamento.entries()].map(([equipamentoId, valor]) => {
    const aquisicao = aquisicaoView(equipamentoId).valorAquisicao
    return { equipamentoId, codigo: nomes[equipamentoId]?.[0] ?? equipamentoId, nome: nomes[equipamentoId]?.[1] ?? 'Equipamento', setorNome: nomes[equipamentoId]?.[2] ?? null, valor, valorAquisicao: aquisicao, razao: aquisicao ? Math.round((valor / aquisicao) * 1000) / 1000 : null }
  }).sort((a, b) => b.valor - a.valor)
  const custoPeriodo = soma(lancamentos)
  const acima = lista.filter((item) => item.razao !== null && item.razao > razaoLimite)
  return { custoPeriodo, equipamentosComCusto: lista.length, custoMedioPorEquipamento: lista.length ? Math.round((custoPeriodo / lista.length) * 100) / 100 : 0, maisCaros: lista.slice(0, 10), acimaDoLimite: acima.length, acimaDoLimiteLista: acima, razaoLimite }
}

function handleAquisicao(method: string, eq: string, historico: boolean, body: Rec): unknown {
  if (historico) return historicos[`aquisicao:${eq}`] ?? []
  if (method === 'get') return aquisicaoView(eq)
  if (method !== 'put') return undefined
  if (body.vidaUtilAnos !== null && body.vidaUtilAnos !== undefined && (Number(body.vidaUtilAnos) < 1 || Number(body.vidaUtilAnos) > 50)) throw problem(400, 'VIDA_UTIL_INVALIDA')
  const atual = aquisicoes[eq] ?? {}
  anotar(`aquisicao:${eq}`, 'valorAquisicao', atual.valorAquisicao, body.valorAquisicao)
  anotar(`aquisicao:${eq}`, 'dataAquisicao', atual.dataAquisicao, body.dataAquisicao)
  anotar(`aquisicao:${eq}`, 'fornecedor', atual.fornecedor, body.fornecedor)
  anotar(`aquisicao:${eq}`, 'vidaUtilAnos', atual.vidaUtilInformadaAnos, body.vidaUtilAnos)
  aquisicoes[eq] = { ...atual, valorAquisicao: body.valorAquisicao ?? null, dataAquisicao: body.dataAquisicao ?? null, fornecedor: body.fornecedor ?? null, vidaUtilInformadaAnos: body.vidaUtilAnos ?? null, notaFiscalId: body.notaFiscalId ?? null, atualizadoEm: iso(), atualizadoPor: getAuthState().user?.id ?? null }
  return aquisicaoView(eq)
}

function handleLancamento(method: string, l: Rec, acao: string | undefined, body: Rec): unknown {
  if (acao === '/historico') return historicos[`lancamento:${l.id}`] ?? []
  if (acao === '/anexos' && method === 'post') {
    const anexo = { id: id('anexo-demo'), nome: String(body.nome ?? 'anexo'), url: DEMO_FILE, criadoEm: iso() }
    l.anexos = [...(l.anexos as Rec[]), anexo]
    return anexo
  }
  if (method === 'get') return l
  if (l.cancelado) throw problem(409, 'LANCAMENTO_CANCELADO')
  if (acao === '/cancelar' && method === 'post') {
    const motivo = texto(body.motivo, 'MOTIVO_OBRIGATORIO')
    anotar(`lancamento:${l.id}`, 'cancelado', null, 'sim', motivo)
    Object.assign(l, { cancelado: true, canceladoEm: iso(), motivoCancelamento: motivo, atualizadoEm: iso() })
    return l
  }
  if (method === 'put') {
    for (const campo of ['tipo', 'valor', 'data', 'fornecedor', 'descricao']) anotar(`lancamento:${l.id}`, campo, l[campo], body[campo])
    Object.assign(l, body, { atualizadoEm: iso() })
    return l
  }
  return undefined
}

export function handleCustos(method: string, path: string, body: Rec): unknown {
  const aquisicao = path.match(/^\/equipamentos\/([^/]+)\/aquisicao(\/historico)?$/)
  if (aquisicao) return handleAquisicao(method, aquisicao[1], Boolean(aquisicao[2]), body)
  const doEquipamento = path.match(/^\/equipamentos\/([^/]+)\/custos$/)
  if (doEquipamento && method === 'get') {
    const lista = lancamentos.filter((l) => l.equipamentoId === doEquipamento[1])
    return { custoAcumulado: soma(lista), lancamentos: [...lista].sort((a, b) => String(b.data).localeCompare(String(a.data))) }
  }
  if (doEquipamento && method === 'post') {
    if (!body.data) throw problem(400, 'DATA_OBRIGATORIA')
    const novo: Rec = { ...lancamentoBase, id: id('custo-demo'), equipamentoId: doEquipamento[1], origem: 'manual', criadoPor: getAuthState().user?.id ?? null, criadoEm: iso(), atualizadoEm: iso(), anexos: [], ...body }
    lancamentos.push(novo)
    return novo
  }
  if (path === '/custos/anexos/upload-url' && method === 'post') return { url: 'demo://custos', chave: `demo/custos/${id('anexo')}`, expiraEm: iso() }
  if (path === '/custos/configuracao') {
    if (method === 'put') {
      const valor = Number(body.razaoLimite)
      if (!(valor > 0 && valor <= 10)) throw problem(400, 'RAZAO_INVALIDA')
      razaoLimite = valor
    }
    return { razaoLimite }
  }
  const custo = path.match(/^\/custos\/([^/]+)(\/historico|\/cancelar|\/anexos)?$/)
  if (custo) {
    const l = lancamentos.find((item) => item.id === custo[1])
    if (!l) throw problem(404, 'NAO_ENCONTRADO')
    return handleLancamento(method, l, custo[2], body)
  }
  return handleNotas(method, path, body)
}

function notaView(n: Rec, comUrls: boolean) {
  const { xmlChave, pdfChave, ...rest } = n
  return { ...rest, xmlUrl: comUrls ? url(xmlChave) : null, pdfUrl: comUrls ? url(pdfChave) : null }
}

function handleNotas(method: string, path: string, body: Rec): unknown {
  if (path === '/notas-fiscais/upload-url' && method === 'post') return { url: 'demo://notas', chave: `demo/notas/${id('arquivo')}-${String(body.nomeArquivo ?? 'arquivo')}`, expiraEm: iso() }
  if (path === '/notas-fiscais/ler-xml' && method === 'post') {
    if (!body.xmlChave) throw problem(400, 'XML_OBRIGATORIO')
    // A demo "lê" sempre a mesma NF-e de exemplo, com número novo para não duplicar a chave.
    const sufixo = String(Date.now()).slice(-6)
    return { chaveAcesso: `3526119876543200019055001000${sufixo}1000098765`, cnpjEmitente: '98765432000190', nomeEmitente: 'Biotec Assistência Ltda', numero: sufixo, serie: '1', dataEmissao: day(-1), valorTotal: 980, itens: [itemLido] }
  }
  if (path === '/notas-fiscais' && method === 'get') return [...notas].sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))).map((n) => notaView(n, false))
  if (path === '/notas-fiscais' && method === 'post') {
    if (!/^\d{44}$/.test(String(body.chaveAcesso ?? ''))) throw problem(400, 'CHAVE_INVALIDA')
    if (notas.some((n) => n.chaveAcesso === body.chaveAcesso)) throw problem(409, 'NOTA_FISCAL_DUPLICADA')
    const nova: Rec = { id: id('nota-demo'), ...body, itens: body.xmlChave ? [itemLido] : [], entradaEstoqueEm: null, criadoEm: iso() }
    notas.push(nova)
    return notaView(nova, false)
  }
  const nota = path.match(/^\/notas-fiscais\/([^/]+)(\/entrada-estoque(?:\/sugestoes)?)?$/)
  if (!nota) return undefined
  const n = notas.find((item) => item.id === nota[1])
  if (!n) throw problem(404, 'NAO_ENCONTRADO')
  if (!nota[2] && method === 'get') return notaView(n, true)
  if (nota[2] === '/entrada-estoque/sugestoes') return (n.itens as Rec[]).map((i) => ({ ...i, itemSugeridoId: null, itemSugeridoNome: null, motivo: null }))
  if (nota[2] === '/entrada-estoque' && method === 'post') {
    if (n.entradaEstoqueEm) throw problem(409, 'NOTA_JA_DEU_ENTRADA')
    if (!body.localId) throw problem(400, 'LOCAL_OBRIGATORIO')
    const linhas = ((body.itens as Rec[] | undefined) ?? []).filter((l) => !l.ignorar)
    if (!linhas.length) throw problem(400, 'NENHUM_ITEM')
    const lidos = n.itens as Rec[]
    const quantidadeDe = (indice: unknown) => Number(lidos.find((i) => i.indice === indice)?.quantidade ?? 0)
    const conferencia = body.requisicaoId
      ? atenderPelaNotaDemo(String(body.requisicaoId), `${n.numero}/${n.serie}`,
        linhas.filter((l) => l.itemId).map((l) => ({ itemId: String(l.itemId), quantidade: quantidadeDe(l.indice) })),
        linhas.filter((l) => !l.itemId).map((l) => ({ nome: String(l.novoNome ?? 'Item novo'), quantidade: quantidadeDe(l.indice) })))
      : undefined
    n.entradaEstoqueEm = iso()
    return conferencia ? { entradas: linhas.length, conferencia } : { entradas: linhas.length }
  }
  return undefined
}
