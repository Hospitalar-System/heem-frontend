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
  /** Story 30.6: saldo total igual ou abaixo do mínimo (calculado no servidor). */
  abaixoDoMinimo?: boolean
  /** Story 30.6: algum lote com saldo vence nos próximos N dias (ou já venceu). */
  loteVencendo?: boolean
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

export interface MovimentacaoEstoque extends MovimentacaoEstoqueExtra {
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
export interface LocalizacaoUnidade { unidadeId: string; localId: string | null; situacao?: SituacaoUnidade; equipamentoId?: string | null }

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

// ---------------------------------------------------------------------------------------------------------------
// Stories 30.4 a 30.8 (aditivo)

export type FinalidadeRetirada = 'ot' | 'chamado' | 'uso_geral'
export type MotivoNaoDevolvido = 'perda' | 'consumo' | 'dano'

/** Campos que a 30.4/30.5/30.7 acrescentam a cada movimentação (ausentes em respostas antigas). */
export interface MovimentacaoEstoqueExtra {
  finalidade?: FinalidadeRetirada | null
  ordemTrabalhoId?: string | null
  chamadoId?: string | null
  finalidadeTexto?: string | null
  retiradaId?: string | null
  naoDevolvido?: number | null
  motivoNaoDevolvido?: MotivoNaoDevolvido | null
  equipamentoId?: string | null
  contagemId?: string | null
}

/** Story 30.5: no_local | com_tecnico | instalada | fora. */
export type SituacaoUnidade = 'no_local' | 'com_tecnico' | 'instalada' | 'fora'

export interface Retirada {
  id: string
  itemId: string
  unidadeId: string | null
  quantidade: number
  localOrigemId: string | null
  /** Quem retirou (com quem o item está até a devolução). */
  autorId: string | null
  ocorridoEm: string
  finalidade: FinalidadeRetirada
  ordemTrabalhoId: string | null
  chamadoId: string | null
  finalidadeTexto: string | null
  /** O que falta devolver (0 = devolvida ou encerrada). */
  pendente: number
  voltaAoEstoque: boolean
}

export interface RetiradaInput {
  itemId: string
  localOrigemId: string
  quantidade?: number | null
  unidadeIds?: string[] | null
  finalidade: FinalidadeRetirada
  ordemTrabalhoId?: string | null
  chamadoId?: string | null
  finalidadeTexto?: string | null
  clientId: string
}

export interface DevolucaoInput {
  localDestinoId?: string | null
  quantidade?: number | null
  motivoNaoDevolvido?: MotivoNaoDevolvido | null
  clientId: string
}

export interface AlertaEstoque {
  tipo: 'minimo' | 'vencimento'
  itemId: string
  itemNome: string
  unidade: string
  saldo: number
  minimo: number | null
  locais: { localId: string; localNome: string; quantidade: number }[]
  lote: string | null
  validade: string | null
  quantidadeLote: number | null
  /** Negativo quando o lote já venceu. */
  diasParaVencer: number | null
}

export type StatusContagem = 'aberta' | 'fechada' | 'aprovada' | 'cancelada'

export interface Contagem {
  id: string
  localId: string
  status: StatusContagem
  observacao: string | null
  abertaPor: string | null
  abertaEm: string
  fechadaPor: string | null
  fechadaEm: string | null
  aprovadaPor: string | null
  aprovadaEm: string | null
  canceladaPor: string | null
  canceladaEm: string | null
}

export interface LinhaContagem {
  itemId: string
  itemNome: string
  unidade: string
  modoControle: ModoControle
  esperado: number | null
  contado: number | null
  diferenca: number | null
  unidadesFaltando: string[] | null
  unidadesSobrando: string[] | null
  contadoPor: string | null
  contadoEm: string | null
}

export interface DetalheContagem { contagem: Contagem; linhas: LinhaContagem[]; ajustes: number }

export interface RegistroContagemInput { itemId: string; quantidade?: number | null; unidadeIds?: string[] | null; clientId: string }

/** Story 30.8: leitura de indicadores do estoque (no escopo do hospital). */
export interface IndicadoresEstoque {
  itensAbaixoDoMinimo: number
  lotesVencendo: number
  maisUsados: { itemId: string; nome: string; unidade: string; quantidade: number }[]
  retiradasPendentes: number
  ultimaContagem: { contagemId: string; localId: string; localNome: string; aprovadaEm: string; itensContados: number; itensComDiferenca: number; ajustes: number } | null
  valorParado: number | null
}

/** Story 36.1: `GET /api/v1/estoque/visao-geral`. Valores em reais são nulos para o técnico (`comValores: false`). */
export interface VisaoGeralEstoque {
  desde: string
  ate: string
  dias: number
  hospitalId: string | null
  localId: string | null
  /** Falso para o técnico: nenhum valor em reais chega. */
  comValores: boolean
  resumo: {
    /** Nulo quando nenhum item com saldo tem custo (nunca zero) ou para o técnico. */
    valorParado: number | null
    /** Itens com saldo sem custo médio, fora do valor. Nulo para o técnico. */
    itensSemCusto: number | null
    itensAbaixoDoMinimo: number
    lotesVencendo: number
    retiradasPendentes: number
    ultimaContagem: { contagemId: string; localId: string; localNome: string | null; aprovadaEm: string; itensContados: number; itensComDiferenca: number; ajustes: number } | null
    saldosNegativos: number
  }
  saldoPorLocal: { localId: string; nome: string; hospitalId: string | null; itens: number; quantidade: number; valor: number | null; divergentes: number }[]
  consumo: {
    maisUsados: { itemId: string; nome: string; unidade: string; quantidade: number; valor: number | null }[]
    porSetor: { id: string; codigo: string | null; nome: string; usos: number; valor: number | null }[]
    porEquipamento: { id: string; codigo: string | null; nome: string; setorId: string | null; setorNome: string | null; usos: number; valor: number | null }[]
    /** Últimos 12 meses, o mais antigo primeiro; `mes` é o primeiro dia do mês (AAAA-MM-DD). */
    serieMensal: { mes: string; usos: number; quantidade: number; valor: number | null }[]
  }
  parados: { dias: number; total: number; itens: { itemId: string; nome: string; unidade: string; saldo: number; valor: number | null; ultimaMovimentacao: string | null }[] }
}
