import { getAuthState } from '@/features/auth/session'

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
export const chamadoAguardaOrcamento = (chamadoId: string) => orcamentos.some((o) => o.chamadoId === chamadoId && o.situacao === 'pendente')

const url = (chave: unknown) => (typeof chave === 'string' && chave ? `data:text/plain,${encodeURIComponent('Arquivo de demonstração')}` : null)
function view(o: Rec, comUrls: boolean) {
  const { anexoChave, evidenciaChave, assinaturaChave, ...rest } = o
  return { ...rest, valor: veValor() ? o.valor : null, anexoUrl: comUrls ? url(anexoChave) : null, evidenciaUrl: comUrls ? url(evidenciaChave) : null, assinaturaUrl: comUrls ? url(assinaturaChave) : null }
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
    eventos[String(novo.id)] = [{ de: null, para: 'pendente', atorId: novo.registradoPor, motivo: null, ocorridoEm: novo.registradoEm }]
    return view(novo, true)
  }
  const um = path.match(/^\/orcamentos\/([^/]+)(\/historico|\/aprovar|\/reprovar|\/cancelar)?$/)
  if (!um) return undefined
  const o = orcamentos.find((item) => item.id === um[1])
  if (!o) throw problem(404, 'NAO_ENCONTRADO')
  if (!um[2] && method === 'get') return view(o, true)
  if (um[2] === '/historico' && method === 'get') return eventos[String(o.id)] ?? []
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
