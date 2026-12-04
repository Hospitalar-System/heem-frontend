import { CheckCircle2, ChevronRight, Circle, X } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiClient } from '@/lib/axios'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'

/** Story 34.1: GET /me/primeiros-passos (só o Admin do Cliente). */
export interface PrimeirosPassos {
  itens: { chave: string; titulo: string; feito: boolean }[]
  feitos: number
  total: number
  concluido: boolean
  oculto: boolean
  /** Nem concluído nem oculto. */
  mostrar: boolean
}

const key = ['primeiros-passos'] as const

/** Tela de cada passo (as chaves vêm do backend; chave nova sem rota fica sem link). */
const rotas: Record<string, string> = {
  hospital: '/hospitals',
  setores: '/hospitals',
  equipamentos: '/assets',
  checklist: '/checklists',
  plano_preventivo: '/work-orders/rotinas',
  usuarios_tecnicos: '/settings/empresa/usuarios',
}

/**
 * Story 34.1: card "Primeiros passos" do administrador, com o progresso da configuração do cliente e a opção de ocultar.
 * Componente isolado: NÃO está no dashboard (Epic 31, do Leo). Some sozinho quando tudo estiver feito ou oculto.
 */
export function FirstStepsCard({ className = '' }: { className?: string }) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const isAdmin = auth.user?.roles.includes('admin_cliente') ?? false
  const client = useQueryClient()
  const query = useQuery({ queryKey: key, enabled: isAdmin, queryFn: async () => (await apiClient.get<PrimeirosPassos>('/me/primeiros-passos')).data })
  const ocultar = useMutation({
    mutationFn: async () => (await apiClient.put<PrimeirosPassos>('/me/primeiros-passos/oculto', { oculto: true })).data,
    onSuccess: (data) => {
      client.setQueryData(key, data)
      toast.success('Primeiros passos ocultos. Tudo continua disponível nos menus.')
    },
    onError: () => toast.error('Não foi possível ocultar agora. Tente novamente.'),
  })

  const data = query.data
  if (!isAdmin || !data?.mostrar) return null
  const percentual = data.total ? Math.round((data.feitos / data.total) * 100) : 0

  return <section aria-labelledby="first-steps-title" className={`rounded-lg border border-border bg-surface p-5 ${className}`}>
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 id="first-steps-title" className="text-sm font-semibold text-text-primary">Primeiros passos</h2>
        <p className="mt-1 text-xs text-text-muted">{data.feitos} de {data.total} feitos. Complete a configuração para tirar o máximo do sistema.</p>
      </div>
      <button type="button" disabled={ocultar.isPending} onClick={() => ocultar.mutate()} aria-label="Ocultar primeiros passos" className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"><X aria-hidden="true" size={14} />Ocultar</button>
    </div>
    <div role="progressbar" aria-label="Progresso dos primeiros passos" aria-valuemin={0} aria-valuemax={data.total} aria-valuenow={data.feitos} className="mt-3 h-2 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full bg-primary" style={{ width: `${percentual}%` }} /></div>
    <ol className="mt-3 divide-y divide-border">{data.itens.map((item) => {
      const rota = rotas[item.chave]
      const conteudo = <>
        {item.feito ? <CheckCircle2 aria-hidden="true" size={16} className="shrink-0 text-primary" /> : <Circle aria-hidden="true" size={16} className="shrink-0 text-text-muted" />}
        <span className={`min-w-0 flex-1 text-xs ${item.feito ? 'text-text-muted line-through' : 'font-medium text-text-primary'}`}>{item.titulo}</span>
        <span className="sr-only">{item.feito ? '(feito)' : '(pendente)'}</span>
        {!item.feito && rota ? <ChevronRight aria-hidden="true" size={14} className="text-text-muted" /> : null}
      </>
      return <li key={item.chave}>{!item.feito && rota
        ? <Link to={rota} className="flex min-h-10 items-center gap-2 rounded-md px-1 outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary">{conteudo}</Link>
        : <div className="flex min-h-10 items-center gap-2 px-1">{conteudo}</div>}</li>
    })}</ol>
  </section>
}
