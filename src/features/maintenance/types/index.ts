import type { Signature } from './signatures'
import type { Finalidade } from '../utils/finalidade'
import type { OrigemIntervalo } from '../utils/intervalo-origem'

export type TicketStatus ='ABERTO' | 'EM_ANDAMENTO' | 'AGUARDANDO_PECA' | 'PAUSADO' | 'RESOLVIDO' | 'CANCELADO' | string
export type TicketSeverity = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA' | string
export type TicketSlaStatus = 'no_prazo' | 'em_risco' | 'vencido' | null

export interface Ticket {
  id: string
  hospitalId: string
  setorId: string
  equipamentoId: string
  abertoPor: string
  descricao: string
  severidade: TicketSeverity
  status: TicketStatus
  abertoEm: string
  slaAtendimentoAte?: string | null
  slaResolucaoAte?: string | null
  slaStatus?: TicketSlaStatus
  codigo?: string | null
  tecnicoResponsavelId?: string | null
  primeiraRespostaEm?: string | null
  canceladoEm?: string | null
  solucao?: string | null
  causaCategoria?: string | null
  reaberturas?: number | null
  prontoParaResolver?: boolean | null
  /** Story 25.1: tipo do chamado; nulo em chamado antigo ou aberto por app antigo ("Não informado"). */
  tipo?: string | null
  /** Story 22.2: o chamado tem a assinatura do técnico. */
  assinada?: boolean
  /** Story 22.2: assinaturas na ordem do registro; só no detalhe (nulo na lista). */
  assinaturas?: Signature[] | null
  /** Story 29.3: pausa atual (nulos fora de PAUSADO). */
  pausaMotivo?: string | null
  pausaDescricao?: string | null
  pausadoEm?: string | null
  /** Story 29.5: quem fez a pausa mais recente (nulos fora de PAUSADO). */
  pausadoPorId?: string | null
  pausadoPorNome?: string | null
  /** Story 29.6: OT preventiva (Não apto) que originou o chamado; aberto automaticamente pela regra do cliente. */
  otOrigemId?: string | null
  abertoAutomaticamente?: boolean
  /** Épico K (28.2): há orçamento pendente de decisão (selo na lista e no detalhe). */
  aguardandoOrcamento?: boolean
  /** Story 35.1: contrato de SLA do hospital usado na abertura; nulo = política do cliente. */
  slaContratoId?: string | null
  slaContratoIdentificacao?: string | null
}

/** Story 25.1 (FR-I1): tipos de chamado aceitos pela API. */
export const ticketTypes = ['falha', 'peca_reposicao', 'instalacao', 'outro'] as const
export type TicketType = (typeof ticketTypes)[number]

export const ticketTypeLabels: Record<TicketType, string> = {
  falha: 'Falha',
  peca_reposicao: 'Peça de reposição',
  instalacao: 'Instalação',
  outro: 'Outro',
}

/** Valor do filtro de lista para chamados sem tipo. */
export const TICKET_TYPE_NOT_INFORMED = 'nao_informado'

/** Rótulo do tipo; nulo ou vazio = "Não informado"; valor desconhecido é mostrado como veio. */
export function ticketTypeLabel(tipo?: string | null): string {
  if (!tipo) return 'Não informado'
  return ticketTypeLabels[tipo as TicketType] ?? tipo
}

/** Story 25.2: peça trocada no chamado (append-only). */
export interface TicketPart {
  id: string
  chamadoId: string
  descricao: string
  quantidade: number
  codigo?: string | null
  registradoPor?: string | null
  registradoPorNome?: string | null
  registradoEm: string
}

/** Story 25.2: peça trocada no equipamento, com o código do chamado (ficha do equipamento). */
export interface EquipmentPart {
  id: string
  chamadoId: string
  chamadoCodigo?: string | null
  descricao: string
  quantidade: number
  codigo?: string | null
  /** heem-backend #300 (aditivo): quem trocou a peça. */
  registradoPor?: string | null
  registradoPorNome?: string | null
  registradoEm: string
}

/** Story 25.2: peça a registrar; quantidade ausente vale 1 no backend. */
export interface TicketPartInput {
  descricao: string
  quantidade?: number
  codigo?: string
}

export const ticketCauseCategories = ['desgaste', 'falha_eletrica', 'falha_mecanica', 'uso_inadequado', 'falta_insumo', 'software', 'outra'] as const
export type TicketCauseCategory = (typeof ticketCauseCategories)[number]

export const ticketCauseLabels: Record<TicketCauseCategory, string> = {
  desgaste: 'Desgaste',
  falha_eletrica: 'Falha elétrica',
  falha_mecanica: 'Falha mecânica',
  uso_inadequado: 'Uso inadequado',
  falta_insumo: 'Falta de insumo',
  software: 'Software',
  outra: 'Outra',
}

/** Destinos de transição manual de status; ABERTO -> EM_ANDAMENTO nunca é manual (AD-15). */
export type TicketManualStatus = 'AGUARDANDO_PECA' | 'EM_ANDAMENTO' | 'RESOLVIDO' | 'CANCELADO'

export interface ChangeTicketStatusInput {
  id: string
  novoStatus: TicketManualStatus
  motivo?: string
  solucao?: string
  causaCategoria?: TicketCauseCategory
  /** Story 25.2: peças trocadas junto com AGUARDANDO_PECA ou RESOLVIDO. */
  pecas?: TicketPartInput[]
}

export interface TicketHistoryEvent {
  acao: string
  atorId: string | null
  /** Nome de exibição de quem fez a ação (nulo se não é usuário do cliente). */
  atorNome?: string | null
  /** Épico K: miniatura da foto de perfil de quem fez (opcional). */
  atorFotoUrl?: string | null
  ocorridoEm: string
  /** Story 29.5 (aditivo): só nas linhas TRANSICIONAR_CHAMADO. */
  statusAnterior?: string | null
  statusNovo?: string | null
  /** Story 29.5: na ida para PAUSADO. */
  pausaMotivo?: string | null
  pausaDescricao?: string | null
}

/** Corpo de POST /chamados (Story 18.1); `tecnicoResponsavelId` só para admin_cliente. */
export interface CreateTicketInput {
  /** Ignorado: o id de idempotência é do useCreateTicket (estável por formulário). */
  id?: string
  equipamentoId: string
  descricao: string
  severidade: 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAIXA'
  tecnicoResponsavelId?: string
  /** Story 25.1: opcional. */
  tipo?: TicketType
  /** Story 29.6: OT preventiva Não apto que originou o chamado. */
  otOrigemId?: string
}

/** Story 29.6: rascunho do chamado sugerido pela preventiva Não apto (GET /ordens-de-trabalho/{id}/chamado-sugerido). */
export interface SuggestedTicket {
  otOrigemId: string
  otCodigo: string
  equipamentoId: string
  descricao: string
  severidade: 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAIXA' | string
  /** Chamado não final já aberto para esta OT: a tela mostra esse em vez de abrir outro. */
  chamadoExistenteId: string | null
}

export interface CorrectiveWorkOrderInput {
  codigo: string
  chamadoId: string
  tecnicoId: string
  local?: string
  dataAgendada?: string
  finalidade?: Finalidade
}

export interface CorrectiveWorkOrder {
  id: string
  codigo: string
  tipo: string
  status: string
  equipamentoId: string
  chamadoId: string
}

export interface ChecklistSummary {
  /** Hospital dono do checklist; ausente ou nulo vale para qualquer hospital do tenant. */
  hospitalId?: string | null
  id: string
  nome: string
  ativo?: boolean
  descricao?: string | null
  quantidadeItens?: number
}

export const checklistItemTypes = ['NUMERICO', 'BOOLEANO', 'TEXTO', 'SELECAO'] as const
export type ChecklistItemType = (typeof checklistItemTypes)[number]

const checklistItemTypeLabels: Record<ChecklistItemType, string> = {
  NUMERICO: 'Número (medição)',
  BOOLEANO: 'Sim ou Não',
  TEXTO: 'Texto livre',
  SELECAO: 'Lista de opções',
}

function isChecklistItemType(value: unknown): value is ChecklistItemType {
  return typeof value === 'string' && (checklistItemTypes as readonly string[]).includes(value)
}

/** Normaliza o tipo vindo da API (legado/minúsculas) para o enum canônico; desconhecido vira undefined. */
export function normalizeChecklistItemType(tipo?: string | null): ChecklistItemType | undefined {
  const value = tipo?.trim().toUpperCase()
  return isChecklistItemType(value) ? value : undefined
}

/** Rótulo hospitalar do tipo; valor desconhecido é mostrado como veio. */
export function checklistItemTypeLabel(tipo?: string | null): string {
  const normalized = normalizeChecklistItemType(tipo)
  return normalized ? checklistItemTypeLabels[normalized] : (tipo ?? '')
}

/** Tipos oferecidos ao criar/editar: SELECAO (lista de opções) só aparece como valor atual de um item já existente. */
export function checklistItemTypeChoices(current?: string | null): Array<{ value: ChecklistItemType; label: string }> {
  const types = checklistItemTypes.filter((tipo) => tipo !== 'SELECAO' || normalizeChecklistItemType(current) === 'SELECAO')
  return types.map((tipo) => ({ value: tipo, label: checklistItemTypeLabels[tipo] }))
}

export interface ChecklistItem {
  id: string
  descricao: string
  tipo: string
  unidade?: string | null
  obrigatorio: boolean
  ordem: number
}

export interface CreateChecklistInput {
  codigo: string
  nome: string
  itens: SaveChecklistItemInput[]
}

export interface SaveChecklistItemInput {
  descricao: string
  tipo: ChecklistItemType
  unidade?: string | null
  obrigatorio: boolean
}

export interface PreventiveWorkOrderInput {
  codigo: string
  equipamentoId: string
  checklistId: string
  tecnicoId: string
  dataAgendada: string
  finalidade?: Finalidade
}

export interface WorkOrderListItem {
  id: string
  codigo: string
  tipo: string
  status: string
  equipamentoId: string
  checklistId: string | null
  tecnicoId?: string | null
  local: string | null
  dataAgendada: string | null
  iniciadaEm: string | null
  concluidaEm: string | null
  atrasada?: boolean
  /** Story 18.2: só a lista traz hospital e setor; nulos quando não se aplica. */
  hospitalId?: string | null
  hospitalNome?: string | null
  setorId?: string | null
  setorNome?: string | null
  /** Rotina que gerou a OT (nulos = OT avulsa ou corretiva). */
  planoPreventivoId?: string | null
  campanhaPreventivaId?: string | null
  /** Opcional; nula nas OTs antigas. */
  finalidade?: Finalidade | null
}

export interface WorkOrderDetail {
  id: string
  codigo: string
  tipo: string
  status: string
  equipamentoId: string
  checklistId: string | null
  tecnicoId?: string | null
  chamadoId?: string | null
  local: string | null
  dataAgendada: string | null
  iniciadaEm: string | null
  concluidaEm: string | null
  fotosCount?: number
  finalidade?: Finalidade | null
  /** Story 22.2: a OT tem a assinatura do técnico. */
  assinada?: boolean
  /** Story 22.2: assinaturas na ordem do registro. */
  assinaturas?: Signature[] | null
  /** Story 23.7: preenchido só em NAO_REALIZADA (equipamento em uso). */
  naoRealizada?: WorkOrderNotDone | null
  /** Story 29.6: chamado aberto a partir desta OT (o mais recente). */
  chamadoGeradoId?: string | null
}

/** Story 23.7: encerramento sem execução; motivo hoje só `em_uso`. */
export interface WorkOrderNotDone { em: string; por: string | null; motivo: 'em_uso' | string; observacao: string | null }

export interface WorkOrderChecklistItem {
  id: string
  descricao: string
  obrigatorio?: boolean
  concluido?: boolean
  ordem?: number
}

/** Contrato de `/planos-preventivos` (Stories 9.1 e 9.2). Datas civis `YYYY-MM-DD`; instantes ISO-8601. */
export interface PreventivePlan {
  id: string
  equipamentoId: string
  checklistId: string
  tecnicoPadraoId: string
  intervaloDias: number
  dataAncora: string
  origemIntervalo?: OrigemIntervalo | null
  justificativaIntervalo?: string | null
  proximaData: string
  ativo: boolean
  /** Story 9.2: técnico padrão inativo ou desvinculado; nenhuma OT foi gerada. */
  pendencia: boolean
  createdAt: string
  updatedAt: string
  /** Story 18.2: progresso do plano (todas as OTs geradas e as concluídas). */
  otsGeradas?: number
  otsConcluidas?: number
  /** Dia da próxima OT agendada (a partir de hoje); sem ela, a `proximaData` do plano. */
  proximaExecucao?: string | null
}

export interface CreatePreventivePlanInput {
  equipamentoId: string
  checklistId: string
  tecnicoPadraoId: string
  intervaloDias: number
  dataAncora: string
  /** Opcionais. No PUT o campo ausente grava nulo: a edição reenvia os valores atuais. */
  origemIntervalo?: OrigemIntervalo
  justificativaIntervalo?: string
}

export type UpdatePreventivePlanInput = Omit<CreatePreventivePlanInput, 'equipamentoId' | 'checklistId'>

export interface PreventivePlanFilters {
  equipamentoId?: string
  ativo?: boolean
  pagina: number
  tamanho: number
}

export interface PreventivePlanPage {
  items: PreventivePlan[]
  total: number
}
