import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiClient } from '@/lib/axios'
import { clientConfigErrorMessage, clientConfigKey, type ClientConfig } from '../api/client-config'

export const VENCIMENTO_MIN = 1
export const VENCIMENTO_MAX = 365

/** Story 30.6: lote que vence nos próximos N dias entra no alerta do estoque (1 a 365, padrão 30). */
export function StockExpirySection({ config }: { config: ClientConfig }) {
  const queryClient = useQueryClient()
  const atual = config.estoqueVencimentoDias ?? 30
  const [dias, setDias] = useState(String(atual))
  const valor = Number(dias)
  const valido = Number.isInteger(valor) && valor >= VENCIMENTO_MIN && valor <= VENCIMENTO_MAX
  const save = useMutation({
    mutationFn: async (estoqueVencimentoDias: number) => (await apiClient.put<ClientConfig>('/configuracao-cliente', { estoqueVencimentoDias })).data,
    onSuccess: (next) => { queryClient.setQueryData(clientConfigKey, next); toast.success('Prazo do aviso de vencimento salvo.') },
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    if (valido) save.mutate(valor)
  }
  return <section aria-labelledby="stock-expiry-title" className="rounded-lg border border-border bg-surface p-4 md:p-5">
    <h2 id="stock-expiry-title" className="text-sm font-semibold text-text-primary">Aviso de vencimento do estoque</h2>
    <p className="mt-1 text-xs leading-5 text-text-secondary">Lotes com saldo que vencem dentro deste prazo aparecem nos alertas do estoque. Lotes já vencidos continuam no alerta até serem baixados.</p>
    <form onSubmit={submit} noValidate className="mt-4 flex flex-wrap items-end gap-3">
      <label className="grid gap-1.5 text-xs font-medium text-text-secondary">Dias
        <input type="number" inputMode="numeric" min={VENCIMENTO_MIN} max={VENCIMENTO_MAX} step={1} value={dias} aria-invalid={!valido || undefined} onChange={(event) => setDias(event.target.value)} className="h-9 w-28 rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
      </label>
      <button type="submit" disabled={!valido || valor === atual || save.isPending} className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-xs font-semibold text-bg-brand outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50">{save.isPending ? 'Salvando…' : 'Salvar prazo'}</button>
    </form>
    {!valido ? <p role="alert" className="mt-2 text-xs text-danger">Use de {VENCIMENTO_MIN} a {VENCIMENTO_MAX} dias.</p> : null}
    {save.isError ? <p role="alert" className="mt-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">{clientConfigErrorMessage(save.error)}</p> : null}
  </section>
}
