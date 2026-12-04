import { isValidCnpj, onlyDigits } from '@/lib/br-documents'

/** Modo demonstração da Story 37.1: fornecedores. Estado só em memória, como o resto da demo. */
type Rec = Record<string, unknown>
const problem = (status: number, code: string) => Object.assign(new Error(code), { response: { status, data: { status, code } } })
const id = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString()
const base = { nomeFantasia: null, categoria: null, contatoNome: null, contatoEmail: null, contatoTelefone: null, observacao: null, ativo: true, criadoEm: iso(60), atualizadoEm: iso(60) }

const fornecedores: Rec[] = [
  { ...base, id: 'fornecedor-demo-1', razaoSocial: 'MedPeças Comércio de Peças Hospitalares Ltda.', nomeFantasia: 'MedPeças', cnpj: '11222333000181', categoria: 'Peças', contatoNome: 'Ana Souza', contatoEmail: 'vendas@medpecas.example', contatoTelefone: '(51) 3000-1000' },
  { ...base, id: 'fornecedor-demo-2', razaoSocial: 'Biotec Assistência Técnica Ltda.', cnpj: '11444777000161', categoria: 'Serviço externo' },
  { ...base, id: 'fornecedor-demo-3', razaoSocial: 'Distribuidora Saúde S.A.', cnpj: '45997418000153', categoria: 'Insumos' },
  { ...base, id: 'fornecedor-demo-4', razaoSocial: 'Respira Peças Ltda.', cnpj: '07526557000100', ativo: false },
]
const historico: Record<string, Rec[]> = {
  'fornecedor-demo-1': [{ campo: 'contatoTelefone', valorAntigo: '(51) 3000-0000', valorNovo: '(51) 3000-1000', alteradoPor: 'user-demo-1', alteradoEm: iso(12) }],
}
const fold = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')

/** Nome para exibir de um fornecedor da demonstração (as cotações da 37.3 usam). */
export function nomeFornecedorDemo(id: string) {
  const f = fornecedores.find((x) => x.id === id)
  return f ? String(f.nomeFantasia || f.razaoSocial) : null
}

export function handleFornecedores(method: string, path: string, body: Rec, params?: Record<string, unknown>): unknown {
  if (path === '/fornecedores') {
    if (method === 'get') {
      const busca = fold(params?.busca).trim()
      const digitos = onlyDigits(String(params?.busca ?? ''))
      return fornecedores
        .filter((f) => params?.ativo === undefined || f.ativo === params.ativo)
        .filter((f) => !busca || fold(f.razaoSocial).includes(busca) || fold(f.nomeFantasia).includes(busca) || (digitos !== '' && String(f.cnpj).includes(digitos)))
        .sort((a, b) => String(a.razaoSocial).localeCompare(String(b.razaoSocial), 'pt-BR'))
    }
    if (method === 'post') {
      const cnpj = onlyDigits(String(body.cnpj ?? ''))
      if (!isValidCnpj(cnpj)) throw problem(400, 'CNPJ_INVALIDO')
      if (fornecedores.some((f) => f.cnpj === cnpj)) throw problem(409, 'FORNECEDOR_DUPLICADO')
      const novo = { ...base, ...body, id: id('fornecedor'), cnpj, ativo: true, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString() }
      fornecedores.push(novo)
      return novo
    }
  }
  const um = path.match(/^\/fornecedores\/([^/]+)(?:\/(desativar|historico|ficha))?$/)
  if (um) {
    const record = fornecedores.find((f) => f.id === um[1])
    if (!record) throw problem(404, 'NAO_ENCONTRADO')
    if (um[2] === 'historico') return historico[String(record.id)] ?? []
    if (um[2] === 'ficha') return { orcamentos: 1, notasFiscais: 1, gastoTotal: 1520.9, ultimosOrcamentos: [{ id: 'orcamento-demo-3', rotulo: 'Válvula de exaustão', data: iso(1).slice(0, 10), valor: 1390, situacao: 'aprovado' }], cotacoes: 2, ultimasCotacoes: [{ id: 'cot-demo-1', rotulo: 'REQ-0004', data: iso(2).slice(0, 10), valor: 1260, situacao: 'pendente' }, { id: 'cot-demo-3', rotulo: 'REQ-0003', data: iso(9).slice(0, 10), valor: 1440, situacao: 'escolhida' }], ultimasNotas: [{ id: 'nota-demo-1', rotulo: '184552/1', data: iso(15).slice(0, 10), valor: 1520.9, situacao: null }] }
    if (um[2] === 'desativar' && method === 'post') {
      if (record.ativo) (historico[String(record.id)] ??= []).unshift({ campo: 'ativo', valorAntigo: 'true', valorNovo: 'false', alteradoPor: 'user-demo-1', alteradoEm: new Date().toISOString() })
      record.ativo = false
      return record
    }
    if (method === 'put') {
      const cnpj = onlyDigits(String(body.cnpj ?? record.cnpj))
      if (!isValidCnpj(cnpj)) throw problem(400, 'CNPJ_INVALIDO')
      if (fornecedores.some((f) => f.id !== record.id && f.cnpj === cnpj)) throw problem(409, 'FORNECEDOR_DUPLICADO')
      const antes = { ...record }
      Object.assign(record, body, { cnpj, ativo: body.ativo ?? record.ativo, atualizadoEm: new Date().toISOString() })
      for (const campo of ['razaoSocial', 'nomeFantasia', 'cnpj', 'categoria', 'contatoNome', 'contatoEmail', 'contatoTelefone', 'observacao', 'ativo']) {
        if (String(antes[campo] ?? '') !== String(record[campo] ?? '')) (historico[String(record.id)] ??= []).unshift({ campo, valorAntigo: antes[campo] == null ? null : String(antes[campo]), valorNovo: record[campo] == null ? null : String(record[campo]), alteradoPor: 'user-demo-1', alteradoEm: new Date().toISOString() })
      }
      return record
    }
    return record
  }
  return undefined
}
