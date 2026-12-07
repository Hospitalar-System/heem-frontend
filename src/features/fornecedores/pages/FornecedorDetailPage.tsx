import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, PowerOff } from 'lucide-react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useContratosPage } from '@/features/contratos/api/contratos'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { maskCnpj } from '@/lib/br-documents'
import { formatBRL } from '@/lib/money'
import { CAMPO_FORNECEDOR_LABEL, nomeDoFornecedor, useFornecedor, useFornecedorFicha, useFornecedorHistorico, type VinculoFornecedor } from '../api/fornecedores'
import { FornecedorFormModal } from '../components/FornecedorFormModal'
import { DesativarFornecedor } from './FornecedoresPage'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'

/** Uma aba da ficha. As de cotações (37.3) e contratos (38.1) entram acrescentando um item aqui. */
type Aba = { id: string; label: string; contagem?: number }

const SITUACAO_ORCAMENTO: Record<string, string> = { pendente: 'Pendente', aprovado: 'Aprovado', reprovado: 'Reprovado', vencido: 'Vencido', cancelado: 'Cancelado', escolhida: 'Escolhida', descartada: 'Descartada', vigente: 'Vigente', vencendo: 'Vencendo', encerrado: 'Encerrado' }

/** Story 37.1: ficha do fornecedor, com o que está ligado a ele (orçamentos e notas fiscais, gasto total) e o histórico. */
export function FornecedorDetailPage() {
  const { id = '' } = useParams()
  const fornecedor = useFornecedor(id)
  const ficha = useFornecedorFicha(id)
  const [aba, setAba] = useState('notas')
  const contratos = useContratosPage({ fornecedorId: id }, { pagina: 0, tamanho: 20 }, Boolean(id))
  const [editando, setEditando] = useState(false)
  const [desativando, setDesativando] = useState(false)
  const f = fornecedor.data
  const abas: Aba[] = [
    { id: 'notas', label: 'Notas fiscais', contagem: ficha.data?.notasFiscais },
    { id: 'orcamentos', label: 'Orçamentos', contagem: ficha.data?.orcamentos },
    { id: 'cotacoes', label: 'Cotações', contagem: ficha.data?.cotacoes },
    { id: 'contratos', label: 'Contratos', contagem: contratos.data?.total },
    { id: 'historico', label: 'Histórico' },
  ]

  return <AdminPageShell help="configuracoes" sideNav={<SettingsNav />} title={f ? nomeDoFornecedor(f) : 'Fornecedor'} subtitle="Ficha do fornecedor" action={f ? <button type="button" onClick={() => setEditando(true)} className={secondaryButton}><Pencil size={14} />Editar</button> : null}>
    <Link to="/settings/cadastros/fornecedores" className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-text-secondary outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={14} />Voltar para fornecedores</Link>
    {fornecedor.isLoading ? <div aria-busy="true" aria-label="Carregando fornecedor" className="h-48 animate-pulse rounded-lg border border-border bg-surface" />
      : fornecedor.isError || !f ? <p role="alert" className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">Não foi possível carregar o fornecedor. <button type="button" onClick={() => void fornecedor.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p>
      : <div className="space-y-5">
        <section aria-label="Dados do fornecedor" className="rounded-lg border border-border bg-surface p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><StatusBadge tone={f.ativo ? 'success' : 'neutral'}>{f.ativo ? 'Ativo' : 'Desativado'}</StatusBadge>{f.ativo ? <button type="button" onClick={() => setDesativando(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-danger hover:underline"><PowerOff size={13} />Desativar</button> : null}</div>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Razão social" value={f.razaoSocial} />
            <Info label="Nome fantasia" value={f.nomeFantasia || '—'} />
            <Info label="CNPJ" value={maskCnpj(f.cnpj)} />
            <Info label="Categoria" value={f.categoria || '—'} />
            <Info label="Contato" value={[f.contatoNome, f.contatoEmail, f.contatoTelefone].filter(Boolean).join(' · ') || '—'} />
            <Info label="Gasto total (notas fiscais)" value={ficha.data ? formatBRL(ficha.data.gastoTotal) : '—'} />
          </dl>
          {f.observacao ? <p className="mt-3 break-words text-xs text-text-secondary">{f.observacao}</p> : null}
        </section>
        <section aria-label="Vínculos do fornecedor">
          <div role="tablist" aria-label="Vínculos" className="-mx-1 mb-3 flex gap-1 overflow-x-auto border-b border-border px-1 pb-3">
            {abas.map((a) => <button key={a.id} type="button" role="tab" id={`aba-${a.id}`} aria-selected={aba === a.id} aria-controls={`painel-${a.id}`} onClick={() => setAba(a.id)} className={`inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary ${aba === a.id ? 'bg-primary/15 text-primary' : 'text-text-secondary hover:bg-surface hover:text-text-primary'}`}>{a.label}{a.contagem !== undefined ? ` (${a.contagem})` : ''}</button>)}
          </div>
          <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
            {aba === 'notas' ? <ListaVinculos carregando={ficha.isLoading} erro={ficha.isError} itens={ficha.data?.ultimasNotas ?? []} total={ficha.data?.notasFiscais ?? 0} vazio="Nenhuma nota fiscal ligada a este fornecedor." rotulo={(v) => `Nota ${v.rotulo ?? ''}`} link={(v) => `/custos/notas/${v.id}`} /> : null}
            {aba === 'orcamentos' ? <ListaVinculos carregando={ficha.isLoading} erro={ficha.isError} itens={ficha.data?.ultimosOrcamentos ?? []} total={ficha.data?.orcamentos ?? 0} vazio="Nenhum orçamento ligado a este fornecedor." rotulo={(v) => v.rotulo ?? 'Orçamento'} /> : null}
            {aba === 'cotacoes' ? <ListaVinculos carregando={ficha.isLoading} erro={ficha.isError} itens={ficha.data?.ultimasCotacoes ?? []} total={ficha.data?.cotacoes ?? 0} vazio="Nenhuma cotação deste fornecedor." rotulo={(v) => `Requisição ${v.rotulo ?? ''}`} /> : null}
            {aba === 'contratos' ? <ListaVinculos carregando={contratos.isLoading} erro={contratos.isError} itens={(contratos.data?.items ?? []).map((c) => ({ id: c.id, rotulo: c.identificacao, data: c.vigenciaFim, situacao: c.situacao }))} total={contratos.data?.total ?? 0} vazio="Nenhum contrato de manutenção com este fornecedor." rotulo={(v) => v.rotulo ?? 'Contrato'} link={(v) => `/settings/cadastros/contratos/${v.id}`} /> : null}
            {aba === 'historico' ? <HistoricoFornecedor id={f.id} /> : null}
          </div>
        </section>
      </div>}
    {editando && f ? <FornecedorFormModal fornecedor={f} onClose={() => setEditando(false)} /> : null}
    {desativando && f ? <DesativarFornecedor fornecedor={f} onClose={() => setDesativando(false)} /> : null}
  </AdminPageShell>
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  return <div className="min-w-0"><dt className="text-[11px] uppercase text-text-muted">{label}</dt><dd className="mt-1 break-words font-medium text-text-primary">{value}</dd></div>
}

function ListaVinculos({ carregando, erro, itens, total, vazio, rotulo, link }: { carregando: boolean; erro: boolean; itens: VinculoFornecedor[]; total: number; vazio: string; rotulo: (v: VinculoFornecedor) => string; link?: (v: VinculoFornecedor) => string }) {
  if (carregando) return <div aria-busy="true" aria-label="Carregando vínculos" className="h-24 animate-pulse rounded-lg border border-border bg-surface" />
  if (erro) return <p role="alert" className="text-xs text-danger">Não foi possível carregar os vínculos.</p>
  if (itens.length === 0) return <p className="rounded-lg border border-dashed border-border p-4 text-sm text-text-secondary">{vazio}</p>
  return <div>
    <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
      {itens.map((v) => <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
        <span className="min-w-0 break-words font-medium text-text-primary">{link ? <Link to={link(v)} className="underline decoration-dotted underline-offset-4 hover:text-primary">{rotulo(v)}</Link> : rotulo(v)}</span>
        <span className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">{v.situacao ? <StatusBadge tone="neutral">{SITUACAO_ORCAMENTO[v.situacao] ?? v.situacao}</StatusBadge> : null}{v.data ? <span className="tabular-nums">{data.format(new Date(`${v.data}T00:00:00Z`))}</span> : null}{v.valor !== null && v.valor !== undefined ? <span className="tabular-nums font-semibold text-text-primary">{formatBRL(v.valor)}</span> : null}</span>
      </li>)}
    </ul>
    {total > itens.length ? <p className="mt-2 text-[11px] text-text-muted">Mostrando os {itens.length} mais recentes de {total}.</p> : null}
  </div>
}

function HistoricoFornecedor({ id }: { id: string }) {
  const historico = useFornecedorHistorico(id)
  const usuarios = useTenantUsers()
  const nomes = useMemo(() => new Map((usuarios.data ?? []).map((u) => [u.id, u.nome])), [usuarios.data])
  if (historico.isLoading) return <div aria-busy="true" aria-label="Carregando histórico" className="h-24 animate-pulse rounded-lg border border-border bg-surface" />
  if (historico.isError) return <p role="alert" className="text-xs text-danger">Não foi possível carregar o histórico.</p>
  if (!historico.data?.length) return <p className="rounded-lg border border-dashed border-border p-4 text-sm text-text-secondary">Nenhuma alteração desde o cadastro.</p>
  const valor = (campo: string, v?: string | null) => v === null || v === undefined || v === '' ? '—' : campo === 'ativo' ? (v === 'true' ? 'Ativo' : 'Desativado') : campo === 'cnpj' ? maskCnpj(v) : v
  return <ul className="space-y-2">
    {historico.data.map((h, i) => <li key={`${h.campo}-${h.alteradoEm}-${i}`} className="rounded-lg border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
      <span className="font-medium text-text-primary">{CAMPO_FORNECEDOR_LABEL[h.campo] ?? h.campo}</span>: <span className="break-words">{valor(h.campo, h.valorAntigo)}</span> → <span className="break-words font-medium text-text-primary">{valor(h.campo, h.valorNovo)}</span>
      <span className="mt-0.5 block text-[11px] text-text-muted">{h.alteradoPor ? nomes.get(h.alteradoPor) ?? 'Usuário' : 'Sistema'} · {dataHora.format(new Date(h.alteradoEm))}</span>
    </li>)}
  </ul>
}
