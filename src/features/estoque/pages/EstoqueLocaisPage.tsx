import { useMemo, useState } from 'react'
import { MapPin, Pencil, PowerOff } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { PageAction } from '@/components/ui/PageAction'
import { FilterBar } from '@/components/ui/FilterBar'
import { Field, Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useHospitals, useSectors, useSectorsForHospitals } from '@/features/assets/api/assets'
import { caminhoDoLocal, getEstoqueErrorMessage, locaisEmArvore, TIPO_LOCAL_LABEL, useDesativarLocal, useLocaisEstoque, useSalvarLocal } from '../api/estoque'
import { EstoqueNav } from '../components/EstoqueNav'
import { inputClass, primaryButton, secondaryButton, useEhAdminEstoque } from '../components/estoque-ui'
import type { LocalEstoque, TipoLocal } from '../types'

const situacoes = [{ value: 'ativos', label: 'Ativos' }, { value: 'inativos', label: 'Inativos' }, { value: '', label: 'Todos' }]
const tipos = (Object.keys(TIPO_LOCAL_LABEL) as TipoLocal[]).map((value) => ({ value, label: TIPO_LOCAL_LABEL[value] }))
type Linha = { local: LocalEstoque; nivel: number }

export function EstoqueLocaisPage() {
  const isAdmin = useEhAdminEstoque()
  const [situacao, setSituacao] = useState('ativos')
  const [criando, setCriando] = useState(false)
  const [editando, setEditando] = useState<LocalEstoque | null>(null)
  const [desativando, setDesativando] = useState<LocalEstoque | null>(null)
  const locais = useLocaisEstoque()
  const hospitais = useHospitals()
  const hospitalIds = useMemo(() => [...new Set((locais.data ?? []).map((l) => l.hospitalId).filter((id): id is string => Boolean(id)))], [locais.data])
  const setores = useSectorsForHospitals(hospitalIds)
  const nomeHospital = useMemo(() => new Map((hospitais.data ?? []).map((h) => [h.id, h.nome])), [hospitais.data])
  const nomeSetor = useMemo(() => new Map((setores.data ?? []).map((s) => [s.id, s.nome])), [setores.data])
  const linhas = useMemo(() => {
    const filtrados = (locais.data ?? []).filter((l) => situacao === '' || l.ativo === (situacao === 'ativos'))
    return locaisEmArvore(filtrados)
  }, [locais.data, situacao])

  const columns: DataColumn<Linha>[] = [
    { key: 'nome', header: 'Local', essential: true, cell: ({ local, nivel }) => <span className="flex min-w-0 items-center gap-2" style={{ paddingLeft: `${nivel * 18}px` }}>{nivel > 0 ? <span aria-hidden="true" className="text-text-muted">└</span> : null}<span className="truncate text-sm font-medium text-text-primary">{local.nome}</span></span> },
    { key: 'tipo', header: 'Tipo', cell: ({ local }) => <span className="text-text-secondary">{TIPO_LOCAL_LABEL[local.tipo] ?? local.tipo}</span> },
    { key: 'hospital', header: 'Hospital', hideBelow: 'md', cell: ({ local }) => local.hospitalId ? <span className="text-text-secondary">{nomeHospital.get(local.hospitalId) ?? 'Hospital indisponível'}</span> : <StatusBadge tone="info">Do cliente</StatusBadge> },
    { key: 'setor', header: 'Setor', hideBelow: 'lg', cell: ({ local }) => <span className="text-text-secondary">{local.setorId ? nomeSetor.get(local.setorId) ?? '—' : '—'}</span> },
    { key: 'situacao', header: 'Situação', hideBelow: 'sm', cell: ({ local }) => <StatusBadge tone={local.ativo ? 'success' : 'neutral'}>{local.ativo ? 'Ativo' : 'Desativado'}</StatusBadge> },
  ]

  return <AdminPageShell help="estoque" tabs={<EstoqueNav />} title="Locais de estoque" subtitle="Almoxarifados, setores, veículos e outros locais, em hierarquia" action={isAdmin ? <PageAction onClick={() => setCriando(true)} collapseLabelOnMobile>Novo local</PageAction> : null}>
    <FilterBar label="Filtros de locais" className="mb-4">
      <label className="min-w-0"><span className="sr-only">Filtrar por situação</span><Select size="sm" aria-label="Filtrar por situação" value={situacao} onChange={setSituacao} options={situacoes} /></label>
    </FilterBar>
    <DataTable
      label="Locais de estoque"
      columns={columns}
      rows={linhas}
      getRowId={({ local }) => local.id}
      rowLabel={({ local }) => local.nome}
      rowActions={isAdmin ? ({ local }) => [
        { label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setEditando(local) },
        ...(local.ativo ? [{ label: 'Desativar', icon: <PowerOff size={14} />, destructive: true, onSelect: () => setDesativando(local) }] : []),
      ] : undefined}
      mobileCard={({ local, nivel }) => <>
        <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 font-semibold text-text-primary" style={{ paddingLeft: `${nivel * 14}px` }}>{nivel > 0 ? <span aria-hidden="true" className="mr-1 text-text-muted">└</span> : null}{local.nome}</span><StatusBadge tone={local.ativo ? 'success' : 'neutral'}>{local.ativo ? 'Ativo' : 'Desativado'}</StatusBadge></p>
        <p className="mt-0.5 text-text-muted" style={{ paddingLeft: `${nivel * 14}px` }}>{[TIPO_LOCAL_LABEL[local.tipo] ?? local.tipo, local.hospitalId ? nomeHospital.get(local.hospitalId) ?? 'Hospital' : 'Do cliente', local.setorId ? nomeSetor.get(local.setorId) : null].filter(Boolean).join(' · ')}</p>
      </>}
      isLoading={locais.isLoading}
      loadingLabel="Carregando locais"
      minWidth="680px"
      error={locais.isError ? { message: 'Não foi possível carregar os locais.', onRetry: () => void locais.refetch() } : null}
      empty={{
        icon: <MapPin />,
        title: situacao === 'ativos' ? 'Nenhum local ativo' : 'Nenhum local encontrado',
        description: 'Cadastre onde a equipe guarda os itens. Um local sem hospital é do cliente, como o almoxarifado central.',
        action: isAdmin ? <PageAction onClick={() => setCriando(true)} fullWidthMobile>Cadastrar local</PageAction> : undefined,
      }}
    />
    {criando && <LocalForm locais={locais.data ?? []} onClose={() => setCriando(false)} />}
    {editando && <LocalForm local={editando} locais={locais.data ?? []} onClose={() => setEditando(null)} />}
    {desativando && <DesativarLocal local={desativando} onClose={() => setDesativando(null)} />}
  </AdminPageShell>
}

function LocalForm({ local, locais, onClose }: { local?: LocalEstoque; locais: LocalEstoque[]; onClose: () => void }) {
  const salvar = useSalvarLocal()
  const hospitais = useHospitals()
  const [nome, setNome] = useState(local?.nome ?? '')
  const [tipo, setTipo] = useState<string>(local?.tipo ?? '')
  const [hospitalId, setHospitalId] = useState(local?.hospitalId ?? '')
  const [setorId, setSetorId] = useState(local?.setorId ?? '')
  const [paiId, setPaiId] = useState(local?.paiId ?? '')
  const [erro, setErro] = useState('')
  const setores = useSectors(hospitalId, {}, Boolean(hospitalId))
  const mapa = useMemo(() => new Map(locais.map((l) => [l.id, l])), [locais])
  // Pai: ativo, do mesmo hospital ou do cliente, e nunca o próprio local nem um descendente dele.
  const descendentes = useMemo(() => {
    if (!local) return new Set<string>()
    const out = new Set<string>([local.id])
    let mudou = true
    while (mudou) { mudou = false; for (const l of locais) if (l.paiId && out.has(l.paiId) && !out.has(l.id)) { out.add(l.id); mudou = true } }
    return out
  }, [local, locais])
  const pais = locais.filter((l) => l.ativo && !descendentes.has(l.id) && (!l.hospitalId || l.hospitalId === hospitalId))

  async function submit() {
    setErro('')
    if (!nome.trim()) { setErro('Informe o nome do local.'); return }
    if (!tipo) { setErro('Escolha o tipo do local.'); return }
    try {
      await salvar.mutateAsync({ id: local?.id, data: { nome: nome.trim(), tipo: tipo as TipoLocal, hospitalId: hospitalId || null, setorId: hospitalId && setorId ? setorId : null, paiId: paiId || null } })
      toast.success(local ? 'Local atualizado.' : 'Local cadastrado.')
      onClose()
    } catch (error) {
      const message = getEstoqueErrorMessage(error, 'Não foi possível salvar o local.')
      setErro(message)
      toast.error(message)
    }
  }

  return <Modal title={local ? 'Editar local' : 'Novo local'} description="Sem hospital, o local é do cliente (por exemplo, o almoxarifado central da prestadora)." onClose={onClose} busy={salvar.isPending}>
    <div className="space-y-4">
      <Field label="Nome"><input autoFocus className={inputClass} value={nome} onChange={(e) => setNome(e.target.value)} /></Field>
      <Field label="Tipo"><Select aria-label="Tipo" value={tipo} onChange={setTipo} placeholder="Selecione" options={tipos} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Hospital (opcional)"><Select aria-label="Hospital" value={hospitalId} onChange={(id) => { setHospitalId(id); setSetorId(''); const pai = paiId ? mapa.get(paiId) : undefined; if (pai?.hospitalId && pai.hospitalId !== id) setPaiId('') }} options={[{ value: '', label: 'Do cliente (sem hospital)' }, ...(hospitais.data ?? []).map((h) => ({ value: h.id, label: h.nome }))]} /></Field>
        <Field label="Setor (opcional)"><Select aria-label="Setor" value={setorId} onChange={setSetorId} disabled={!hospitalId} options={[{ value: '', label: hospitalId ? 'Sem setor' : 'Escolha o hospital' }, ...(setores.data ?? []).filter((s) => s.ativo !== false || s.id === setorId).map((s) => ({ value: s.id, label: s.nome }))]} /></Field>
      </div>
      <Field label="Dentro de (local pai, opcional)"><Select aria-label="Local pai" value={paiId} onChange={setPaiId} options={[{ value: '', label: 'Nenhum (local principal)' }, ...pais.map((l) => ({ value: l.id, label: caminhoDoLocal(l.id, mapa) }))]} /></Field>
      {erro ? <p role="alert" className="rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={salvar.isPending} onClick={() => void submit()} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar local'}</button></div>
    </div>
  </Modal>
}

function DesativarLocal({ local, onClose }: { local: LocalEstoque; onClose: () => void }) {
  const desativar = useDesativarLocal()
  async function confirmar() {
    try {
      await desativar.mutateAsync(local.id)
      toast.success(`Local "${local.nome}" desativado.`)
      onClose()
    } catch (error) {
      toast.error(getEstoqueErrorMessage(error, 'Não foi possível desativar o local.'))
    }
  }
  return <Modal title="Desativar local" description={`Desativar "${local.nome}"? O local deixa de receber entradas novas. Nada é apagado: o histórico e o saldo continuam visíveis.`} onClose={onClose} busy={desativar.isPending}>
    <div className="flex justify-end gap-2"><button type="button" disabled={desativar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={desativar.isPending} onClick={() => void confirmar()} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:opacity-50">{desativar.isPending ? 'Desativando…' : 'Desativar local'}</button></div>
  </Modal>
}
