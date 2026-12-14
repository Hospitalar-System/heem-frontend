import type { DestinoBaixa, MotivoBaixa } from '../utils/baixa'
import type { DestinoManutencao, OrigemManutencaoEntry } from '../utils/origem-manutencao'
export type RiscoSetor = 'CRITICO' | 'SEMI_CRITICO' | 'NAO_CRITICO'
export type GrupoInstalacao = 'GRUPO_0' | 'GRUPO_1' | 'GRUPO_2'

export interface Hospital { id: string; nome: string; cnpj: string; contratoNumero?: string | null }
export interface HospitalInput { nome: string; cnpj: string; contratoNumero?: string | null }
export interface Setor {
  id: string; hospitalId: string; codigo: string; nome: string; andar?: string | null; classificacaoRisco: RiscoSetor; grupoInstalacao: GrupoInstalacao
  /** Campos do servidor; ausentes em respostas antigas (tratar como ativo, sem contagem). */
  ativo?: boolean
  equipamentosAtivos?: number
  equipamentosTotal?: number
}
export type SetorInput = Omit<Setor, 'id' | 'hospitalId' | 'ativo' | 'equipamentosAtivos' | 'equipamentosTotal'>
export type SetorAtivoFiltro = 'true' | 'false' | 'todos'
export interface SetorFilters { ativo?: SetorAtivoFiltro; pagina?: number; tamanho?: number }
export interface HospitalMetrics { setores: number; equipamentos: number; ordensDevidas: number | null }
export interface EquipamentoResumo { id: string }
export interface OrdemResumo { equipamentoId: string; dataAgendada: string; status: 'AGENDADA' | 'EM_EXECUCAO' }

/** OBSOLETO: Story 23.6 (condenado por laudo, ainda em uso; fica no parque). */
export type EquipmentLifecycle = 'ATIVO' | 'NAO_APTO' | 'EM_MANUTENCAO' | 'OBSOLETO' | 'INATIVO' | 'DESATIVADO' | 'DESCARTADO'
/** Estado do equipamento (contrato heem-backend#208): mesmo enum do ciclo de vida, por nome no JSON. */
export type EquipmentState = EquipmentLifecycle
export type EquipmentRiskClass = 'I' | 'II' | 'III' | 'IV'
export type EquipmentCriticality = 'ALTA' | 'MEDIA' | 'BAIXA'
export type EquipmentProtection = 'CLASSE_I' | 'CLASSE_II' | 'ALIMENTACAO_INTERNA'
export type EquipmentAppliedPart = 'TIPO_B' | 'TIPO_BF' | 'TIPO_CF'
export type EquipmentOperationMode = 'CONTINUO' | 'INTERMITENTE' | 'CURTA_DURACAO'

export interface Equipment {
  id: string
  setorId: string
  codigo: string
  nome: string
  modelo: string | null
  numeroSerie: string | null
  marca: string | null
  /** Legado (deprecated): use a API de foto (`fotoVersao`). */
  fotoUrl: string | null
  /** Instante da última troca da foto principal; null/ausente = sem foto na API nova. */
  fotoVersao?: string | null
  categoriaId: string | null
  categoriaNome: string | null
  dadosGerais: Record<string, unknown> | null
  classeRiscoAnvisa: EquipmentRiskClass
  statusCicloVida: EquipmentLifecycle
  criticidade: EquipmentCriticality
  tipoProtecao: EquipmentProtection
  parteAplicada: EquipmentAppliedPart
  modoOperacao: EquipmentOperationMode
  dataInstalacao: string | null
  dataGarantiaFim: string | null
  nivelRisco: 'ALTO' | 'MEDIO' | 'BAIXO'
  /** Só na lista (GET /equipamentos); ausente/nulo na ficha, POST e PUT. */
  documentosVencidos?: number | null
  documentosVencendo?: number | null
  proximaValidade?: string | null
  /** Instante da conclusão da última OT do equipamento (lista e ficha); nulo = nunca; ausente em backend antigo. */
  ultimaManutencaoEm?: string | null
  /** Descrição do estado atual (obrigatória em EM_MANUTENCAO); nula/ausente em backend antigo. */
  descricaoEstado?: string | null
  /** Instante da última mudança de estado; nulo/ausente = nunca alterado. */
  estadoAtualizadoEm?: string | null
  /** Story 23.8: selo de reincidência; nulo = não reincidente (ou backend antigo). */
  reincidencia?: EquipmentRecurrence | null
  /** Story 24.6: empréstimo em aberto; nulo = não emprestado (ou backend antigo). */
  emprestimo?: EquipmentLoan | null
}

/** Story 24.6: empréstimo em aberto do equipamento. `devolucaoPrevista` nula = sem data prevista. */
export interface EquipmentLoan {
  movimentacaoId: string
  devolucaoPrevista?: string | null
  atrasado: boolean
  diasDeAtraso: number
}

/** Story 23.8: N chamados de falha (ou sem tipo) nos últimos D dias. */
export interface EquipmentRecurrence { chamados: number; dias: number; /** heem-backend #304 (aditivo): a regra do cliente (N em D). */ chamadosMinimos?: number }

export interface ChangeEquipmentStateInput {
  estado: EquipmentState
  descricao?: string | null
  /** Só com INATIVO, DESATIVADO ou DESCARTADO (opcionais; DESCARTADO é terminal, então vão na mesma chamada). */
  motivoBaixa?: MotivoBaixa
  destinoBaixa?: DestinoBaixa
  /** AAAA-MM-DD, não futura. */
  dataBaixa?: string
  /** Story 23.1: ao entrar em EM_MANUTENCAO, a OT do mesmo equipamento OU a justificativa abaixo. */
  ordemTrabalhoId?: string
  /** Padrão no backend: quem está logado. */
  retiradoPor?: string
  destino?: DestinoManutencao
  /** Obrigatório na manutenção externa (até 150). */
  fornecedor?: string
  /** Até 300 caracteres. */
  justificativa?: string
}
export type EquipmentStateOrigin = 'MANUAL' | 'ORDEM_TRABALHO'
export interface EquipmentStateHistoryEntry {
  id: string
  /** Pode vir nulo (primeiro registro) ou valor desconhecido (tratar como texto cru). */
  estadoAnterior: string | null
  estadoNovo: string
  descricao: string | null
  alteradoPorId: string | null
  alteradoPorNome: string | null
  alteradoEm: string
  origem: EquipmentStateOrigin | string
  ordemTrabalhoId: string | null
  motivoBaixa?: string | null
  destinoBaixa?: string | null
  dataBaixa?: string | null
  /** Story 23.1: só na entrada em EM_MANUTENCAO (nulo nas demais e nas linhas antigas). */
  origemManutencao?: OrigemManutencaoEntry | null
  /** Story 23.6: laudo de obsolescência da entrada em OBSOLETO (pode ter sido excluído depois). */
  laudoDocumentoId?: string | null
}

export interface EquipmentEditableFields {
  nome: string
  modelo: string
  numeroSerie: string
  marca: string
  fotoUrl: string | null
  categoriaId: string
  dadosGerais: Record<string, unknown>
  classeRiscoAnvisa: EquipmentRiskClass
  statusCicloVida: EquipmentLifecycle
  criticidade: EquipmentCriticality
  tipoProtecao: EquipmentProtection
  parteAplicada: EquipmentAppliedPart
  modoOperacao: EquipmentOperationMode
  dataInstalacao: string | null
  dataGarantiaFim: string | null
}

export type CreateEquipmentInput = EquipmentEditableFields & { setorId: string; codigo: string }
export type UpdateEquipmentInput = EquipmentEditableFields

export interface WorkOrderSummary {
  id: string
  codigo: string
  tipo: 'PREVENTIVA' | 'CORRETIVA'
  status: string
  equipamentoId: string
  checklistId: string | null
  local: string | null
  dataAgendada: string | null
  iniciadaEm: string | null
  concluidaEm: string | null
}

export interface SignedUploadUrl {
  url: string
  chave: string
  expiraEm: string
}

export type EquipmentLabelType = 'qr' | 'barras' | 'outro'

export interface EquipmentLabel {
  id: string
  equipamentoId: string
  valor: string
  tipo: EquipmentLabelType
  vinculadoPor: string
  vinculadoEm: string
}

export interface CreateEquipmentLabelInput {
  valor: string
  tipo: EquipmentLabelType
}

export type CategoryOrigin = 'manual' | 'carga'

export interface EquipmentCategory {
  id: string
  nome: string
  ativa: boolean
  checklistPadraoId: string | null
  origem: CategoryOrigin
  revisada: boolean
  /** Só vem para admin_cliente. */
  quantidadeEquipamentos?: number
}

export interface EquipmentCategoryInput {
  nome: string
  ativa: boolean
  checklistPadraoId: string | null
}

export interface EquipmentFilters {
  hospitalId?: string
  setorId?: string
  categoriaId?: string
  semCategoria?: boolean
  /** Data ISO yyyy-MM-dd (inclusive): ao menos um documento vigente com validade até ela. */
  vencendoEm?: string
  documentoVencido?: boolean
  /** Busca no servidor (código, nome, modelo, série, categoria), sem acento/caixa. */
  q?: string
  /** Ciclo de vida em minúsculas: ativo, em_manutencao, inativo ou descartado. */
  status?: string
  /** Story 24.6: aberto (emprestados) ou atrasado (devolução prevista vencida). */
  emprestimo?: 'aberto' | 'atrasado'
}

export type EquipmentSortField = 'nome' | 'codigo' | 'categoria' | 'criadoEm'
/** Filtros de GET /equipamentos paginado: `pagina` é 0-based; a ordenação é opcional (`direcao` só vale com `ordenar`). */
export interface EquipmentPageFilters extends EquipmentFilters {
  pagina?: number
  tamanho?: number
  ordenar?: EquipmentSortField
  direcao?: 'asc' | 'desc'
}

export type DocumentType = 'MANUAL' | 'CERTIFICADO_CALIBRACAO' | 'LAUDO_SEGURANCA' | 'NOTA_FISCAL' | 'DOCUMENTO_BAIXA' | 'LAUDO_OBSOLESCENCIA' | 'OUTRO'

export interface EquipmentDocument {
  id: string
  equipamentoId: string
  tipoDocumento: DocumentType
  nomeArquivo: string
  uploadedEm: string
  validadeAte: string | null
  vencido: boolean
  vencendo: boolean
}

export interface DocumentUrlResponse {
  url: string
  chave: string
  expiraEm: string | null
}

export interface UploadEquipmentDocumentInput {
  file: File
  tipoDocumento: DocumentType
  validadeAte: string | null
  onProgress?: (percent: number) => void
}

export type ChecklistExecutionItemType = 'NUMERICO' | 'BOOLEANO' | 'TEXTO' | 'SELECAO'

export interface ChecklistExecutionItem {
  itemId: string
  descricao: string
  tipo: ChecklistExecutionItemType
  /** Número, booleano ou texto; nulo quando o item não teve medição. */
  valor: number | boolean | string | null
  unidade: string | null
  /** Gravado na época da medição; nulo quando não houve medição. */
  conforme: boolean | null
  /** Faixa e referência são as do item atual do checklist (podem divergir se o item foi editado). */
  faixaMin: number | null
  faixaMax: number | null
  valorReferencia: string | number | null
}

export interface ChecklistExecution {
  otId: string
  otCodigo: string
  concluidaEm: string | null
  tecnicoNome: string | null
  parecerTecnico: string | null
  itens: ChecklistExecutionItem[]
}

/** GET /relatorios/equipamentos/{id}/indicadores. `null` = sem dado suficiente (nunca é zero). */
export interface EquipmentIndicators {
  desde: string
  ate: string
  mtbfHoras: number | null
  mttrHoras: number | null
  disponibilidadePercentual: number
  chamados: number
  otsConcluidas: number
}
