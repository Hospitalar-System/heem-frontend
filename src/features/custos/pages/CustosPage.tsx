import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { DatePicker } from '@/components/ui/DatePicker'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { useHospitals, useSectors } from '@/features/assets/api/assets'
import { useReportIndicators } from '@/features/dashboard/api/reports'
import { ExportBuilder } from '@/features/dashboard/components/ExportBuilder'
import { parseDecimal } from '@/lib/money'
import { endOfSystemDay, startOfSystemDay } from '@/lib/system-day'
import { custoErrorMessage, useConfiguracaoCustos, useSalvarConfiguracaoCustos } from '../api/custos'
import { CostIndicators } from '../components/CostIndicators'
import { CustosNav } from '../components/CustosNav'

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const isoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function primeiroDoAno() {
  const now = new Date()
  return { desde: isoDate(new Date(now.getFullYear(), 0, 1)), ate: isoDate(now) }
}

/**
 * Epic 32, menu Custos (só o Admin do Cliente): indicadores de custo do período (32.6), o relatório de custos e o limite
 * da razão custo/valor de aquisição. Componente isolado, fora do painel do Epic 31.
 */
export function CustosPage() {
  const inicial = primeiroDoAno()
  const [desde, setDesde] = useState(inicial.desde)
  const [ate, setAte] = useState(inicial.ate)
  const [hospitalId, setHospitalId] = useState('')
  const [setorId, setSetorId] = useState('')
  const hospitals = useHospitals()
  const sectors = useSectors(hospitalId, {}, Boolean(hospitalId))
  const invalidRange = !desde || !ate || desde > ate
  const indicators = useReportIndicators({ desde: startOfSystemDay(desde), ate: endOfSystemDay(ate), ...(hospitalId ? { hospitalId } : {}), ...(setorId ? { setorId } : {}) }, 'hospital')
  const custos = indicators.data?.custos

  return <AdminPageShell title="Custos" subtitle="Custos de manutenção, notas fiscais e indicadores">
    <CustosNav />
    <div className="space-y-5">
      <FilterBar label="Filtros de custos" className="items-end" dense>
        <label className="grid min-w-0 gap-1 text-xs text-text-secondary"><span>Desde</span><DatePicker size="sm" required aria-label="Data inicial" value={desde} max={ate || undefined} onChange={setDesde} /></label>
        <label className="grid min-w-0 gap-1 text-xs text-text-secondary"><span>Até</span><DatePicker size="sm" required aria-label="Data final" value={ate} min={desde || undefined} onChange={setAte} /></label>
        <label className="grid min-w-0 gap-1 text-xs text-text-secondary"><span>Hospital</span><Select size="sm" aria-label="Hospital" value={hospitalId} onChange={(next) => { setHospitalId(next); setSetorId('') }} options={[{ value: '', label: 'Todos' }, ...(hospitals.data ?? []).map((hospital) => ({ value: hospital.id, label: hospital.nome }))]} /></label>
        <label className="grid min-w-0 gap-1 text-xs text-text-secondary"><span>Setor</span><Select size="sm" aria-label="Setor" value={setorId} disabled={!hospitalId} onChange={setSetorId} options={[{ value: '', label: 'Todos' }, ...(sectors.data ?? []).map((sector) => ({ value: sector.id, label: sector.nome }))]} /></label>
        <ExportBuilder filters={{ desde, ate, hospitalId, setorId, invalidRange }} conteudos={['custos']} />
      </FilterBar>
      {invalidRange ? <p role="alert" className="text-xs text-danger">Informe um período válido: a data inicial deve ser anterior ou igual à data final.</p> : null}
      {indicators.isLoading ? <div aria-busy="true" aria-label="Carregando indicadores de custo" className="h-48 animate-pulse rounded-lg border border-border bg-surface" />
        : indicators.isError ? <p role="alert" className="rounded-lg border border-border bg-surface p-5 text-xs text-danger">{custoErrorMessage(indicators.error, 'Não foi possível carregar os indicadores de custo.')} <button type="button" onClick={() => void indicators.refetch()} className="font-medium text-primary hover:underline">Tentar novamente</button></p>
        : custos ? <CostIndicators data={custos} />
        : !invalidRange ? <p className="rounded-lg border border-dashed border-border bg-surface px-5 py-6 text-center text-xs text-text-muted">Os indicadores de custo ainda não vieram do servidor.</p> : null}
      <RazaoLimiteForm />
    </div>
  </AdminPageShell>
}

function RazaoLimiteForm() {
  const config = useConfiguracaoCustos()
  const salvar = useSalvarConfiguracaoCustos()
  const [percentual, setPercentual] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const atual = config.data ? numero.format(config.data.razaoLimite * 100) : ''
  const valor = percentual ?? atual

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    const n = parseDecimal(valor, 2) ?? Number.NaN
    if (!Number.isFinite(n) || n <= 0 || n > 1000) { setErro('Informe um percentual maior que 0 e até 1000%.'); return }
    try {
      await salvar.mutateAsync(Math.round(n * 100) / 10000)
      setPercentual(null)
      toast.success('Limite atualizado.')
    } catch (error) {
      setErro(custoErrorMessage(error))
    }
  }

  return <section aria-labelledby="razao-title" className="rounded-lg border border-border bg-surface px-5 py-4">
    <h2 id="razao-title" className="text-sm font-semibold text-text-primary">Limite de custo por equipamento</h2>
    <p className="mt-1 max-w-2xl text-xs text-text-muted">O equipamento entra em "Acima do limite" quando o custo de manutenção no período passa deste percentual do valor de aquisição. Padrão: 50%.</p>
    {/* O botão fica na mesma linha do campo, colado ao "%" (ajuste da Gislene). */}
    <form className="mt-3 grid justify-start gap-1 text-xs text-text-secondary" onSubmit={(event) => void submit(event)}>
      <label htmlFor="razao-limite">Percentual do valor de aquisição</label>
      <span className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5"><input id="razao-limite" inputMode="decimal" aria-label="Limite em percentual" value={valor} disabled={config.isLoading || salvar.isPending} onChange={(event) => setPercentual(event.target.value)} className="h-9 w-24 rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /><span className="text-sm text-text-secondary">%</span></span>
        <button type="submit" disabled={salvar.isPending || percentual === null} className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:cursor-not-allowed disabled:opacity-50">{salvar.isPending ? 'Salvando…' : 'Salvar limite'}</button>
      </span>
    </form>
    {config.isError ? <p role="alert" className="mt-2 text-xs text-danger">Não foi possível carregar o limite.</p> : null}
    {erro ? <p role="alert" className="mt-2 text-xs text-danger">{erro}</p> : null}
  </section>
}
