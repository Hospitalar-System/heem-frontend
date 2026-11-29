import { Repeat } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { IconTooltip } from '@/components/ui/IconTooltip'
import type { EquipmentRecurrence } from '../types'

/**
 * Story 23.8: selo de reincidência (N ou mais chamados de falha, ou sem tipo, nos últimos D dias, pela regra do cliente).
 * O texto fala só em contagem, nunca em causa ou previsão.
 */
/** "4 chamados de falha em 90 dias; regra do cliente: 3 em 90" (sem a regra em backend antigo). */
function detalheReincidencia(r: EquipmentRecurrence) {
  const base = `${r.chamados} chamados de falha em ${r.dias} dias`
  return typeof r.chamadosMinimos === 'number' ? `${base}; regra do cliente: ${r.chamadosMinimos} em ${r.dias}` : base
}

/**
 * Story 23.8: selo de reincidência (N ou mais chamados de falha, ou sem tipo, nos últimos D dias, pela regra do cliente).
 * O texto fala só em contagem, nunca em causa ou previsão.
 */
export function RecurrenceBadge({ recurrence, className = '' }: { recurrence: EquipmentRecurrence | null | undefined; className?: string }) {
  if (!recurrence) return null
  const detail = detalheReincidencia(recurrence)
  return <span title={detail} className={`inline-flex ${className}`}>
    <Badge variant="danger" outline className="gap-1"><Repeat aria-hidden size={12} strokeWidth={2.25} />Reincidente<span className="sr-only">: {detail}</span></Badge>
  </span>
}

/** Texto do tooltip e do nome acessível do ícone de reincidência. */
const textoReincidencia = (r: EquipmentRecurrence) => `Reincidente: ${detalheReincidencia(r)}`

/** Na lista de equipamentos: só o ícone de setas ao lado do estado, com o texto no tooltip (hover, foco e toque). */
export function RecurrenceIcon({ recurrence }: { recurrence: EquipmentRecurrence | null | undefined }) {
  if (!recurrence) return null
  return <IconTooltip label={textoReincidencia(recurrence)}><Repeat aria-hidden size={15} strokeWidth={2.25} className="text-danger" /></IconTooltip>
}
