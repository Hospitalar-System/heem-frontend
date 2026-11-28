import { TriangleAlert } from 'lucide-react'
import { IconTooltip } from '@/components/ui/IconTooltip'

/**
 * Story 30.6 (ajuste do Pedro): um ícone de aviso ao lado do saldo, no lugar dos selos empilhados. Âmbar: só abaixo do
 * mínimo. Vermelho: lote vencendo ou mais de um alerta (com o número). O texto vai no tooltip e no nome acessível.
 */
export function AlertaItemIcon({ linhas, temLote }: { linhas: string[]; temLote: boolean }) {
  if (linhas.length === 0) return null
  const vermelho = temLote || linhas.length > 1
  return <IconTooltip label={linhas.join('. ')} align="end">
    <span className="relative inline-flex">
      <TriangleAlert aria-hidden="true" size={16} strokeWidth={2.25} className={vermelho ? 'text-danger' : 'text-warning'} />
      {linhas.length > 1 ? <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid size-3.5 place-items-center rounded-full bg-danger text-[9px] font-bold leading-none text-white">{linhas.length}</span> : null}
    </span>
  </IconTooltip>
}
