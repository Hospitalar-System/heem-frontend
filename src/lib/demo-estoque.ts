import { locaisDoEscopo } from '@/lib/locais-escopo'
/** Modo demonstração: estoque (Epic 30, Stories 30.1 a 30.3). Saldo e localização derivados das movimentações, como no backend. */

type Rec = Record<string, unknown>

const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const id = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString()
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)

const locais: Rec[] = [
  { id: 'local-demo-central', nome: 'Almoxarifado central', tipo: 'almoxarifado', hospitalId: null, setorId: null, paiId: null, ativo: true },
  { id: 'local-demo-prateleira', nome: 'Prateleira A', tipo: 'outro', hospitalId: null, setorId: null, paiId: 'local-demo-central', ativo: true },
  { id: 'local-demo-sl', nome: 'Almoxarifado São Lucas', tipo: 'almoxarifado', hospitalId: 'hospital-demo-1', setorId: null, paiId: null, ativo: true },
  { id: 'local-demo-uti', nome: 'Carrinho da UTI', tipo: 'setor', hospitalId: 'hospital-demo-1', setorId: 'sector-demo-1', paiId: 'local-demo-sl', ativo: true },
  { id: 'local-demo-van', nome: 'Van da equipe técnica', tipo: 'veiculo', hospitalId: null, setorId: null, paiId: null, ativo: true },
  { id: 'local-demo-antigo', nome: 'Depósito antigo', tipo: 'outro', hospitalId: 'hospital-demo-2', setorId: null, paiId: null, ativo: false },
]

const base = { codigoInterno: null, fabricante: null, modelo: null, fornecedorHabitual: null, estoqueMinimo: null, voltaAoEstoque: false, ativo: true, criadoEm: ago(40), atualizadoEm: ago(40) }
const itens: Rec[] = [
  { ...base, id: 'item-demo-spo2', nome: 'Sensor de SpO2 adulto', categoria: 'peca', unidade: 'un', modoControle: 'quantidade', codigoInterno: 'PC-0012', fabricante: 'Mindray', modelo: '512F-30-28263', fornecedorHabitual: 'MedPeças Ltda.', estoqueMinimo: 6 },
  { ...base, id: 'item-demo-luva', nome: 'Luva de procedimento M', categoria: 'insumo', unidade: 'cx', modoControle: 'quantidade', codigoInterno: 'IN-0040', fornecedorHabitual: 'Distribuidora Saúde', estoqueMinimo: 10 },
  { ...base, id: 'item-demo-bateria', nome: 'Bateria do monitor multiparamétrico', categoria: 'peca', unidade: 'un', modoControle: 'quantidade', codigoInterno: 'PC-0031', fabricante: 'Philips', modelo: 'M4605A', fornecedorHabitual: 'MedPeças Ltda.', estoqueMinimo: 2 },
  { ...base, id: 'item-demo-analisador', nome: 'Analisador de segurança elétrica', categoria: 'ferramenta', unidade: 'un', modoControle: 'identificado', codigoInterno: 'FR-0003', fabricante: 'Fluke', modelo: 'ESA612' },
  { ...base, id: 'item-demo-bomba', nome: 'Bomba de infusão reserva', categoria: 'equipamento_reserva', unidade: 'un', modoControle: 'identificado', codigoInterno: 'ER-0007', fabricante: 'B. Braun', modelo: 'Infusomat Space', voltaAoEstoque: true },
  { ...base, id: 'item-demo-fusivel', nome: 'Fusível 5 A do bisturi elétrico', categoria: 'peca', unidade: 'un', modoControle: 'quantidade', codigoInterno: 'PC-0044' },
  { ...base, id: 'item-demo-cabo', nome: 'Cabo de ECG 5 vias', categoria: 'peca', unidade: 'un', modoControle: 'quantidade', codigoInterno: 'PC-0007' },
  // saldo que veio da carga inicial e nunca teve movimentação
  { ...base, id: 'item-demo-carga', nome: 'Manguito de pressão infantil', categoria: 'insumo', unidade: 'un', modoControle: 'quantidade', codigoInterno: 'IN-0051' },
]

const unidades: Rec[] = [
  { id: 'un-demo-ana-1', itemId: 'item-demo-analisador', numeroSerie: '4518022', patrimonio: 'PAT-1120', etiqueta: null, ativo: true, criadoEm: ago(40) },
  { id: 'un-demo-bomba-1', itemId: 'item-demo-bomba', numeroSerie: 'BB-77120', patrimonio: 'PAT-2201', etiqueta: 'HSL-0451', ativo: true, criadoEm: ago(40) },
  { id: 'un-demo-bomba-2', itemId: 'item-demo-bomba', numeroSerie: 'BB-77124', patrimonio: 'PAT-2202', etiqueta: 'HSL-0452', ativo: true, criadoEm: ago(40) },
  { id: 'un-demo-bomba-3', itemId: 'item-demo-bomba', numeroSerie: 'BB-77131', patrimonio: null, etiqueta: null, ativo: true, criadoEm: ago(2) },
]

const mov = (over: Rec): Rec => ({ id: id('mov'), unidadeId: null, localOrigemId: null, localDestinoId: null, valorUnitario: null, fornecedor: null, notaFiscal: null, lote: null, validade: null, motivo: null, autorId: 'user-demo-admin', ...over })
const movimentacoes: Rec[] = [
  mov({ tipo: 'entrada', itemId: 'item-demo-spo2', quantidade: 12, localDestinoId: 'local-demo-prateleira', valorUnitario: 189.9, fornecedor: 'MedPeças Ltda.', notaFiscal: '000.184.552', ocorridoEm: ago(30) }),
  mov({ tipo: 'transferencia', itemId: 'item-demo-spo2', quantidade: 4, localOrigemId: 'local-demo-prateleira', localDestinoId: 'local-demo-uti', motivo: 'Reposição do carrinho da UTI', ocorridoEm: ago(12) }),
  mov({ tipo: 'entrada', itemId: 'item-demo-luva', quantidade: 40, localDestinoId: 'local-demo-central', valorUnitario: 24.5, fornecedor: 'Distribuidora Saúde', notaFiscal: '000.191.020', lote: 'L2611-B', validade: day(20), ocorridoEm: ago(25) }),
  mov({ tipo: 'transferencia', itemId: 'item-demo-luva', quantidade: 32, localOrigemId: 'local-demo-central', localDestinoId: 'local-demo-sl', ocorridoEm: ago(9) }),
  mov({ tipo: 'entrada', itemId: 'item-demo-bateria', quantidade: 2, localDestinoId: 'local-demo-sl', valorUnitario: 640, fornecedor: 'MedPeças Ltda.', ocorridoEm: ago(18) }),
  mov({ tipo: 'entrada', itemId: 'item-demo-analisador', unidadeId: 'un-demo-ana-1', quantidade: 1, localDestinoId: 'local-demo-van', valorUnitario: 18500, fornecedor: 'Fluke do Brasil', ocorridoEm: ago(35) }),
  mov({ tipo: 'entrada', itemId: 'item-demo-bomba', unidadeId: 'un-demo-bomba-1', quantidade: 1, localDestinoId: 'local-demo-sl', valorUnitario: 9800, fornecedor: 'B. Braun', notaFiscal: '000.077.310', ocorridoEm: ago(20) }),
  mov({ tipo: 'entrada', itemId: 'item-demo-bomba', unidadeId: 'un-demo-bomba-2', quantidade: 1, localDestinoId: 'local-demo-sl', valorUnitario: 9800, fornecedor: 'B. Braun', notaFiscal: '000.077.310', ocorridoEm: ago(20) }),
  mov({ tipo: 'transferencia', itemId: 'item-demo-bomba', unidadeId: 'un-demo-bomba-2', quantidade: 1, localOrigemId: 'local-demo-sl', localDestinoId: 'local-demo-uti', motivo: 'Reserva para a UTI durante a manutenção', autorId: 'user-demo-tecnico', ocorridoEm: ago(1, 3) }),
  mov({ id: 'ret-demo-bomba', tipo: 'retirada', itemId: 'item-demo-bomba', unidadeId: 'un-demo-bomba-1', quantidade: 1, localOrigemId: 'local-demo-sl', finalidade: 'chamado', chamadoId: 'ticket-demo-3', autorId: 'user-demo-2', ocorridoEm: ago(2, 5) }),
  mov({ id: 'ret-demo-luva', tipo: 'retirada', itemId: 'item-demo-luva', quantidade: 2, localOrigemId: 'local-demo-sl', finalidade: 'uso_geral', finalidadeTexto: 'Kit da van', autorId: 'user-demo-2', ocorridoEm: ago(3) }),
  mov({ tipo: 'baixa', itemId: 'item-demo-bateria', quantidade: 1, localOrigemId: 'local-demo-sl', ordemTrabalhoId: 'order-demo-2', equipamentoId: 'equipment-demo-2', autorId: 'user-demo-2', ocorridoEm: ago(0, 6) }),
  mov({ tipo: 'baixa', itemId: 'item-demo-bateria', quantidade: 2, localOrigemId: 'local-demo-uti', ordemTrabalhoId: 'order-demo-2', autorId: 'user-demo-2', motivo: 'Baixa offline', ocorridoEm: ago(0, 4) }),
]
// Story 36.2: saldo antigo, sem movimentação no prazo (o cabo entrou sem valor).
movimentacoes.push(
  mov({ tipo: 'entrada', itemId: 'item-demo-fusivel', quantidade: 30, localDestinoId: 'local-demo-central', valorUnitario: 3.8, ocorridoEm: ago(210) }),
  mov({ tipo: 'entrada', itemId: 'item-demo-cabo', quantidade: 3, localDestinoId: 'local-demo-prateleira', ocorridoEm: ago(140) }),
)
/** Saldo que veio da carga inicial e nunca teve movimentação. */
const CARGA = { itemId: 'item-demo-carga', localId: 'local-demo-central', quantidade: 4, custoUnitario: 53 }
const devolvido = new Map<string, number>()
const encerradas = new Set<string>()

/** Locais do filtro, como no servidor: o local escolhido com os de dentro dele e, se pedido, os do hospital. */
function escopoDe(params?: Record<string, unknown>) {
  const doLocal = params?.localId ? locaisDoEscopo(String(params.localId), locais as { id: string; paiId?: string | null }[]) : null
  return new Set(locais.filter((l) => (!doLocal || doLocal.has(l.id as string)) && (!params?.hospitalId || l.hospitalId === params.hospitalId)).map((l) => l.id as string))
}

/** Entra no escopo quem tem saldo num local dele ou não tem saldo em lugar nenhum (precisa repor em qualquer filtro). */
function noEscopoDoMinimo(itemId: unknown, escopo: Set<string>) {
  const doItem = saldos().filter((s) => s.itemId === itemId)
  return doItem.length === 0 || doItem.some((s) => escopo.has(s.localId as string))
}

function saldos(): Rec[] {
  const map = new Map<string, number>()
  const add = (itemId: unknown, localId: unknown, q: number) => { if (!localId) return; const k = `${itemId}|${localId}`; map.set(k, (map.get(k) ?? 0) + q) }
  add(CARGA.itemId, CARGA.localId, CARGA.quantidade)
  for (const m of movimentacoes) { const q = Number(m.quantidade); add(m.itemId, m.localDestinoId, q); add(m.itemId, m.localOrigemId, -q) }
  return [...map.entries()].filter(([, q]) => q !== 0).map(([k, quantidade]) => { const [itemId, localId] = k.split('|'); return { itemId, localId, quantidade } })
}

function localizacao(itemId: string): Rec[] {
  const ultimo = new Map<string, string | null>()
  for (const m of [...movimentacoes].filter((m) => m.itemId === itemId && m.unidadeId).sort((a, b) => String(a.ocorridoEm).localeCompare(String(b.ocorridoEm)))) ultimo.set(m.unidadeId as string, (m.localDestinoId as string | null) ?? null)
  const sit = new Map<string, Rec>()
  for (const m of [...movimentacoes].filter((m) => m.itemId === itemId && m.unidadeId).sort((a, b) => String(a.ocorridoEm).localeCompare(String(b.ocorridoEm)))) {
    sit.set(m.unidadeId as string, m.tipo === 'retirada' ? { situacao: 'com_tecnico', equipamentoId: null } : m.tipo === 'baixa' ? { situacao: 'instalada', equipamentoId: m.equipamentoId ?? null } : { situacao: m.localDestinoId ? 'no_local' : 'fora', equipamentoId: null })
  }
  return [...ultimo.entries()].map(([unidadeId, localId]) => ({ unidadeId, localId, ...(sit.get(unidadeId) ?? { situacao: localId ? 'no_local' : 'fora', equipamentoId: null }) }))
}

const totalDoItem = (itemId: unknown) => saldos().filter((s) => s.itemId === itemId).reduce((soma, s) => soma + Number(s.quantidade), 0)

function novas(body: Rec, tipo: 'entrada' | 'transferencia'): Rec[] {
  const item = itens.find((i) => i.id === body.itemId)
  if (!item) throw problem(400, 'ITEM_INVALIDO')
  if (!item.ativo) throw problem(409, 'ITEM_INATIVO')
  const destino = locais.find((l) => l.id === body.localDestinoId)
  if (!destino || (tipo === 'transferencia' && (!body.localOrigemId || body.localOrigemId === body.localDestinoId))) throw problem(400, 'LOCAIS_INVALIDOS')
  if (!destino.ativo) throw problem(409, 'LOCAL_INATIVO')
  const comum = { tipo, itemId: item.id, localOrigemId: tipo === 'transferencia' ? body.localOrigemId : null, localDestinoId: destino.id, valorUnitario: body.valorUnitario ?? null, fornecedor: body.fornecedor ?? null, notaFiscal: body.notaFiscal ?? null, lote: body.lote ?? null, validade: body.validade ?? null, motivo: body.motivo ?? null, ocorridoEm: new Date().toISOString() }
  if (item.modoControle === 'identificado') {
    const ids = (body.unidadeIds as string[] | null) ?? []
    if (!ids.length) throw problem(400, 'UNIDADES_OBRIGATORIAS')
    const onde = new Map(localizacao(item.id as string).map((l) => [l.unidadeId, l.localId]))
    for (const u of ids) {
      if (tipo === 'entrada' && onde.get(u)) throw problem(409, 'UNIDADE_JA_NO_ESTOQUE')
      if (tipo === 'transferencia' && onde.get(u) !== body.localOrigemId) throw problem(409, 'UNIDADE_FORA_DA_ORIGEM')
    }
    return ids.map((u) => mov({ ...comum, unidadeId: u, quantidade: 1 }))
  }
  const q = Number(body.quantidade)
  if (!(q > 0)) throw problem(400, 'QUANTIDADE_OBRIGATORIA')
  if (tipo === 'transferencia') {
    const saldo = saldos().find((s) => s.itemId === item.id && s.localId === body.localOrigemId)
    if (Number(saldo?.quantidade ?? 0) < q) throw problem(409, 'SALDO_INSUFICIENTE')
  }
  return [mov({ ...comum, quantidade: q })]
}

export function handleEstoque(method: string, path: string, body: Rec, params?: Record<string, unknown>): unknown {
  if (path === '/estoque/locais') {
    if (method === 'get') return locais.filter((l) => params?.ativo === undefined || l.ativo === params.ativo).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
    if (method === 'post') {
      if (locais.some((l) => l.ativo && l.paiId === (body.paiId ?? null) && String(l.nome).toLocaleLowerCase('pt-BR') === String(body.nome).trim().toLocaleLowerCase('pt-BR'))) throw problem(409, 'LOCAL_DUPLICADO')
      const novo = { id: id('local'), ativo: true, ...body }
      locais.push(novo)
      return novo
    }
  }
  const local = path.match(/^\/estoque\/locais\/([^/]+)(\/desativar)?$/)
  if (local) {
    const record = locais.find((l) => l.id === local[1])
    if (!record) throw problem(404, 'NAO_ENCONTRADO')
    if (local[2] && method === 'post') { record.ativo = false; return record }
    if (method === 'put') { Object.assign(record, body, { ativo: body.ativo ?? record.ativo }); return record }
    return record
  }
  if (path === '/estoque/itens') {
    if (method === 'get') {
      const minimoNoEscopo = params?.abaixoDoMinimo && (params.localId || params.hospitalId) ? escopoDe(params) : null
      const noLocal = params?.localId && !params.abaixoDoMinimo ? new Set(saldos().filter((s) => s.localId === params.localId && Number(s.quantidade) > 0).map((s) => s.itemId)) : null
      return itens
        .filter((i) => !params?.categoria || i.categoria === params.categoria)
        .filter((i) => params?.ativo === undefined || i.ativo === params.ativo)
        .filter((i) => !noLocal || noLocal.has(i.id))
        .filter((i) => !params?.abaixoDoMinimo || (i.ativo && i.estoqueMinimo !== null && totalDoItem(i.id) <= Number(i.estoqueMinimo)))
        .filter((i) => !minimoNoEscopo || noEscopoDoMinimo(i.id, minimoNoEscopo))
        .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
        .map(comSinais)
    }
    if (method === 'post') {
      if (body.codigoInterno && itens.some((i) => i.codigoInterno === body.codigoInterno)) throw problem(409, 'CODIGO_DUPLICADO')
      const novo = { ...base, id: id('item'), ...body, ativo: true, criadoEm: new Date().toISOString() }
      itens.push(novo)
      return novo
    }
  }
  const item = path.match(/^\/estoque\/itens\/([^/]+)(?:\/(unidades|localizacao))?$/)
  if (item) {
    const record = itens.find((i) => i.id === item[1])
    if (!record) throw problem(404, 'NAO_ENCONTRADO')
    if (item[2] === 'localizacao') return localizacao(record.id as string)
    if (item[2] === 'unidades') {
      if (method === 'post') {
        if (record.modoControle !== 'identificado') throw problem(400, 'ITEM_NAO_IDENTIFICADO')
        const nova = { id: id('un'), itemId: record.id, numeroSerie: body.numeroSerie ?? null, patrimonio: body.patrimonio ?? null, etiqueta: body.etiqueta ?? null, ativo: true, criadoEm: new Date().toISOString() }
        unidades.push(nova)
        return nova
      }
      return unidades.filter((u) => u.itemId === record.id)
    }
    if (method === 'put') { Object.assign(record, body, { modoControle: record.modoControle, ativo: body.ativo ?? record.ativo, atualizadoEm: new Date().toISOString() }); return comSinais(record) }
    return comSinais(record)
  }
  const unidade = path.match(/^\/estoque\/unidades\/([^/]+)$/)
  if (unidade && method === 'put') {
    const record = unidades.find((u) => u.id === unidade[1])
    if (!record) throw problem(404, 'NAO_ENCONTRADO')
    Object.assign(record, body, { ativo: body.ativo ?? record.ativo })
    return record
  }
  if (path === '/estoque/entradas' && method === 'post') { const linhas = novas(body, 'entrada'); movimentacoes.push(...linhas); return linhas }
  if (path === '/estoque/transferencias' && method === 'post') { const linhas = novas(body, 'transferencia'); movimentacoes.push(...linhas); return linhas }
  if (path === '/estoque/saldos') return saldos().filter((s) => (!params?.itemId || s.itemId === params.itemId) && (!params?.localId || s.localId === params.localId))
  if (path === '/estoque/movimentacoes') {
    return [...movimentacoes]
      .filter((m) => (!params?.itemId || m.itemId === params.itemId) && (!params?.localId || m.localOrigemId === params.localId || m.localDestinoId === params.localId))
      .sort((a, b) => String(b.ocorridoEm).localeCompare(String(a.ocorridoEm)))
      .slice(0, Number(params?.limite ?? 100))
  }
  // Story 30.4: retiradas e devolucao
  if (path === '/estoque/retiradas' && method === 'get') {
    const escopo = params?.localId || params?.hospitalId ? escopoDe(params) : null
    return movimentacoes.filter((m) => m.tipo === 'retirada').map(retiradaView)
      .filter((r) => !escopo || escopo.has(r.localOrigemId as string))
      .filter((r) => (!params?.tecnicoId || r.autorId === params.tecnicoId) && (!params?.pendentes || (r.voltaAoEstoque && Number(r.pendente) > 0)))
      .sort((a, b) => String(b.ocorridoEm).localeCompare(String(a.ocorridoEm)))
  }
  if (path === '/estoque/retiradas' && method === 'post') {
    const item = itens.find((i) => i.id === body.itemId)
    if (!item) throw problem(400, 'ITEM_INVALIDO')
    if (!['ot', 'chamado', 'uso_geral'].includes(String(body.finalidade))) throw problem(400, 'FINALIDADE_INVALIDA')
    const base = { tipo: 'retirada', itemId: item.id, localOrigemId: body.localOrigemId, finalidade: body.finalidade, ordemTrabalhoId: body.ordemTrabalhoId ?? null, chamadoId: body.chamadoId ?? null, finalidadeTexto: body.finalidadeTexto ?? null, autorId: 'user-demo-admin', ocorridoEm: new Date().toISOString() }
    const ids = (body.unidadeIds as string[] | null) ?? []
    const linhas = item.modoControle === 'identificado' ? ids.map((u) => mov({ ...base, unidadeId: u, quantidade: 1 })) : [mov({ ...base, quantidade: Number(body.quantidade) })]
    if (item.modoControle !== 'identificado') {
      const saldo = saldos().find((x) => x.itemId === item.id && x.localId === body.localOrigemId)
      if (Number(saldo?.quantidade ?? 0) < Number(body.quantidade)) throw problem(409, 'SALDO_INSUFICIENTE')
    }
    movimentacoes.push(...linhas)
    return linhas
  }
  const dev = path.match(/^\/estoque\/retiradas\/([^/]+)\/devolucao$/)
  if (dev && method === 'post') {
    const ret = movimentacoes.find((m) => m.id === dev[1] && m.tipo === 'retirada')
    if (!ret) throw problem(404, 'NAO_ENCONTRADO')
    const view = retiradaView(ret)
    if (!view.voltaAoEstoque) throw problem(400, 'SEM_DEVOLUCAO')
    if (Number(view.pendente) <= 0) throw problem(409, 'RETIRADA_ENCERRADA')
    const q = body.quantidade === null || body.quantidade === undefined ? Number(view.pendente) : Number(body.quantidade)
    if (q < Number(view.pendente) && !body.motivoNaoDevolvido) throw problem(400, 'MOTIVO_OBRIGATORIO')
    devolvido.set(ret.id as string, (devolvido.get(ret.id as string) ?? 0) + q)
    if (q < Number(view.pendente)) encerradas.add(ret.id as string)
    const linha = mov({ tipo: 'devolucao', itemId: ret.itemId, unidadeId: ret.unidadeId, quantidade: q || 1, localDestinoId: q > 0 ? body.localDestinoId : null, retiradaId: ret.id, naoDevolvido: Number(view.pendente) - q, motivoNaoDevolvido: body.motivoNaoDevolvido ?? null, ocorridoEm: new Date().toISOString() })
    if (q > 0) movimentacoes.push(linha)
    return linha
  }
  if (path === '/estoque/visao-geral') return visaoGeralDemo(params)
  // Story 30.6 e 30.5: alertas e divergencias
  if (path === '/estoque/alertas') return alertasDoEscopo(params)
  if (path === '/estoque/divergencias') return saldos().filter((x) => Number(x.quantidade) < 0)
  // Story 30.7: contagens
  if (path === '/estoque/contagens' && method === 'get') return contagens.filter((c) => (!params?.localId || c.localId === params.localId) && (!params?.status || c.status === params.status)).sort((a, b) => String(b.abertaEm).localeCompare(String(a.abertaEm)))
  if (path === '/estoque/contagens' && method === 'post') {
    if (contagens.some((c) => c.localId === body.localId && c.status === 'aberta')) throw problem(409, 'CONTAGEM_EM_ANDAMENTO')
    const nova = { id: id('cont'), localId: body.localId, status: 'aberta', observacao: body.observacao ?? null, abertaPor: 'user-demo-admin', abertaEm: new Date().toISOString(), fechadaPor: null, fechadaEm: null, aprovadaPor: null, aprovadaEm: null, canceladaPor: null, canceladaEm: null }
    contagens.push(nova)
    return nova
  }
  const cont = path.match(/^\/estoque\/contagens\/([^/]+)(?:\/(itens|fechar|aprovar|cancelar))?$/)
  if (cont) {
    const c = contagens.find((x) => x.id === cont[1])
    if (!c) throw problem(404, 'NAO_ENCONTRADO')
    const agora = new Date().toISOString()
    if (cont[2] === 'itens') {
      if (c.status !== 'aberta') throw problem(409, 'CONTAGEM_NAO_ABERTA')
      registros.set(`${c.id}|${body.itemId}`, { quantidade: body.unidadeIds ? (body.unidadeIds as string[]).length : Number(body.quantidade), contadoPor: 'user-demo-admin', contadoEm: agora })
      return { id: id('reg'), contagemId: c.id, itemId: body.itemId, quantidadeContada: body.quantidade ?? null, unidadeIds: body.unidadeIds ?? null, contadoPor: 'user-demo-admin', contadoEm: agora }
    }
    if (cont[2] === 'fechar') { Object.assign(c, { status: 'fechada', fechadaPor: 'user-demo-admin', fechadaEm: agora }); return c }
    if (cont[2] === 'cancelar') { Object.assign(c, { status: 'cancelada', canceladaPor: 'user-demo-admin', canceladaEm: agora }); return c }
    if (cont[2] === 'aprovar') {
      const linhas = linhasContagem(c)
      let ajustes = 0
      for (const l of linhas) {
        const dif = Number(l.diferenca ?? 0)
        if (!dif) continue
        ajustes++
        movimentacoes.push(mov({ tipo: 'ajuste', itemId: l.itemId, quantidade: Math.abs(dif), localDestinoId: dif > 0 ? c.localId : null, localOrigemId: dif < 0 ? c.localId : null, contagemId: c.id, motivo: body.motivo ?? 'Contagem de inventário', ocorridoEm: agora }))
      }
      Object.assign(c, { status: 'aprovada', aprovadaPor: 'user-demo-admin', aprovadaEm: agora, ajustesGerados: ajustes })
      return { contagem: c, linhas, ajustes }
    }
    return { contagem: c, linhas: linhasContagem(c), ajustes: Number(c.ajustesGerados ?? 0) }
  }
  return undefined
}

function retiradaView(m: Rec): Rec {
  const item = itens.find((i) => i.id === m.itemId)
  const volta = Boolean(item?.voltaAoEstoque)
  const pendente = !volta || encerradas.has(m.id as string) ? 0 : Math.max(0, Number(m.quantidade) - (devolvido.get(m.id as string) ?? 0))
  return { id: m.id, itemId: m.itemId, unidadeId: m.unidadeId ?? null, quantidade: m.quantidade, localOrigemId: m.localOrigemId, autorId: m.autorId, ocorridoEm: m.ocorridoEm, finalidade: m.finalidade, ordemTrabalhoId: m.ordemTrabalhoId ?? null, chamadoId: m.chamadoId ?? null, finalidadeTexto: m.finalidadeTexto ?? null, pendente, voltaAoEstoque: volta }
}

function comSinais(i: Rec): Rec {
  const abaixo = i.estoqueMinimo !== null && i.estoqueMinimo !== undefined && totalDoItem(i.id) <= Number(i.estoqueMinimo)
  return { ...i, abaixoDoMinimo: abaixo, loteVencendo: alertas().some((a) => a.tipo === 'vencimento' && a.itemId === i.id) }
}

function alertasDoEscopo(params?: Record<string, unknown>): Rec[] {
  if (!params?.localId && !params?.hospitalId) return alertas()
  const escopo = escopoDe(params)
  return alertas().filter((a) => a.tipo === 'minimo' ? noEscopoDoMinimo(a.itemId, escopo) : saldos().some((s) => s.itemId === a.itemId && escopo.has(s.localId as string)))
}

function alertas(): Rec[] {
  const out: Rec[] = []
  const nomeLocal = (localId: unknown) => String(locais.find((l) => l.id === localId)?.nome ?? 'Local')
  for (const i of itens) {
    const total = totalDoItem(i.id)
    if (i.estoqueMinimo !== null && i.estoqueMinimo !== undefined && total <= Number(i.estoqueMinimo)) {
      out.push({ tipo: 'minimo', itemId: i.id, itemNome: i.nome, unidade: i.unidade, saldo: total, minimo: i.estoqueMinimo, locais: saldos().filter((x) => x.itemId === i.id && Number(x.quantidade) !== 0).map((x) => ({ localId: x.localId, localNome: nomeLocal(x.localId), quantidade: x.quantidade })), lote: null, validade: null, quantidadeLote: null, diasParaVencer: null })
    }
  }
  for (const m of movimentacoes.filter((x) => x.tipo === 'entrada' && x.validade)) {
    const dias = Math.round((Date.parse(`${m.validade}T00:00:00Z`) - Date.now()) / 86400000)
    if (dias <= 30 && totalDoItem(m.itemId) > 0) {
      const i = itens.find((x) => x.id === m.itemId)!
      out.push({ tipo: 'vencimento', itemId: i.id, itemNome: i.nome, unidade: i.unidade, saldo: totalDoItem(i.id), minimo: i.estoqueMinimo, locais: [], lote: m.lote, validade: m.validade, quantidadeLote: Math.min(Number(m.quantidade), totalDoItem(i.id)), diasParaVencer: dias })
    }
  }
  return out
}

const contagens: Rec[] = [
  { id: 'cont-demo-1', localId: 'local-demo-sl', status: 'aberta', observacao: 'Inventário trimestral', abertaPor: 'user-demo-admin', abertaEm: ago(0, 8), fechadaPor: null, fechadaEm: null, aprovadaPor: null, aprovadaEm: null, canceladaPor: null, canceladaEm: null },
  { id: 'cont-demo-0', localId: 'local-demo-central', status: 'aprovada', observacao: null, abertaPor: 'user-demo-admin', abertaEm: ago(14), fechadaPor: 'user-demo-admin', fechadaEm: ago(13), aprovadaPor: 'user-demo-admin', aprovadaEm: ago(13), canceladaPor: null, canceladaEm: null, ajustesGerados: 1 },
]
const registros = new Map<string, Rec>([['cont-demo-1|item-demo-luva', { quantidade: 28, contadoPor: 'user-demo-2', contadoEm: ago(0, 6) }]])

function linhasContagem(c: Rec): Rec[] {
  const noLocal = saldos().filter((x) => x.localId === c.localId)
  return noLocal.map((x) => {
    const i = itens.find((y) => y.id === x.itemId)!
    const r = registros.get(`${c.id}|${x.itemId}`)
    const contado = r ? Number(r.quantidade) : null
    return { itemId: i.id, itemNome: i.nome, unidade: i.unidade, modoControle: i.modoControle, esperado: x.quantidade, contado, diferenca: contado === null ? null : contado - Number(x.quantidade), unidadesFaltando: null, unidadesSobrando: null, contadoPor: r?.contadoPor ?? null, contadoEm: r?.contadoEm ?? null }
  })
}

/** Story 30.8: indicadores do estoque para a leitura de indicadores do modo demonstração. */
export function indicadoresEstoqueDemo(): Rec {
  const a = alertas()
  const pendentes = movimentacoes.filter((m) => m.tipo === 'retirada').map(retiradaView).filter((r) => r.voltaAoEstoque && Number(r.pendente) > 0).length
  return {
    itensAbaixoDoMinimo: a.filter((x) => x.tipo === 'minimo').length,
    lotesVencendo: a.filter((x) => x.tipo === 'vencimento').length,
    maisUsados: [{ itemId: 'item-demo-bateria', nome: 'Bateria do monitor multiparamétrico', unidade: 'un', quantidade: 3 }, { itemId: 'item-demo-luva', nome: 'Luva de procedimento M', unidade: 'cx', quantidade: 2 }],
    retiradasPendentes: pendentes,
    ultimaContagem: { contagemId: 'cont-demo-0', localId: 'local-demo-central', localNome: 'Almoxarifado central', aprovadaEm: ago(13), itensContados: 2, itensComDiferenca: 1, ajustes: 1 },
    valorParado: 43280.5,
  }
}

/** Story 36.1: visão geral do estoque no modo demonstração, derivada das mesmas movimentações (administrador: com valores). */
function visaoGeralDemo(params?: Record<string, unknown>): Rec {
  const dias = Number(params?.dias ?? 30)
  const noEscopo = escopoDe(params)
  const custo = (itemId: unknown): number | null => {
    if (itemId === CARGA.itemId) return CARGA.custoUnitario
    const entradas = movimentacoes.filter((m) => m.tipo === 'entrada' && m.itemId === itemId && m.valorUnitario !== null)
    const qtd = entradas.reduce((t, m) => t + Number(m.quantidade), 0)
    return qtd ? entradas.reduce((t, m) => t + Number(m.quantidade) * Number(m.valorUnitario), 0) / qtd : null
  }
  const doEscopo = saldos().filter((x) => noEscopo.has(x.localId as string) && Number(x.quantidade) > 0)
  const porLocal = new Map<string, { itens: number; quantidade: number; valor: number | null; divergentes: number }>()
  for (const x of saldos().filter((y) => noEscopo.has(y.localId as string))) {
    const atual = porLocal.get(x.localId as string) ?? { itens: 0, quantidade: 0, valor: null, divergentes: 0 }
    const q = Number(x.quantidade)
    if (q < 0) {
      atual.divergentes += 1
    } else {
      const c = custo(x.itemId)
      atual.itens += 1
      atual.quantidade += q
      if (c !== null) atual.valor = (atual.valor ?? 0) + q * c
    }
    porLocal.set(x.localId as string, atual)
  }
  const semCusto = new Set(doEscopo.filter((x) => custo(x.itemId) === null).map((x) => x.itemId)).size
  const comCusto = doEscopo.filter((x) => custo(x.itemId) !== null)
  const valorParado = comCusto.length ? comCusto.reduce((t, x) => t + Number(x.quantidade) * (custo(x.itemId) as number), 0) : null
  const limite = Date.now() - dias * 86400000
  const ehUso = (m: Rec) => m.tipo === 'retirada' || m.tipo === 'baixa'
  const usos = movimentacoes.filter((m) => ehUso(m) && noEscopo.has(m.localOrigemId as string) && Date.parse(String(m.ocorridoEm)) >= limite)
  const porItem = new Map<string, number>()
  usos.forEach((m) => porItem.set(m.itemId as string, (porItem.get(m.itemId as string) ?? 0) + Number(m.quantidade)))
  const agora = new Date()
  const serie = Array.from({ length: 12 }, (_, n) => {
    const mes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - (11 - n), 1)).toISOString().slice(0, 10)
    const doMes = movimentacoes.filter((m) => ehUso(m) && noEscopo.has(m.localOrigemId as string) && String(m.ocorridoEm).slice(0, 7) === mes.slice(0, 7))
    return { mes, usos: doMes.length, quantidade: doMes.reduce((t, m) => t + Number(m.quantidade), 0), valor: null }
  })
  const a = alertasDoEscopo(params)
  // consumo por setor e equipamento: só os usos ligados a um equipamento (na demonstração, o monitor da UTI)
  const comEquipamento = usos.filter((m) => m.equipamentoId || m.ordemTrabalhoId)
  const valorComEquipamento = comEquipamento.reduce((t, m) => t + Number(m.quantidade) * (custo(m.itemId) ?? 0), 0)
  const grupo = comEquipamento.length ? { usos: comEquipamento.length, valor: valorComEquipamento } : null
  const pendentes = movimentacoes.filter((m) => m.tipo === 'retirada' && noEscopo.has(m.localOrigemId as string)).map(retiradaView).filter((r) => r.voltaAoEstoque && Number(r.pendente) > 0).length
  const saldoNoEscopo = (itemId: unknown) => doEscopo.filter((x) => x.itemId === itemId).reduce((t, x) => t + Number(x.quantidade), 0)
  const ultimaDe = (itemId: unknown) => movimentacoes.filter((m) => m.itemId === itemId).map((m) => String(m.ocorridoEm)).sort().at(-1) ?? null
  // nunca movimentado também está parado
  const parados = itens.filter((i) => i.ativo && saldoNoEscopo(i.id) > 0 && Date.parse(ultimaDe(i.id) ?? ago(3650)) < Date.now() - 90 * 86400000).map((i) => {
      const c = custo(i.id)
      return { itemId: i.id as string, nome: i.nome as string, unidade: i.unidade as string, saldo: saldoNoEscopo(i.id), valor: c === null ? null : saldoNoEscopo(i.id) * c, ultimaMovimentacao: ultimaDe(i.id) }
    }).sort((x, y) => (y.valor ?? -1) - (x.valor ?? -1))
  return {
    desde: new Date(limite).toISOString(),
    ate: new Date().toISOString(),
    dias,
    hospitalId: null,
    localId: params?.localId ?? null,
    comValores: true,
    resumo: {
      valorParado,
      itensSemCusto: semCusto,
      itensAbaixoDoMinimo: a.filter((x) => x.tipo === 'minimo').length,
      lotesVencendo: a.filter((x) => x.tipo === 'vencimento').length,
      retiradasPendentes: pendentes,
      ultimaContagem: { contagemId: 'cont-demo-0', localId: 'local-demo-central', localNome: 'Almoxarifado central', aprovadaEm: ago(13), itensContados: 2, itensComDiferenca: 1, ajustes: 1 },
      saldosNegativos: saldos().filter((x) => noEscopo.has(x.localId as string) && Number(x.quantidade) < 0).length,
    },
    saldoPorLocal: [...porLocal.entries()]
      .map(([localId, v]) => ({ localId, nome: String(locais.find((l) => l.id === localId)?.nome ?? 'Local'), hospitalId: locais.find((l) => l.id === localId)?.hospitalId ?? null, ...v }))
      .sort((x, y) => (y.valor ?? 0) - (x.valor ?? 0)),
    consumo: {
      maisUsados: [...porItem.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([itemId, quantidade]) => {
        const i = itens.find((y) => y.id === itemId)!
        const c = custo(itemId)
        return { itemId, nome: i.nome, unidade: i.unidade, quantidade, valor: c === null ? null : quantidade * c }
      }),
      porSetor: grupo ? [{ id: 'sector-demo-1', codigo: 'UTI', nome: 'UTI Adulto', ...grupo }] : [],
      porEquipamento: grupo ? [{ id: 'equipment-demo-2', codigo: 'EQ-0002', nome: 'Monitor multiparamétrico', setorId: 'sector-demo-1', setorNome: 'UTI Adulto', ...grupo }] : [],
      serieMensal: serie,
    },
    parados: {
      dias: 90,
      total: parados.length,
      itens: parados,
    },
  }
}

/** Story 37.2: dados do item e saldo total para a requisição de compra do modo demonstração. */
export function dadosDoItemDemo(itemId: unknown): { itemId: string; nome: string; unidade: string; codigoInterno: string | null; estoqueMinimo: number | null; saldoTotal: number } | null {
  const i = itens.find((x) => x.id === itemId)
  if (!i) return null
  return { itemId: String(i.id), nome: String(i.nome), unidade: String(i.unidade), codigoInterno: i.codigoInterno ? String(i.codigoInterno) : null, estoqueMinimo: i.estoqueMinimo === null || i.estoqueMinimo === undefined ? null : Number(i.estoqueMinimo), saldoTotal: totalDoItem(i.id) }
}
