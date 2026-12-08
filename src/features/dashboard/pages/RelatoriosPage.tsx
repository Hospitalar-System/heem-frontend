import { useMemo, useState } from 'react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { useHospitals, useSectors } from '@/features/assets/api/assets'
import { DatePicker } from '@/components/ui/DatePicker'
import { FilterBar } from '@/components/ui/FilterBar'
import { Select } from '@/components/ui/Select'
import { MOVIMENTACAO_ESTOQUE_CONTEUDO, ORCAMENTOS_CONTEUDO, POSICAO_PARQUE_CONTEUDO } from '../api/reports'
import { ExportBuilder } from '../components/ExportBuilder'
import { ReportsNav } from '../components/ReportsNav'
import { periodoDoMes } from '../components/report-period'

export function RelatoriosPage() {
  const inicial = useMemo(() => periodoDoMes(), [])
  const [desde, setDesde] = useState(inicial.desde)
  const [ate, setAte] = useState(inicial.ate)
  const [hospitalId, setHospitalId] = useState('')
  const [setorId, setSetorId] = useState('')
  // Story 24.4: com "Posição do parque" no gerador, a data de referência substitui o período: Desde e Até ficam desligados.
  const [exportContent, setExportContent] = useState('')
  const periodOff = exportContent === POSICAO_PARQUE_CONTEUDO
  // Story 30.8: a movimentação do estoque e os orçamentos não usam setor.
  const semSetor = exportContent === MOVIMENTACAO_ESTOQUE_CONTEUDO || exportContent === ORCAMENTOS_CONTEUDO
  const hospitals = useHospitals()
  const sectors = useSectors(hospitalId)
  const invalidRange = !desde || !ate || desde > ate

  return (
    <AdminPageShell help="relatorios" title="Relatórios & Indicadores" subtitle="Documentos para baixar">
      <ReportsNav />
      <div className="space-y-5">
        <FilterBar label="Filtros do relatório" className="items-end" dense>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Desde</span>
            <DatePicker size="sm" required aria-label="Data inicial" value={desde} max={ate || undefined} disabled={periodOff} onChange={setDesde} />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Até</span>
            <DatePicker size="sm" required aria-label="Data final" value={ate} min={desde || undefined} disabled={periodOff} onChange={setAte} />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Hospital</span>
            <Select size="sm" aria-label="Hospital" value={hospitalId} onChange={(next) => { setHospitalId(next); setSetorId('') }} options={[{ value: '', label: 'Todos' }, ...(hospitals.data ?? []).map((hospital) => ({ value: hospital.id, label: hospital.nome }))]} />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-text-secondary">
            <span>Setor</span>
            <Select size="sm" aria-label="Setor" value={setorId} disabled={!hospitalId || semSetor} onChange={setSetorId} options={[{ value: '', label: 'Todos' }, ...(sectors.data ?? []).map((sector) => ({ value: sector.id, label: sector.nome }))]} />
          </label>
          <ExportBuilder filters={{ desde, ate, hospitalId, setorId, invalidRange }} onContentChange={setExportContent} />
        </FilterBar>
        {invalidRange && <p role="alert" className="text-xs text-danger">Informe um período válido: a data inicial deve ser anterior ou igual à data final.</p>}
      </div>
    </AdminPageShell>
  )
}
