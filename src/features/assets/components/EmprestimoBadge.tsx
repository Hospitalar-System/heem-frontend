import { Badge } from '@/components/ui/Badge'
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

/** Selo do empréstimo em aberto; nada quando o equipamento não está emprestado. */
export function EmprestimoBadge({ emprestimo }: { emprestimo?: EquipmentLoan | null }) {
  if (!emprestimo) return null
  return <Badge variant={emprestimo.atrasado ? 'danger' : 'info'}>{emprestimoTexto(emprestimo)}</Badge>
}
