import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownToLine, ArrowUpFromLine, Bell, ClipboardCheck } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { plural } from '@/lib/plural'
import { caminhoDoLocal, formatMoney, formatQtd, useLocaisEstoque, useVisaoGeralEstoque } from '../api/estoque'
import { AtencaoDoEstoque, CartaoNumero, ConsumoDoPeriodo, ConsumoPorEquipamento, ConsumoPorSetor, ItensParados, SaldoPorLocal } from '../components/VisaoGeralCards'
import { EstoqueNav } from '../components/EstoqueNav'
import { useEhAdminEstoque } from '../components/estoque-ui'
import { EntradaModal } from '../components/MovimentoModals'
import { RetiradaModal } from '../components/RetiradaModals'

const periodos = [{ value: '7', label: 'Últimos 7 dias' }, { value: '30', label: 'Últimos 30 dias' }, { value: '90', label: 'Últimos 90 dias' }]
const acaoClass = 'inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary'

/**
 * Story 36.2: a primeira aba do Estoque. Uma leitura só (`GET /estoque/visao-geral`) alimenta os números, o saldo por
 * local, o consumo e os itens parados; cada número, barra e item leva à tela de origem já filtrada. O técnico vê a mesma
 * tela sem valores em reais (o servidor não os envia); o interno não vê o menu do estoque.
 */
export function EstoqueVisaoGeralPage() {
  const isAdmin = useEhAdminEstoque()
  const [dias, setDias] = useState('30')
  const [localId, setLocalId] = useState('')
  const [entrada, setEntrada] = useState(false)
  const [retirando, setRetirando] = useState(false)
  const visao = useVisaoGeralEstoque({ dias: Number(dias), localId: localId || undefined })
  const locais = useLocaisEstoque()
  const mapaLocais = useMemo(() => new Map((locais.data ?? []).map((l) => [l.id, l])), [locais.data])
  const estado = { isPending: visao.isPending, isError: visao.isError, refetch: () => void visao.refetch() }
  const r = visao.data?.resumo
  // Sem resposta (carregando ou erro) o cartão segue o papel: o administrador não vê o cartão do técnico.
  const comValores = visao.data ? visao.data.comValores : isAdmin
  // Os atalhos levam o local filtrado junto (Story 36.2: abrir a origem já filtrada).
  const itensFiltrados = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams({ ...extra, ...(localId ? { localId } : {}) }).toString()
    return query ? `/estoque/itens?${query}` : '/estoque/itens'
  }
  const comLocal = (rota: string) => (localId ? `${rota}?${new URLSearchParams({ localId }).toString()}` : rota)

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Estoque" subtitle="Visão geral: o retrato do que você tem, usa e precisa repor">
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Ações rápidas">
      {isAdmin ? <button type="button" onClick={() => setEntrada(true)} className={acaoClass}><ArrowDownToLine size={14} aria-hidden="true" />Nova entrada</button> : null}
      <button type="button" onClick={() => setRetirando(true)} className={acaoClass}><ArrowUpFromLine size={14} aria-hidden="true" />Nova retirada</button>
      {isAdmin ? <Link to="/estoque/contagens?nova=1" className={acaoClass}><ClipboardCheck size={14} aria-hidden="true" />Nova contagem</Link> : null}
      {isAdmin ? <Link to={comLocal('/estoque/alertas')} className={acaoClass}><Bell size={14} aria-hidden="true" />Ir para os alertas</Link> : null}
    </div>

    <FilterBar label="Filtros da visão geral" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Período do consumo</span><Select size="sm" aria-label="Período do consumo" value={dias} onChange={setDias} options={periodos} /></label>
      <label className="min-w-0"><span className="sr-only">Filtrar por local</span><Select size="sm" aria-label="Filtrar por local" value={localId} onChange={setLocalId} options={[{ value: '', label: 'Todos os locais' }, ...(locais.data ?? []).map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapaLocais) }))]} /></label>
    </FilterBar>

    <div className="space-y-5">
      <section aria-label="Números principais" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
        <CartaoNumero rotulo="Abaixo do mínimo" valor={formatQtd(r?.itensAbaixoDoMinimo)} nota={(r?.itensAbaixoDoMinimo ?? 0) > 0 ? 'Precisa repor' : 'Tudo em dia'} tom={(r?.itensAbaixoDoMinimo ?? 0) > 0 ? 'warning' : 'success'} to={itensFiltrados({ abaixoDoMinimo: 'true' })} estado={estado} />
        <CartaoNumero rotulo="Lotes vencendo" valor={formatQtd(r?.lotesVencendo)} nota={(r?.lotesVencendo ?? 0) > 0 ? 'Use ou descarte antes' : 'Nenhum lote no prazo de aviso'} tom={(r?.lotesVencendo ?? 0) > 0 ? 'warning' : 'success'} to={isAdmin ? comLocal('/estoque/alertas') : undefined} estado={estado} />
        <CartaoNumero rotulo="Pendentes de devolução" valor={formatQtd(r?.retiradasPendentes)} nota={(r?.retiradasPendentes ?? 0) > 0 ? 'Itens com os técnicos' : 'Nada pendente'} tom={(r?.retiradasPendentes ?? 0) > 0 ? 'info' : 'success'} to={comLocal('/estoque/retiradas')} estado={estado} />
        {comValores
          ? <CartaoNumero rotulo="Valor em estoque" valor={formatMoney(r?.valorParado)} nota={(r?.itensSemCusto ?? 0) > 0 ? plural(r?.itensSemCusto ?? 0, 'item sem custo', 'itens sem custo') : 'Pelo custo médio'} tom={(r?.itensSemCusto ?? 0) > 0 ? 'warning' : 'neutral'} to={itensFiltrados()} estado={estado} />
          : <CartaoNumero rotulo="Itens parados" valor={formatQtd(visao.data?.parados.total)} nota={`Sem movimento há ${plural(visao.data?.parados.dias ?? 90, 'dia', 'dias')}`} tom={(visao.data?.parados.total ?? 0) > 0 ? 'warning' : 'success'} estado={estado} />}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <SaldoPorLocal data={visao.data} estado={estado} />
        <ConsumoDoPeriodo data={visao.data} estado={estado} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ConsumoPorSetor data={visao.data} estado={estado} />
        <ConsumoPorEquipamento data={visao.data} estado={estado} />
      </div>

      <AtencaoDoEstoque alertasTo={comLocal('/estoque/alertas')} data={visao.data} estado={estado} admin={isAdmin} />

      <ItensParados data={visao.data} estado={estado} />
    </div>

    {entrada && <EntradaModal onClose={() => setEntrada(false)} />}
    {retirando && <RetiradaModal onClose={() => setRetirando(false)} />}
  </AdminPageShell>
}
