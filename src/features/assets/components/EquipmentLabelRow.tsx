import { useState } from 'react'
import { Barcode, QrCode, Tag } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/Modal'
import { useEquipmentLabels } from '../api/equipment-labels'
import { EquipmentLabelsSection } from './EquipmentLabelsSection'

/**
 * Linha "Etiqueta" no card de dados (proposta da Gislene, aprovada pelo Pedro): ícone, o código e "+N"; clicar copia o
 * código. "Gerenciar" abre o modal de etiquetas; sem etiqueta, "—" e "Vincular". O sistema não gera etiqueta (Epic 12:
 * só lê a etiqueta que o cliente já usa).
 */
export function EquipmentLabelRow({ equipmentId }: { equipmentId: string }) {
  const labels = useEquipmentLabels(equipmentId)
  const [modal, setModal] = useState<'gerenciar' | 'vincular' | null>(null)
  const lista = labels.data ?? []
  const primeira = lista[0]
  const Icon = primeira?.tipo === 'qr' ? QrCode : primeira?.tipo === 'barras' ? Barcode : Tag

  async function copiar(valor: string) {
    try {
      await navigator.clipboard.writeText(valor)
      toast.success('Código da etiqueta copiado.')
    } catch {
      toast.error('Não foi possível copiar o código.')
    }
  }

  return <div className="flex min-h-10 items-center justify-between gap-4 py-2">
    <dt className="text-xs text-text-muted">Etiqueta</dt>
    <dd className="flex min-w-0 items-center justify-end gap-2 text-right text-xs font-medium text-text-primary">
      {labels.isLoading ? <span aria-busy="true" className="h-4 w-20 animate-pulse rounded bg-bg" /> : primeira ? <>
        <button type="button" onClick={() => void copiar(primeira.valor)} title="Copiar o código" aria-label={`Copiar o código da etiqueta ${primeira.valor}`} className="inline-flex min-w-0 items-center gap-1.5 rounded px-1 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary">
          <Icon aria-hidden="true" size={14} className="shrink-0 text-text-secondary" /><span className="break-all">{primeira.valor}</span>
        </button>
        {lista.length > 1 ? <span title={`${lista.length - 1} ${lista.length - 1 === 1 ? 'outra etiqueta' : 'outras etiquetas'}`} className="rounded bg-bg px-1.5 py-0.5 text-[11px] text-text-secondary">+{lista.length - 1}</span> : null}
        <button type="button" onClick={() => setModal('gerenciar')} className="text-xs font-semibold text-primary underline-offset-4 hover:underline">Gerenciar</button>
      </> : <>
        <span className="text-text-muted">—</span>
        <button type="button" onClick={() => setModal('vincular')} className="text-xs font-semibold text-primary underline-offset-4 hover:underline">Vincular</button>
      </>}
    </dd>
    {modal ? <Modal title="Etiquetas" description="Identificadores ativos vinculados a este equipamento. O valor pode ser digitado, colado ou lido por um leitor USB." onClose={() => setModal(null)}>
      <EquipmentLabelsSection equipmentId={equipmentId} embedded startLinking={modal === 'vincular'} />
    </Modal> : null}
  </div>
}
