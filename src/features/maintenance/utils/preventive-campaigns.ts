import { formatPlanDate } from './preventive-plans'
import type { CampaignAssignmentMode, CampaignInput, CampaignPendingReason, CampaignRecurrence, CampaignStatus } from '../types/campaigns'
import type { CampaignFormValues } from '../schemas/preventive-campaigns.schema'

export const campaignStatusLabels: Record<CampaignStatus, string> = {
  pendente: 'Na fila',
  processando: 'Gerando OTs',
  concluida: 'Geração concluída',
  falhou: 'Falhou',
  cancelada: 'Cancelada',
}

export const assignmentModeLabels: Record<CampaignAssignmentMode, string> = {
  tecnico: 'Um técnico',
  equilibrado: 'Dividir entre os técnicos',
  sem_responsavel: 'Sem responsável',
}

export function recurrenceLabel(recorrencia: CampaignRecurrence, intervalo: number | null) {
  if (recorrencia === 'avulsa' || !intervalo) return 'Avulsa'
  const unit = recorrencia === 'dias' ? (intervalo === 1 ? 'dia' : 'dias') : (intervalo === 1 ? 'mês' : 'meses')
  return `A cada ${intervalo} ${unit}`
}

/** Rótulo curto da campanha recorrente ativa ("Recorrente, próxima execução dd/mm"); vazio para avulsa, inativa ou sem data. */
export function recurringNextLabel(campaign: { recorrencia: CampaignRecurrence; ativa: boolean; proximaData: string | null }) {
  if (campaign.recorrencia === 'avulsa' || !campaign.ativa || !campaign.proximaData) return null
  const next = formatPlanDate(campaign.proximaData)
  return next === '—' ? null : `Recorrente, próxima execução ${next.slice(0, 5)}`
}

/** "próxima em dd/mm/aaaa" da campanha recorrente ativa; null para avulsa, inativa ou sem data. */
export function nextRunLabel(campaign: { recorrencia: CampaignRecurrence; ativa: boolean; proximaData: string | null }) {
  if (campaign.recorrencia === 'avulsa' || !campaign.ativa || !campaign.proximaData) return null
  const next = formatPlanDate(campaign.proximaData)
  return next === '—' ? null : `próxima em ${next}`
}

export const pendingReasons: CampaignPendingReason[] = ['SEM_CATEGORIA', 'CATEGORIA_SEM_CHECKLIST', 'CHECKLIST_INDISPONIVEL', 'SEM_TECNICO_DISPONIVEL']

/** Motivo da pendência e como resolvê-la (textos estáveis; o backend só devolve o código). */
export const pendingReasonInfo: Record<CampaignPendingReason, { title: string; help: string }> = {
  SEM_CATEGORIA: { title: 'Sem categoria', help: 'Defina a categoria na ficha do equipamento.' },
  CATEGORIA_SEM_CHECKLIST: { title: 'Categoria sem checklist padrão', help: 'Vincule um checklist padrão à categoria em Categorias.' },
  CHECKLIST_INDISPONIVEL: { title: 'Checklist padrão indisponível', help: 'O checklist da categoria está inativo, foi excluído ou é de outro hospital. Escolha outro checklist padrão para a categoria.' },
  SEM_TECNICO_DISPONIVEL: { title: 'Sem técnico disponível', help: 'Vincule um técnico ativo ao hospital ou escolha outro modo de atribuição.' },
}

/** Motivo da pulada em pt-BR; códigos desconhecidos aparecem crus para não esconder a informação. */
const skippedReasonLabels: Record<string, string> = {
  JA_TEM_OT_PREVENTIVA_ABERTA: 'Já tem OT preventiva aberta',
}
export const skippedReasonLabel = (motivo: string) => skippedReasonLabels[motivo] ?? motivo

/** Opções de formato do relatório da campanha (valores aceitos pelo backend). */
export const campaignLevelOptions = [
  { value: 'RESUMO', label: 'Resumo' },
  { value: 'COMPLETO', label: 'Completo' },
]

export const campaignExportFormats = [
  { value: 'pdf', label: 'PDF' },
  { value: 'xlsx', label: 'Planilha (XLSX)' },
  { value: 'csv', label: 'CSV' },
]

/** Corpo EXATO enviado ao backend (prévia e criação), a partir dos valores do formulário. */
export function campaignBody(values: CampaignFormValues): CampaignInput {
  return {
    hospitalId: values.hospitalId,
    nome: values.nome.trim(),
    setorIds: values.setorIds,
    categoriaIds: values.categoriaIds,
    dataInicio: values.dataInicio,
    ...(values.dataFim ? { dataFim: values.dataFim } : {}),
    recorrencia: values.recorrencia,
    ...(values.recorrencia !== 'avulsa' ? { intervalo: Number(values.intervalo) } : {}),
    modoAtribuicao: values.modoAtribuicao,
    ...(values.modoAtribuicao === 'tecnico' ? { tecnicoId: values.tecnicoId } : {}),
  }
}

export type CampaignFormField = 'hospitalId' | 'setorIds' | 'categoriaIds' | 'dataInicio' | 'dataFim' | 'recorrencia' | 'intervalo' | 'modoAtribuicao' | 'tecnicoId'

/** `ProblemDetail.code` do backend (15.2) -> mensagem em pt-BR e campo a destacar. */
const campaignErrors: Record<string, { message: string; field?: CampaignFormField }> = {
  HOSPITAL_INVALIDO: { message: 'O hospital escolhido não existe ou não está disponível. Selecione outro.', field: 'hospitalId' },
  SETOR_INVALIDO: { message: 'Algum setor escolhido não pertence ao hospital selecionado.', field: 'setorIds' },
  CATEGORIA_INVALIDA: { message: 'Alguma categoria escolhida não existe ou está desativada.', field: 'categoriaIds' },
  DATA_INICIO_NO_PASSADO: { message: 'A data de início não pode estar no passado.', field: 'dataInicio' },
  JANELA_INVALIDA: { message: 'A data final não pode ser anterior à data de início.', field: 'dataFim' },
  RECORRENCIA_INVALIDA: { message: 'Recorrência inválida: escolha avulsa, a cada N dias ou a cada N meses, com intervalo maior que zero.', field: 'intervalo' },
  JANELA_MAIOR_QUE_RECORRENCIA: { message: 'O período (início até o fim) não pode alcançar a próxima repetição. Reduza o período ou aumente o intervalo.', field: 'dataFim' },
  MODO_ATRIBUICAO_INVALIDO: { message: 'Modo de atribuição inválido. Escolha outra opção.', field: 'modoAtribuicao' },
  TECNICO_OBRIGATORIO: { message: 'Selecione o técnico responsável.', field: 'tecnicoId' },
  TECNICO_INVALIDO: { message: 'O técnico escolhido está inativo ou não está vinculado a este hospital.', field: 'tecnicoId' },
}

export function campaignApiError(error: unknown, fallback: string): { message: string; field?: CampaignFormField; status?: number; code?: string } {
  const response = typeof error === 'object' && error !== null && 'response' in error
    ? (error as { response?: { status?: number; data?: { detail?: string; code?: string } } }).response
    : undefined
  if (!response) return { message: 'Sem conexão com o servidor. Verifique sua rede e tente novamente.' }
  const status = response.status
  const known = response.data?.code ? campaignErrors[response.data.code] : undefined
  if (known) return { ...known, status, code: response.data?.code }
  if (status === 403) return { message: 'Acesso não permitido. Apenas o administrador do cliente gerencia campanhas de preventiva.', status }
  if (status === 404) return { message: 'Campanha não encontrada. Ela pode ter sido removida ou você não tem acesso a este hospital.', status }
  if (status === 429) return { message: 'Muitas requisições em pouco tempo. Aguarde um instante e tente novamente.', status }
  if (status !== undefined && status >= 500) return { message: 'O servidor está indisponível no momento. Tente novamente em instantes.', status }
  return { message: response.data?.detail ?? fallback, status, code: response.data?.code }
}

/** "1 pulada" / "2 puladas": concorda o texto com a quantidade. */
export function plural(n: number, one: string, many: string) { return `${n} ${n === 1 ? one : many}` }
