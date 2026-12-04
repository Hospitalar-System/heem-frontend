import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiClient } from '@/lib/axios'
import { clientConfigErrorMessage, clientConfigKey, type ClientConfig } from '../api/client-config'

export const PARADO_MIN = 7
export const PARADO_MAX = 730

/** Story 36.1: item com saldo e sem nenhuma movimentação há N dias aparece como parado na visão geral do estoque (7 a 730, padrão 90). */
export function StockIdleSection({ config }: { config: ClientConfig }) {
  const queryClient = useQueryClient()
  const atual = config.estoqueParadoDias ?? 90
  const [dias, setDias] = useState(String(atual))
  const valor = Number(dias)
  const valido = Number.isInteger(valor) && valor >= PARADO_MIN && valor <= PARADO_MAX
  const save = useMutation({
    mutationFn: async (estoqueParadoDias: number) => (await apiClient.put<ClientConfig>('/configuracao-cliente', { estoqueParadoDias })).data,
    onSuccess: (next) => { queryClient.setQueryData(clientConfigKey, next); toast.success('Prazo do item parado salvo.') },
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    if (valido) save.mutate(valor)
  }
  return <section aria-labelledby="stock-idle-title" className="rounded-lg border border-border bg-surface p-4 md:p-5">
    <h2 id="stock-idle-title" className="text-sm font-semibold text-text-primary">Item parado no estoque</h2>
    <p className="mt-1 text-xs leading-5 text-text-secondary">Itens com saldo e sem nenhuma movimentação dentro deste prazo aparecem como parados na visão geral do estoque.</p>
    <form onSubmit={submit} noValidate>
      <label className="mt-4 grid w-fit gap-1.5 text-xs font-medium text-text-secondary">Dias
        <input type="number" inputMode="numeric" min={PARADO_MIN} max={PARADO_MAX} step={1} value={dias} aria-invalid={!valido || undefined} aria-describedby="stock-idle-help" onChange={(event) => setDias(event.target.value)} className="h-9 w-28 rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
      </label>
      <p id="stock-idle-help" className={`mt-1.5 text-[11px] ${valido ? 'text-text-muted' : 'text-danger'}`} role={valido ? undefined : 'alert'}>Entre {PARADO_MIN} e {PARADO_MAX} dias. Padrão: 90.</p>
      {save.isError ? <p role="alert" className="mt-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">{clientConfigErrorMessage(save.error)}</p> : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="max-w-xl text-[11px] leading-5 text-text-muted">A mudança vale para as próximas leituras da visão geral.</p>
        <button type="submit" disabled={!valido || valor === atual || save.isPending} className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-xs font-semibold text-bg-brand outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50">{save.isPending ? 'Salvando…' : 'Salvar prazo'}</button>
      </div>
    </form>
  </section>
}
