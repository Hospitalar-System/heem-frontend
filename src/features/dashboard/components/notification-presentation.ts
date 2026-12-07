import { AlertTriangle, Bell, Boxes, CalendarClock, ClipboardList, ShoppingCart, FileWarning, Siren, UserCheck, Wrench, type LucideIcon } from 'lucide-react'

const types: Record<string, { label: string; Icon: LucideIcon }> = {
  chamado_aberto: { label: 'Chamado aberto', Icon: Siren },
  chamado_aberto_automatico: { label: 'Chamado automático', Icon: Siren },
  chamado_atribuido: { label: 'Chamado atribuído', Icon: UserCheck },
  chamado_pronto_para_resolver: { label: 'Chamado pronto para resolver', Icon: Wrench },
  sla_vencido: { label: 'SLA vencido', Icon: AlertTriangle },
  ot_agendada: { label: 'OT agendada', Icon: ClipboardList },
  ots_agendadas: { label: 'OTs agendadas', Icon: ClipboardList },
  plano_preventivo_pendente: { label: 'Preventiva pendente', Icon: CalendarClock },
  documento_vencendo: { label: 'Documento vencendo', Icon: FileWarning },
  requisicao_compra: { label: 'Requisição de compra', Icon: ShoppingCart },
  estoque_alertas: { label: 'Alerta de estoque', Icon: Boxes },
  contrato_vencendo: { label: 'Contrato vencendo', Icon: FileWarning },
}

export function apresentacaoNotificacao(tipo: string) {
  return types[tipo] ?? { label: tipo.replaceAll('_', ' '), Icon: Bell }
}
