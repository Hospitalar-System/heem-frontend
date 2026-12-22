import { TriangleAlert } from 'lucide-react'
import { IconTooltip } from '@/components/ui/IconTooltip'

/**
 * Story 30.6 (ajuste do Pedro): um ícone de aviso ao lado do saldo, no lugar dos selos empilhados. Âmbar: só abaixo do
 * mínimo. Vermelho: lote vencendo ou mais de um alerta (com o número). O texto vai no tooltip e no nome acessível.
 * Também serve à coluna Documentos da lista de equipamentos: `vermelho` força a cor (vencido) e `contador` troca o
 * número do canto (aqui, os documentos vencidos e vencendo somados; sem ele, a quantidade de linhas).
 */
export function AlertaItemIcon({ linhas, temLote, vermelho: forcarVermelho, contador }: { linhas: string[]; temLote?: boolean; vermelho?: boolean; contador?: number }) {
  if (linhas.length === 0) return null
  const vermelho = forcarVermelho ?? (Boolean(temLote) || linhas.length > 1)
  return <IconTooltip label={linhas.join('. ')}>
    <span className="relative inline-flex">
      <TriangleAlert aria-hidden="true" size={16} strokeWidth={2.25} className={vermelho ? 'text-danger' : 'text-warning'} />
      {(contador ?? linhas.length) > 1 ? <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid size-3.5 place-items-center rounded-full bg-danger text-[9px] font-bold leading-none text-white">{contador ?? linhas.length}</span> : null}
    </span>
  </IconTooltip>
}
