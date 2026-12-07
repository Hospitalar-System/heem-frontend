import { Modal } from '@/components/ui/Modal'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { fonteLabel, rotuloDaReferencia, useReferenciaHistorico, type ReferenciaVidaUtil } from '../api/vida-util'

const campos: Record<string, string> = { anos: 'Vida útil (anos)', fonte: 'Fonte', observacao: 'Observação', ativo: 'Situação' }
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function valor(campo: string, v?: string | null) {
  if (v === null || v === undefined || v === '') return '—'
  if (campo === 'fonte') return fonteLabel(v)
  if (campo === 'ativo') return v === 'true' ? 'Ativa' : 'Desativada'
  return v
}

/** Histórico de mudanças da referência (quem, quando, antes e depois). */
export function ReferenciaHistoricoModal({ referencia, onClose }: { referencia: ReferenciaVidaUtil; onClose: () => void }) {
  const historico = useReferenciaHistorico(referencia.id)
  const users = useTenantUsers()
  const nome = (id?: string | null) => (id ? users.data?.find((u) => u.id === id)?.nome : null) ?? 'Sistema'
  return <Modal title="Histórico da referência" description={rotuloDaReferencia(referencia)} onClose={onClose}>
    {historico.isPending ? <div aria-busy="true" aria-label="Carregando histórico" className="h-16 animate-pulse rounded-md bg-bg" /> : null}
    {historico.isError ? <p role="alert" className="text-xs text-danger">Não foi possível carregar o histórico. <button type="button" onClick={() => void historico.refetch()} className="font-medium underline">Tentar novamente</button></p> : null}
    {historico.data && historico.data.length === 0 ? <p className="text-xs text-text-muted">Sem alterações registradas.</p> : null}
    {historico.data && historico.data.length > 0 ? <ol className="max-h-80 space-y-2 overflow-y-auto text-xs">
      {historico.data.map((h, i) => <li key={`${h.alteradoEm}-${h.campo}-${i}`} className="rounded-md border border-border p-3">
        <p className="font-medium text-text-primary">{campos[h.campo] ?? h.campo}: <span className="text-text-muted line-through">{valor(h.campo, h.valorAntigo)}</span> → <span>{valor(h.campo, h.valorNovo)}</span></p>
        <p className="mt-0.5 text-[11px] text-text-muted">{nome(h.alteradoPor)} · {data.format(new Date(h.alteradoEm))}</p>
      </li>)}
    </ol> : null}
  </Modal>
}
