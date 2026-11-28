/** Epic 30 (estoque): contrato de `/api/v1/estoque` (Stories 30.1 a 30.3). O saldo vem das movimentações; nenhuma tela edita saldo. */

export type TipoLocal = 'almoxarifado' | 'setor' | 'veiculo' | 'outro'

export interface LocalEstoque {
  id: string
  nome: string
  tipo: TipoLocal
  /** Nulo = local do cliente (ex.: almoxarifado central da prestadora). */
  hospitalId: string | null
  setorId: string | null
  paiId: string | null
  ativo: boolean
  criadoEm?: string
  atualizadoEm?: string
}

export interface LocalEstoqueInput {
  nome: string
  tipo: TipoLocal
  hospitalId: string | null
  setorId: string | null
  paiId: string | null
  ativo?: boolean
}

export type CategoriaItem = 'peca' | 'insumo' | 'ferramenta' | 'equipamento_reserva'
export type ModoControle = 'identificado' | 'quantidade'

export interface ItemEstoque {
  id: string
  nome: string
  categoria: CategoriaItem
  unidade: string
  modoControle: ModoControle
  codigoInterno: string | null
  fabricante: string | null
  modelo: string | null
  fornecedorHabitual: string | null
  estoqueMinimo: number | null
  voltaAoEstoque: boolean
  ativo: boolean
  criadoEm?: string
  atualizadoEm?: string
}

export interface ItemEstoqueInput {
  nome: string
  categoria: CategoriaItem
  unidade: string
  modoControle: ModoControle
  codigoInterno: string | null
  fabricante: string | null
  modelo: string | null
  fornecedorHabitual: string | null
  estoqueMinimo: number | null
  voltaAoEstoque: boolean
  ativo?: boolean
}

export interface UnidadeEstoque {
  id: string
  itemId: string
  numeroSerie: string | null
  patrimonio: string | null
  etiqueta: string | null
  ativo: boolean
  criadoEm?: string
}

export interface UnidadeEstoqueInput { numeroSerie: string | null; patrimonio: string | null; etiqueta: string | null; ativo?: boolean }

export type TipoMovimentacao = 'entrada' | 'transferencia' | 'retirada' | 'devolucao' | 'baixa' | 'ajuste'

export interface MovimentacaoEstoque {
  id: string
  tipo: TipoMovimentacao
  itemId: string
  unidadeId: string | null
  quantidade: number
  localOrigemId: string | null
  localDestinoId: string | null
  valorUnitario: number | null
  fornecedor: string | null
  notaFiscal: string | null
  lote: string | null
  validade: string | null
  motivo: string | null
  autorId: string | null
  ocorridoEm: string
}

export interface SaldoEstoque { itemId: string; localId: string; quantidade: number }
/** `localId` nulo = fora do estoque (por exemplo, com o técnico). */
export interface LocalizacaoUnidade { unidadeId: string; localId: string | null }

export interface EntradaInput {
  itemId: string
  localDestinoId: string
  quantidade?: number | null
  unidadeIds?: string[] | null
  valorUnitario?: number | null
  fornecedor?: string | null
  notaFiscal?: string | null
  lote?: string | null
  validade?: string | null
  clientId: string
}

export interface TransferenciaInput {
  itemId: string
  localOrigemId: string
  localDestinoId: string
  quantidade?: number | null
  unidadeIds?: string[] | null
  motivo?: string | null
  clientId: string
}
