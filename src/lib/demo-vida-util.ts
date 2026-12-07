import { getAuthState } from '@/features/auth/session'

/**
 * Modo demonstração da Story 32.7: referências de vida útil por marca e modelo, marca e categoria ou categoria, e a
 * resolução da vida útil dos equipamentos da demo. Estado só em memória, como o resto da demo.
 */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const iso = (hoursAgo = 0) => new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString()
let seq = 0
const id = () => `vida-util-demo-${++seq}`

const FONTES = ['manual', 'fim_suporte_fabricante', 'referencia_hospitalar', 'receita_federal', 'ajuste_cliente']
const categorias: Record<string, string> = { 'category-demo-1': 'Monitor Multiparamétrico', 'category-demo-2': 'Ventilador Pulmonar', 'category-demo-3': 'Desfibrilador' }
/** Marca, modelo e categoria dos equipamentos da demo (os mesmos de demo-api). */
const equipamentos: Record<string, { marca: string; modelo: string; categoriaId: string | null }> = {
  'equipment-demo-1': { marca: 'MedTech', modelo: 'MX-500', categoriaId: 'category-demo-1' },
  'equipment-demo-2': { marca: 'MedTech', modelo: 'Vento 4', categoriaId: 'category-demo-2' },
  'equipment-demo-3': { marca: 'CardioCare', modelo: 'Heart 2', categoriaId: null },
}

export const chave = (texto: unknown) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const limpo = (v: unknown) => { const t = String(v ?? '').trim().replace(/\s+/g, ' '); return t || null }

function nova(nivel: string, marca: string | null, modelo: string | null, categoriaId: string | null, anos: number, fonte: string, observacao: string | null, horas: number): Rec {
  return { id: id(), nivel, marca, modelo, categoriaId, categoriaNome: categoriaId ? categorias[categoriaId] ?? null : null, anos, fonte, observacao, ativo: true, criadoEm: iso(horas), atualizadoEm: iso(horas) }
}

const referencias: Rec[] = [
  nova('marca_modelo', 'MedTech', 'MX-500', null, 12, 'fim_suporte_fabricante', 'Fim de suporte anunciado pelo fabricante', 240),
  nova('categoria', null, null, 'category-demo-2', 15, 'receita_federal', null, 200),
  nova('marca_categoria', 'CardioCare', null, 'category-demo-3', 8, 'referencia_hospitalar', 'Padrão do hospital para desfibriladores', 120),
]
const historicos: Record<string, Rec[]> = {}
const registrar = (ref: Rec, campo: string, antigo: unknown, novo: unknown) => {
  const a = antigo === null || antigo === undefined || antigo === '' ? null : String(antigo)
  const n = novo === null || novo === undefined || novo === '' ? null : String(novo)
  if (a === n) return
  historicos[String(ref.id)] = [...(historicos[String(ref.id)] ?? []), { campo, valorAntigo: a, valorNovo: n, alteradoPor: getAuthState().user?.id ?? null, alteradoEm: iso() }]
}

const exigirAdmin = () => { if (!(getAuthState().user?.roles ?? []).includes('admin_cliente')) throw problem(403, 'ACESSO_NEGADO') }

function chaveDe(body: Rec) {
  const marca = limpo(body.marca)
  const modelo = limpo(body.modelo)
  const categoriaId = body.categoriaId ? String(body.categoriaId) : null
  if (!marca && modelo) throw problem(400, 'REFERENCIA_INVALIDA')
  if (marca && modelo) { if (categoriaId) throw problem(400, 'REFERENCIA_INVALIDA'); return { nivel: 'marca_modelo', marca, modelo, categoriaId: null } }
  if (marca) { if (!categoriaId) throw problem(400, 'REFERENCIA_INVALIDA'); if (!categorias[categoriaId]) throw problem(400, 'CATEGORIA_INVALIDA'); return { nivel: 'marca_categoria', marca, modelo: null, categoriaId } }
  if (!categoriaId) throw problem(400, 'REFERENCIA_INVALIDA')
  if (!categorias[categoriaId]) throw problem(400, 'CATEGORIA_INVALIDA')
  return { nivel: 'categoria', marca: null, modelo: null, categoriaId }
}
const mesmaChave = (r: Rec, c: ReturnType<typeof chaveDe>) => r.nivel === c.nivel && chave(r.marca) === chave(c.marca) && chave(r.modelo) === chave(c.modelo) && (r.categoriaId ?? null) === c.categoriaId
const validarAnos = (v: unknown) => { const n = Number(v); if (v === null || v === undefined || !Number.isInteger(n) || n < 1 || n > 50) throw problem(400, 'VIDA_UTIL_INVALIDA'); return n }
const validarFonte = (v: unknown) => { const f = limpo(v) ?? 'manual'; if (!FONTES.includes(f)) throw problem(400, 'FONTE_INVALIDA'); return f }

function criar(body: Rec) {
  const c = chaveDe(body)
  const anos = validarAnos(body.anos)
  const fonte = validarFonte(body.fonte)
  if (referencias.some((r) => mesmaChave(r, c))) throw problem(409, 'REFERENCIA_DUPLICADA')
  const ref = nova(c.nivel, c.marca, c.modelo, c.categoriaId, anos, fonte, limpo(body.observacao), 0)
  referencias.push(ref)
  registrar(ref, 'anos', null, anos)
  registrar(ref, 'fonte', null, fonte)
  registrar(ref, 'observacao', null, ref.observacao)
  return ref
}

function atualizar(ref: Rec, anos: number, fonte: string, observacao: string | null, ativo: boolean) {
  registrar(ref, 'anos', ref.anos, anos)
  registrar(ref, 'fonte', ref.fonte, fonte)
  registrar(ref, 'observacao', ref.observacao, observacao)
  registrar(ref, 'ativo', ref.ativo, ativo)
  Object.assign(ref, { anos, fonte, observacao, ativo, atualizadoEm: iso() })
}

const ordem = (r: Rec) => ['marca_modelo', 'marca_categoria', 'categoria'].indexOf(String(r.nivel))

/** A vida útil da referência mais específica ativa para o equipamento (nulo = nenhuma serve; vale o padrão). */
export function vidaUtilDaReferencia(equipamentoId: string) {
  const e = equipamentos[equipamentoId]
  if (!e) return null
  const achada = referencias.filter((r) => r.ativo).filter((r) =>
    (r.nivel === 'marca_modelo' && chave(r.marca) === chave(e.marca) && chave(r.modelo) === chave(e.modelo))
    || (r.nivel === 'marca_categoria' && chave(r.marca) === chave(e.marca) && r.categoriaId === e.categoriaId)
    || (r.nivel === 'categoria' && r.categoriaId === e.categoriaId)).sort((a, b) => ordem(a) - ordem(b))[0]
  if (!achada) return null
  const nome = achada.categoriaNome as string | null
  const referencia = achada.nivel === 'marca_modelo' ? `${achada.marca} ${achada.modelo}` : achada.nivel === 'marca_categoria' ? `${achada.marca} em ${nome}` : `Categoria ${nome}`
  return { anos: Number(achada.anos), origem: String(achada.nivel), fonte: String(achada.fonte), referencia }
}

export function handleVidaUtil(method: string, path: string, body: Rec, params?: Record<string, unknown>): unknown {
  if (!path.startsWith('/vida-util-referencias')) return undefined
  exigirAdmin()
  if (path === '/vida-util-referencias') {
    if (method === 'post') return criar(body)
    if (method !== 'get') return undefined
    const q = chave(params?.q)
    if (params?.nivel && !['marca_modelo', 'marca_categoria', 'categoria'].includes(String(params.nivel))) throw problem(400, 'NIVEL_INVALIDO')
    return referencias
      .filter((r) => (!params?.nivel || r.nivel === params.nivel) && (params?.ativo === undefined || r.ativo === params.ativo)
        && (!q || chave(r.marca).includes(q) || chave(r.modelo).includes(q) || chave(r.categoriaNome).includes(q)))
      .sort((a, b) => ordem(a) - ordem(b) || chave(a.marca).localeCompare(chave(b.marca)) || chave(a.modelo).localeCompare(chave(b.modelo)))
  }
  if (path === '/vida-util-referencias/lote' && method === 'post') {
    const linhas = (body.linhas as Rec[] | undefined) ?? []
    if (linhas.length === 0) throw problem(400, 'LOTE_VAZIO')
    if (linhas.length > 500) throw problem(400, 'LOTE_GRANDE_DEMAIS')
    let criadas = 0
    let atualizadas = 0
    const erros: { linha: number; codigo: string; mensagem: string }[] = []
    linhas.forEach((l, i) => {
      try {
        const c = chaveDe(l)
        const anos = validarAnos(l.anos)
        const fonte = validarFonte(l.fonte)
        const existente = referencias.find((r) => mesmaChave(r, c))
        if (existente) { atualizar(existente, anos, fonte, limpo(l.observacao), true); atualizadas++ } else { criar(l); criadas++ }
      } catch (e) {
        const codigo = (e as { response?: { data?: { code?: string } } }).response?.data?.code ?? 'REQUISICAO_INVALIDA'
        erros.push({ linha: i + 1, codigo, mensagem: codigo })
      }
    })
    return { criadas, atualizadas, erros }
  }
  const um = path.match(/^\/vida-util-referencias\/([^/]+)(\/historico|\/desativar|\/reativar)?$/)
  if (!um) return undefined
  const ref = referencias.find((r) => r.id === um[1])
  if (!ref) throw problem(404, 'NAO_ENCONTRADO')
  if (um[2] === '/historico' && method === 'get') return historicos[String(ref.id)] ?? []
  if ((um[2] === '/desativar' || um[2] === '/reativar') && method === 'post') { atualizar(ref, Number(ref.anos), String(ref.fonte), (ref.observacao as string | null) ?? null, um[2] === '/reativar'); return ref }
  if (!um[2] && method === 'get') return ref
  if (!um[2] && method === 'put') { atualizar(ref, validarAnos(body.anos), validarFonte(body.fonte), limpo(body.observacao), Boolean(ref.ativo)); return ref }
  return undefined
}
