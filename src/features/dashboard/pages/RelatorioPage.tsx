import { ArrowLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { DatePicker } from '@/components/ui/DatePicker'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { useHospitals, useSectors } from '@/features/assets/api/assets'
import { ExportBuilder } from '../components/ExportBuilder'
import { ListaDeExportacoes } from '../components/ListaDeExportacoes'
import { usesPeriod, usesSector } from '../components/export-builder-model'
import { periodoDoMes } from '../components/report-period'
import { cartaoDoTipo, type CartaoDeRelatorio, type TipoDeRelatorio } from '../components/reports-catalog'
import { ROTA_RELATORIOS } from '../components/reports-routes'

/** Story 39.2: página de um relatório, com a descrição, só os filtros que ele usa e os formatos. */
export function RelatorioPage() {
  const { tipo } = useParams()
  const cartao = cartaoDoTipo(tipo)
  if (!cartao?.conteudo) return <Navigate to={ROTA_RELATORIOS} replace />
  return <Relatorio key={cartao.conteudo} cartao={cartao} conteudo={cartao.conteudo} />
}

function Relatorio({ cartao, conteudo }: { cartao: CartaoDeRelatorio; conteudo: TipoDeRelatorio }) {
  const inicial = useMemo(() => periodoDoMes(), [])
  const [desde, setDesde] = useState(inicial.desde)
  const [ate, setAte] = useState(inicial.ate)
  const [hospitalId, setHospitalId] = useState('')
  const [setorId, setSetorId] = useState('')
  const comPeriodo = usesPeriod(conteudo)
  // a campanha usa o hospital só para listar as campanhas; o setor não entra no pedido
  const comSetor = usesSector(conteudo) && conteudo !== 'campanha'
  const hospitals = useHospitals()
  const sectors = useSectors(comSetor ? hospitalId : '')
  const invalidRange = comPeriodo && (!desde || !ate || desde > ate)

  return (
    <AdminPageShell help="relatorios" tituloEmDuasLinhas title="Relatórios & Indicadores" subtitle={cartao.titulo}>
      <div className="max-w-5xl space-y-4">
        <Link to={ROTA_RELATORIOS} className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft aria-hidden="true" size={14} />Todos os relatórios</Link>
        <div>
          <h2 className="text-base font-semibold text-text-primary">{cartao.titulo}</h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">{cartao.descricao}</p>
        </div>
        <FilterBar label="Filtros do relatório" className="items-end" dense>
          {comPeriodo ? <>
            <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
              <span>Desde</span>
              <DatePicker size="sm" required aria-label="Data inicial" value={desde} max={ate || undefined} onChange={setDesde} />
            </label>
            <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
              <span>Até</span>
              <DatePicker size="sm" required aria-label="Data final" value={ate} min={desde || undefined} onChange={setAte} />
            </label>
          </> : null}
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Hospital</span>
            <Select size="sm" aria-label="Hospital" value={hospitalId} onChange={(next) => { setHospitalId(next); setSetorId('') }} options={[{ value: '', label: 'Todos' }, ...(hospitals.data ?? []).map((hospital) => ({ value: hospital.id, label: hospital.nome }))]} />
          </label>
          {comSetor ? <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Setor</span>
            <Select size="sm" aria-label="Setor" value={setorId} disabled={!hospitalId} onChange={setSetorId} options={[{ value: '', label: 'Todos' }, ...(sectors.data ?? []).map((sector) => ({ value: sector.id, label: sector.nome }))]} />
          </label> : null}
          <ExportBuilder filters={{ desde, ate, hospitalId, setorId, invalidRange }} conteudos={[conteudo]} semSeletorDeConteudo />
        </FilterBar>
        {invalidRange && <p role="alert" className="text-xs text-danger">Informe um período válido: a data inicial deve ser anterior ou igual à data final.</p>}
        <section aria-labelledby="exportacoes-do-tipo" className="space-y-3 pt-2">
          <h3 id="exportacoes-do-tipo" className="text-sm font-semibold text-text-primary">Já geradas</h3>
          <ListaDeExportacoes conteudo={conteudo} />
        </section>
      </div>
    </AdminPageShell>
  )
}
