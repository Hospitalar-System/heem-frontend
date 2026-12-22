import { AlertTriangle, Check, ChevronDown, Pencil, Plus, PowerOff, Search, ShieldOff, UserRound, X } from 'lucide-react'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Pagination } from '@/components/ui/Pagination'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useFiltroLocal, soMinusculo } from '@/hooks/useFiltroLocal'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { PageAction } from '@/components/ui/PageAction'
import { Field, Modal } from '@/components/ui/Modal'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { useAnonymizeUserCpf, useDeactivateUser, useHospitalChoices, useOpenWorkOrderCounts, useSaveTenantUser, useSetUserHospitals, useTenantUser, useTenantUsersPage, useUserHospitalLinks, useUserHospitals } from '../api/users'
import { userSchema } from '../schemas/user.schema'
import type { TenantRole, TenantUser, TenantUserInput } from '../types'
import { FormSelect } from '@/components/ui/FormSelect'
import { type RowAction } from '@/components/ui/RowActionsMenu'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { NOME_PRODUTO } from '@/features/landing/brand'

const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const roles: Record<TenantRole, string> = { admin_cliente: 'Admin do Cliente', tecnico: 'Técnico', interno_hospital: 'Interno do Hospital' }

function getApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { detail?: string; code?: string } } }).response
    return response?.data?.detail ?? response?.data?.code ?? fallback
  }
  return fallback
}

export function UsersPage() {
  const pagination = usePaginationParams()
  // Paginação no servidor; a pesquisa por texto (o backend não filtra por nome/e-mail) vale para a página carregada.
  const users = useTenantUsersPage(pagination.apiParams)
  const items = useMemo(() => users.data?.items ?? [], [users.data])
  const total = users.data?.total ?? 0
  usePageClamp(pagination, users.data?.total, !users.isPlaceholderData)
  const hospitals = useHospitalChoices()
  const linkQueries = useUserHospitalLinks(items)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<'create' | TenantUser | null>(null)
  const [anonymizeTarget, setAnonymizeTarget] = useState<TenantUser | null>(null)
  const [anonymizeError, setAnonymizeError] = useState<string | null>(null)
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const canAnonymize = auth.user?.roles.some((role) => role === 'admin_cliente' || role === 'super_admin') ?? false
  const anonymizeCpf = useAnonymizeUserCpf()
  const deactivate = useDeactivateUser()
  const allReady = linkQueries.every((item) => !item.isLoading)
  const filtered = useFiltroLocal(items, (user) => `${user.nome} ${user.email} ${roles[user.role]}`, query, soMinusculo)
  const hospitalNameById = useMemo(() => new Map((hospitals.data ?? []).map((hospital) => [hospital.id, hospital.nome])), [hospitals.data])
  const indexById = useMemo(() => new Map(items.map((item, index) => [item.id, index])), [items])

  async function deactivateUser(user: TenantUser) {
    try { await deactivate.mutateAsync(user.id); toast.success('Usuário desativado.') } catch (error) { toast.error(getApiErrorMessage(error, 'Não foi possível desativar o usuário.')) }
  }

  function userActions(user: TenantUser): RowAction[] {
    const actions: RowAction[] = [{ label: 'Editar', icon: <Pencil size={14} />, onSelect: () => setModal(user) }]
    if (user.ativo) actions.push({ label: 'Desativar', icon: <PowerOff size={14} />, destructive: true, disabled: deactivate.isPending, onSelect: () => deactivateUser(user), confirm: { title: 'Desativar usuário?', description: `Desativar ${user.nome}? A pessoa perderá acesso ao ${NOME_PRODUTO}.`, confirmLabel: 'Desativar' } })
    if (canAnonymize && isTenantUserRole(user.role)) actions.push({ label: 'Anonimizar CPF', icon: <ShieldOff size={14} />, destructive: true, onSelect: () => setAnonymizeTarget(user) })
    return actions
  }

  async function anonymizeUserCpf(user: TenantUser) {
    setAnonymizeError(null)
    try {
      await anonymizeCpf.mutateAsync(user.id)
      toast.success('CPF anonimizado. Os dados do usuário foram atualizados.')
      setAnonymizeTarget(null)
    } catch (error) {
      setAnonymizeError(getApiErrorMessage(error, 'Não foi possível anonimizar o CPF.'))
    }
  }

  const userColumns: DataColumn<TenantUser>[] = [
    { key: 'nome', header: 'Nome', cell: (user) => <><div className="text-sm font-medium text-text-primary">{user.nome}</div><div className="mt-0.5 text-[11px] text-text-muted">{user.codigo}{user.role === 'tecnico' && user.crea ? ` · CREA ${user.crea}` : ''}</div></> },
    { key: 'email', header: 'E-mail', cell: (user) => <span className="break-all text-sm text-text-secondary">{user.email}</span> },
    { key: 'papel', header: 'Papel', cell: (user) => <span className="text-sm text-text-primary">{roles[user.role] ?? user.role}</span> },
    { key: 'hospitais', header: 'Hospitais', className: 'max-w-[240px]', cell: (user) => {
      const index = indexById.get(user.id) ?? -1
      const names = (linkQueries[index]?.data ?? []).map((id) => hospitalNameById.get(id)).filter(Boolean)
      return <span className="text-sm text-text-secondary">{linkQueries[index]?.isLoading ? 'Carregando…' : names.length ? names.join(', ') : '—'}</span>
    } },
    { key: 'status', header: 'Status', cell: (user) => <StatusBadge tone={user.ativo ? 'success' : 'neutral'}>{user.ativo ? 'Ativo' : 'Inativo'}</StatusBadge> },
  ]
  return <AdminPageShell sideNav={<SettingsNav />} title="Usuários & Papéis" subtitle="Acessos do tenant" action={<PageAction onClick={() => setModal('create')} collapseLabelOnMobile>Convidar usuário</PageAction>}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-text-secondary">{total} usuários</p><label className="relative block w-full sm:w-64"><Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Pesquisar usuários" placeholder="Pesquisar usuários" className={`${inputClass} pl-9`} /></label></div>
    <DataTable
      label="Usuários"
      columns={userColumns}
      rows={filtered}
      getRowId={(user) => user.id}
      rowActions={userActions}
      rowLabel={(user) => user.nome}
      minWidth="640px"
      mobileCard={(user) => <span className="block min-w-0 break-words"><span className="flex flex-wrap items-center gap-2 text-sm font-medium text-text-primary">{user.nome}<StatusBadge tone={user.ativo ? 'success' : 'neutral'}>{user.ativo ? 'Ativo' : 'Inativo'}</StatusBadge></span><span className="mt-1 block break-all text-text-secondary">{user.email}</span><span className="mt-0.5 block text-[11px] text-text-muted">{roles[user.role] ?? user.role} · {user.codigo}</span></span>}
      isLoading={users.isLoading}
      loadingLabel="Carregando usuários"
      error={users.isError ? { message: 'Não foi possível carregar os usuários.', onRetry: () => void users.refetch() } : null}
      empty={{
        icon: <UserRound />,
        title: query || total > 0 ? 'Nenhum resultado' : 'Nenhum usuário cadastrado',
        description: query ? 'Ajuste a pesquisa e tente novamente.' : 'Crie um registro de usuário para configurar o acesso ao tenant.',
        action: query ? undefined : <PageAction onClick={() => setModal('create')} fullWidthMobile>Convidar usuário</PageAction>,
      }}
    />
    {!users.isLoading && !users.isError ? <>
      {query && total > 0 ? <p className="mt-2 text-[11px] text-text-muted">A pesquisa filtra apenas os usuários desta página.</p> : null}
      <Pagination className="mt-3 rounded-lg border border-border bg-surface" page={pagination.page} size={pagination.size} total={total} onPageChange={pagination.setPage} onSizeChange={pagination.setSize} />
    </> : null}
    {modal && <UserForm user={modal === 'create' ? undefined : modal} hospitals={hospitals.data ?? []} hospitalsLoading={hospitals.isLoading} onClose={() => setModal(null)} onSaved={() => setModal(null)} />}
    {anonymizeTarget && <AnonymizeCpfModal user={anonymizeTarget} busy={anonymizeCpf.isPending} error={anonymizeError} onClose={() => setAnonymizeTarget(null)} onConfirm={() => void anonymizeUserCpf(anonymizeTarget)} />}
    {!allReady && items.length ? <span className="sr-only" aria-live="polite">Carregando vínculos de hospitais</span> : null}
  </AdminPageShell>
}

function AnonymizeCpfModal({ user, busy, error, onClose, onConfirm }: { user: TenantUser; busy: boolean; error: string | null; onClose: () => void; onConfirm: () => void }) {
  const [confirmation, setConfirmation] = useState('')
  const matchesName = confirmation.trim() === user.nome.trim()

  return <Modal title="Anonimizar CPF" description="Esta ação é irreversível e não pode ser desfeita." onClose={onClose} busy={busy}>
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
      <div className="flex gap-3 rounded-md border border-danger/30 bg-danger/10 p-3 text-sm"><AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" /><p className="text-text-primary">O CPF de <strong>{user.nome}</strong> ({user.email}) será anonimizado permanentemente.</p></div>
      <label className="block space-y-1.5 text-xs font-medium text-text-secondary"><span>Digite o nome do usuário para confirmar: <strong className="text-text-primary">{user.nome}</strong></span><input autoFocus value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={busy} autoComplete="off" className="h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" aria-label="Confirmação do nome do usuário" /></label>
      {confirmation.length > 0 && !matchesName && <p role="status" className="text-xs text-danger">O nome digitado não corresponde ao usuário.</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={busy} onClick={onClose} className="h-9 rounded-md border border-border px-3 text-xs">Cancelar</button><button type="button" disabled={!matchesName || busy} onClick={onConfirm} className="h-9 rounded-md bg-danger px-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Anonimizando…' : 'Anonimizar CPF'}</button></div>
    </div>
  </Modal>
}

function isTenantUserRole(role: string): role is TenantRole {
  return role === 'admin_cliente' || role === 'tecnico' || role === 'interno_hospital'
}

function UserForm({ user, hospitals, hospitalsLoading, onClose, onSaved }: { user?: TenantUser; hospitals: { id: string; nome: string }[]; hospitalsLoading: boolean; onClose: () => void; onSaved: () => void }) {
  const [createdUser, setCreatedUser] = useState<TenantUser>()
  const [serverError, setServerError] = useState<string | null>(null)
  const activeUser = user ?? createdUser
  const detail = useTenantUser(activeUser?.id ?? '')
  const existingLinks = useUserHospitals(activeUser?.id ?? '')
  const save = useSaveTenantUser()
  const linkMutation = useSetUserHospitals()
  const [selected, setSelected] = useState<string[]>([])
  const selectedSet = useMemo(() => new Set(selected), [selected])
  const hospitalById = useMemo(() => new Map(hospitals.map((item) => [item.id, item])), [hospitals])
  const form = useForm<TenantUserInput>({ resolver: zodResolver(userSchema), values: activeUser ? { codigo: detail.data?.codigo ?? activeUser.codigo, nome: detail.data?.nome ?? activeUser.nome, email: detail.data?.email ?? activeUser.email, role: detail.data?.role ?? activeUser.role, crea: detail.data?.crea ?? activeUser.crea ?? '' } : { codigo: '', nome: '', email: '', role: 'tecnico', crea: '' } })
  const isTecnico = form.watch('role') === 'tecnico'
  useEffect(() => { if (user && existingLinks.data) setSelected(existingLinks.data) }, [user, existingLinks.data])

  const removed = (existingLinks.data ?? []).filter((id) => !selected.includes(id))
  const openOrders = useOpenWorkOrderCounts(activeUser?.id ?? '', user?.role === 'tecnico' ? removed : [])

  function toggle(hospitalId: string) { setSelected((current) => current.includes(hospitalId) ? current.filter((id) => id !== hospitalId) : [...current, hospitalId]) }
  const submit = form.handleSubmit(async (data) => {
    setServerError(null)
    try {
      const saved = activeUser ?? await save.mutateAsync({ data })
      if (!user && !createdUser) setCreatedUser(saved)
      const userId = saved.id
      const before = existingLinks.data ?? []
      const operations = activeUser ? [
        ...selected.filter((id) => !before.includes(id)).map((hospitalId) => ({ hospitalId, attach: true })),
        ...before.filter((id) => !selected.includes(id)).map((hospitalId) => ({ hospitalId, attach: false })),
      ] : selected.map((hospitalId) => ({ hospitalId, attach: true }))
      const results = await Promise.allSettled(operations.map((operation) => linkMutation.mutateAsync({ userId, ...operation })))
      const failures = results.filter((result) => result.status === 'rejected').length
      if (failures) {
        const message = `Usuário salvo, mas ${failures === 1 ? '1 vínculo de hospital não foi atualizado' : `${failures} vínculos de hospital não foram atualizados`}. Revise a seleção e tente novamente.`
        setServerError(message)
        toast.error(message)
        return
      }
      toast.success(user ? 'Usuário atualizado.' : 'Registro de usuário criado. O envio do convite pelo provedor ainda não está disponível.')
      onSaved()
    } catch (error) {
      const message = getApiErrorMessage(error, 'Não foi possível salvar o usuário.')
      setServerError(message)
      toast.error(message)
    }
  })

  const busy = save.isPending || linkMutation.isPending
  const isExistingUser = Boolean(activeUser)
  return <Modal title={user ? 'Editar usuário' : createdUser ? 'Concluir vínculos do usuário' : 'Convidar usuário'} description={user ? 'Atualize o perfil e os hospitais vinculados.' : 'O registro será criado. O convite por e-mail depende da integração com o provedor de identidade.'} onClose={onClose} busy={busy}>
    <form onSubmit={submit} className="space-y-4">
      {serverError && <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{serverError}</p>}
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Código" error={form.formState.errors.codigo?.message}><input autoFocus={!user} className={inputClass} disabled={isExistingUser} {...form.register('codigo')} /></Field><Field label="Nome" error={form.formState.errors.nome?.message}><input autoFocus={Boolean(user)} className={inputClass} disabled={Boolean(createdUser)} {...form.register('nome')} /></Field></div>
      <Field label="E-mail" error={form.formState.errors.email?.message}><input type="email" autoComplete="email" className={inputClass} disabled={Boolean(createdUser)} {...form.register('email')} /></Field>
      <Field label="Papel"><FormSelect control={form.control} name="role" onValueChange={(value) => { if (value !== 'tecnico') form.setValue('crea', '') }} disabled={Boolean(createdUser)} options={Object.entries(roles).map(([value, label]) => ({ value, label }))} /></Field>
      {isTecnico && <Field label="CREA (opcional)" error={form.formState.errors.crea?.message}><input className={inputClass} autoComplete="off" disabled={Boolean(createdUser)} {...form.register('crea')} /></Field>}
      <div className="space-y-2"><span className="block text-xs font-medium text-text-secondary">Hospitais vinculados</span>{selected.length > 0 ? <ul className="flex flex-wrap gap-2">{selected.map((id) => { const hospital = hospitalById.get(id); return <li key={id} className="inline-flex items-center gap-1 rounded-md border border-border bg-bg px-2 py-1 text-xs">{hospital?.nome ?? 'Hospital'}<button type="button" aria-label={`Remover vínculo ${hospital?.nome ?? 'hospital'}`} onClick={() => toggle(id)} className="text-text-muted hover:text-danger"><X size={13} /></button></li> })}</ul> : <p className="text-xs text-text-muted">Nenhum hospital selecionado.</p>}
        <details className="group relative"><summary className="inline-flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-border px-3 text-xs text-text-secondary hover:bg-bg"><Plus size={14} /> Adicionar hospital <ChevronDown size={13} /></summary><div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-border bg-surface p-1 shadow-xl">{hospitalsLoading ? <p className="p-2 text-xs text-text-muted">Carregando hospitais…</p> : hospitals.length ? hospitals.map((hospital) => <button key={hospital.id} type="button" disabled={selectedSet.has(hospital.id)} onClick={() => toggle(hospital.id)} className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-xs hover:bg-bg disabled:opacity-50">{hospital.nome}{selectedSet.has(hospital.id) && <Check size={14} className="text-primary" />}</button>) : <p className="p-2 text-xs text-text-muted">Nenhum hospital disponível.</p>}</div></details></div>
      {openOrders.map((query, index) => query.data ? <p key={removed[index]} role="status" className="rounded-md border border-border bg-bg px-3 py-2 text-xs text-text-secondary">{query.data === 1 ? '1 OT aberta deste técnico' : `${query.data} OTs abertas deste técnico`} em {hospitals.find((item) => item.id === removed[index])?.nome ?? 'hospital removido'}. Ao desvincular, reatribua para outro técnico.</p> : null)}
      {detail.isError && <p role="alert" className="text-xs text-danger">Não foi possível obter os dados atualizados do usuário.</p>}{existingLinks.isError && <p role="alert" className="text-xs text-danger">Não foi possível obter os hospitais vinculados. Não altere os vínculos antes de tentar novamente.</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={busy} onClick={onClose} className="h-9 rounded-md border border-border px-3 text-xs">Cancelar</button><button type="submit" disabled={busy || detail.isLoading || detail.isError || (isExistingUser && (existingLinks.isLoading || existingLinks.isError)) || hospitalsLoading} className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50">{busy ? 'Salvando…' : user ? 'Salvar alterações' : createdUser ? 'Tentar vínculos novamente' : 'Criar usuário'}</button></div>
    </form>
  </Modal>
}
