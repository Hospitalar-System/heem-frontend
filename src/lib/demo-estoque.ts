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
]

function saldos(): Rec[] {
  const map = new Map<string, number>()
  const add = (itemId: unknown, localId: unknown, q: number) => { if (!localId) return; const k = `${itemId}|${localId}`; map.set(k, (map.get(k) ?? 0) + q) }
  for (const m of movimentacoes) { const q = Number(m.quantidade); add(m.itemId, m.localDestinoId, q); add(m.itemId, m.localOrigemId, -q) }
  return [...map.entries()].filter(([, q]) => q !== 0).map(([k, quantidade]) => { const [itemId, localId] = k.split('|'); return { itemId, localId, quantidade } })
}

function localizacao(itemId: string): Rec[] {
  const ultimo = new Map<string, string | null>()
  for (const m of [...movimentacoes].filter((m) => m.itemId === itemId && m.unidadeId).sort((a, b) => String(a.ocorridoEm).localeCompare(String(b.ocorridoEm)))) ultimo.set(m.unidadeId as string, (m.localDestinoId as string | null) ?? null)
  return [...ultimo.entries()].map(([unidadeId, localId]) => ({ unidadeId, localId }))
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
      const noLocal = params?.localId ? new Set(saldos().filter((s) => s.localId === params.localId && Number(s.quantidade) > 0).map((s) => s.itemId)) : null
      return itens
        .filter((i) => !params?.categoria || i.categoria === params.categoria)
        .filter((i) => params?.ativo === undefined || i.ativo === params.ativo)
        .filter((i) => !noLocal || noLocal.has(i.id))
        .filter((i) => !params?.abaixoDoMinimo || (i.estoqueMinimo !== null && totalDoItem(i.id) <= Number(i.estoqueMinimo)))
        .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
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
    if (method === 'put') { Object.assign(record, body, { modoControle: record.modoControle, ativo: body.ativo ?? record.ativo, atualizadoEm: new Date().toISOString() }); return record }
    return record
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
  return undefined
}
