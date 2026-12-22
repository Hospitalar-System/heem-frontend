import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { IconTooltip } from '@/components/ui/IconTooltip'
import type { EquipmentLoan } from '../types'

const dataCurta = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? `${m[3]}/${m[2]}` : iso
}

/** Texto do empréstimo em aberto (Story 24.6): "Emprestado até dd/mm", "Em atraso desde dd/mm" ou sem data prevista. */
function emprestimoTexto(emprestimo: EquipmentLoan) {
  if (!emprestimo.devolucaoPrevista) return 'Emprestado (sem data prevista)'
  if (emprestimo.atrasado) return `Em atraso desde ${dataCurta(emprestimo.devolucaoPrevista)}${emprestimo.diasDeAtraso > 0 ? ` (${emprestimo.diasDeAtraso} ${emprestimo.diasDeAtraso === 1 ? 'dia' : 'dias'})` : ''}`
  return `Emprestado até ${dataCurta(emprestimo.devolucaoPrevista)}`
}

/** Versão curta para a lista (coluna estreita): "Atrasado 3 d", "Emprestado até dd/mm" ou "Emprestado". */
function emprestimoTextoCurto(emprestimo: EquipmentLoan) {
  if (!emprestimo.devolucaoPrevista) return 'Emprestado'
  if (emprestimo.atrasado) return emprestimo.diasDeAtraso > 0 ? `Atrasado ${emprestimo.diasDeAtraso} d` : 'Atrasado'
  return `Emprestado até ${dataCurta(emprestimo.devolucaoPrevista)}`
}

/** Selo do empréstimo em aberto; nada quando o equipamento não está emprestado. `compact` = texto curto da lista. */
export function EmprestimoBadge({ emprestimo, compact = false }: { emprestimo?: EquipmentLoan | null; compact?: boolean }) {
  if (!emprestimo) return null
  const completo = emprestimoTexto(emprestimo)
  return <Badge variant={emprestimo.atrasado ? 'danger' : 'info'} title={compact ? completo : undefined} aria-label={compact ? completo : undefined}>{compact ? emprestimoTextoCurto(emprestimo) : completo}</Badge>
}

/**
 * Na lista de equipamentos: só uma seta ao lado do estado (azul para a direita se emprestado; vermelha para a esquerda se atrasado), no mesmo padrão do selo de
 * reincidência, com o texto completo no tooltip (hover, foco e toque) e no nome acessível. Nada sem empréstimo.
 */
export function EmprestimoIcon({ emprestimo }: { emprestimo?: EquipmentLoan | null }) {
  if (!emprestimo) return null
  return <IconTooltip label={emprestimoTexto(emprestimo)}>{emprestimo.atrasado ? <ArrowLeft aria-hidden data-testid="emprestimo-icone" size={15} strokeWidth={2.25} className="text-danger" /> : <ArrowRight aria-hidden data-testid="emprestimo-icone" size={15} strokeWidth={2.25} className="text-info" />}</IconTooltip>
}
