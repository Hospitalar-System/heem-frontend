import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { dataBr } from '../api/contratos'
import { useSeloEquipamento, type SeloCobertura } from '../api/cobertura'

/** Contato do fornecedor (nome, telefone e e-mail), em uma linha. */
export const contatoDoSelo = (s: SeloCobertura) => [s.contatoNome, s.contatoTelefone, s.contatoEmail].filter(Boolean).join(' · ')

/**
 * Story 38.2 (e 38.3 no chamado e na OT): "Coberto por <fornecedor> até dd/mm". Só aparece quando há contrato terceirizado
 * vigente; sem contrato (ou sem permissão) não mostra nada. `comContato` acrescenta o contato do fornecedor.
 */
export function CoberturaSelo({ equipamentoId, comContato = false, linkContrato = false, enabled = true }: { equipamentoId?: string | null; comContato?: boolean; linkContrato?: boolean; enabled?: boolean }) {
  const selo = useSeloEquipamento(equipamentoId ?? '', enabled && Boolean(equipamentoId))
  const s = selo.data
  if (!s?.coberto) return null
  const texto = `Coberto por ${s.fornecedorNome ?? 'fornecedor'}${s.vigenciaFim ? ` até ${dataBr(s.vigenciaFim).slice(0, 5)}` : ''}`
  const contato = comContato ? contatoDoSelo(s) : ''
  return <span data-testid="selo-contrato" className="inline-flex max-w-full flex-col items-start gap-0.5" title={s.identificacao ?? undefined}>
    <Badge variant="success" icon={<ShieldCheck size={12} />}>{linkContrato && s.contratoId ? <Link to={`/settings/cadastros/contratos/${s.contratoId}`} className="underline decoration-dotted underline-offset-2">{texto}</Link> : texto}</Badge>
    {contato ? <span className="break-words text-[11px] text-text-secondary">Contato: {contato}</span> : null}
  </span>
}
