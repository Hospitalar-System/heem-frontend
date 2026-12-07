import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, Paperclip, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { useTenantUsers } from '@/features/tenants-users/api/users'
import { formatBRL } from '@/lib/money'
import { CAMPO_CONTRATO_LABEL, contratoErrorMessage, dataBr, periodicidadeLabel, situacaoContratoLabel, situacaoTone, tipoContratoLabel, useAnexarPdfContrato, useContrato, useContratoHistorico, type Contrato } from '../api/contratos'
import { CoberturaSection } from '../components/CoberturaSection'
import { ContratoFormModal } from '../components/ContratoFormModal'
import { EncerrarContrato } from './ContratosPage'

const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const MAX_PDF = 10 * 1024 * 1024

/** Story 38.1: ficha do contrato de manutenção: dados, PDF, histórico e (38.2) a cobertura. */
export function ContratoDetailPage() {
  const { id = '' } = useParams()
  const contrato = useContrato(id)
  const [editando, setEditando] = useState(false)
  const [encerrando, setEncerrando] = useState(false)
  const c = contrato.data
  const encerrado = c?.situacao === 'encerrado'

  return <AdminPageShell help="configuracoes" sideNav={<SettingsNav />} title={c ? c.identificacao : 'Contrato'} subtitle="Contrato de manutenção" action={c && !encerrado ? <button type="button" onClick={() => setEditando(true)} className={secondaryButton}><Pencil size={14} />Editar</button> : null}>
    <Link to="/settings/cadastros/contratos" className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-text-secondary outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={14} />Voltar para contratos</Link>
    {contrato.isLoading ? <div aria-busy="true" aria-label="Carregando contrato" className="h-48 animate-pulse rounded-lg border border-border bg-surface" />
      : contrato.isError || !c ? <p role="alert" className="rounded-lg border border-border bg-surface p-4 text-sm text-text-secondary">Não foi possível carregar o contrato. <button type="button" onClick={() => void contrato.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p>
      : <div className="space-y-5">
        <section aria-label="Dados do contrato" className="rounded-lg border border-border bg-surface p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2"><StatusBadge tone={situacaoTone(c.situacao)}>{situacaoContratoLabel(c.situacao)}</StatusBadge><span className="text-xs text-text-muted">{tipoContratoLabel(c.tipo)}</span></span>
            {!encerrado && !c.geridoPeloSla ? <button type="button" onClick={() => setEncerrando(true)} className="text-xs font-medium text-danger hover:underline">Encerrar contrato</button> : null}
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Hospital" value={c.hospitalNome ?? '—'} />
            <Info label="Fornecedor" value={c.fornecedorId ? <Link to={`/settings/cadastros/fornecedores/${c.fornecedorId}`} className="underline decoration-dotted underline-offset-4 hover:text-primary">{c.fornecedorNome ?? 'Ver ficha'}</Link> : '—'} />
            <Info label="Vigência" value={`${dataBr(c.vigenciaInicio)} a ${dataBr(c.vigenciaFim)}`} />
            <Info label="Valor" value={c.valor == null ? '—' : `${formatBRL(c.valor)} (${periodicidadeLabel(c.periodicidade).toLowerCase()})`} />
            <Info label="Renovação automática" value={c.renovacaoAutomatica ? 'Sim' : 'Não'} />
            <Info label="Aviso antes do fim" value={c.avisoDias == null ? 'Só 30, 15 e 7 dias' : `${c.avisoDias} dias (além de 30, 15 e 7)`} />
          </dl>
          {c.observacoes ? <p className="mt-3 break-words text-xs text-text-secondary">{c.observacoes}</p> : null}
          {c.geridoPeloSla ? <p className="mt-3 text-xs text-text-muted">Contrato de prestação de serviço: o valor é só informativo e não gera custo. Identificação e vigência mudam na aba Contrato de SLA da ficha do hospital.</p> : null}
        </section>
        {!c.geridoPeloSla ? <CoberturaSection contrato={c} /> : null}
        <PdfDoContrato contrato={c} bloqueado={encerrado} />
        <HistoricoContrato id={c.id} />
      </div>}
    {editando && c ? <ContratoFormModal contrato={c} onClose={() => setEditando(false)} /> : null}
    {encerrando && c ? <EncerrarContrato contrato={c} onClose={() => setEncerrando(false)} /> : null}
  </AdminPageShell>
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  return <div className="min-w-0"><dt className="text-[11px] uppercase text-text-muted">{label}</dt><dd className="mt-1 break-words font-medium text-text-primary">{value}</dd></div>
}

function PdfDoContrato({ contrato, bloqueado }: { contrato: Contrato; bloqueado: boolean }) {
  const anexar = useAnexarPdfContrato()
  const input = useRef<HTMLInputElement>(null)
  async function enviar(file: File | null) {
    if (file && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) { toast.error('Envie o contrato em PDF.'); return }
    if (file && file.size > MAX_PDF) { toast.error('O PDF tem no máximo 10 MB.'); return }
    try {
      await anexar.mutateAsync({ id: contrato.id, file })
      toast.success(file ? 'PDF do contrato anexado.' : 'PDF do contrato removido.')
    } catch (error) {
      toast.error(contratoErrorMessage(error, 'Não foi possível salvar o PDF.'))
    }
  }
  return <section aria-label="PDF do contrato" className="rounded-lg border border-border bg-surface p-4 md:p-5">
    <h2 className="text-sm font-semibold text-text-primary">PDF do contrato</h2>
    <div className="relative mt-3 flex flex-wrap items-center gap-3 text-xs">
      {contrato.pdfNome ? <>
        <span className="inline-flex min-w-0 items-center gap-1.5 text-text-primary"><FileText aria-hidden="true" size={14} className="shrink-0" />{contrato.pdfUrl ? <a href={contrato.pdfUrl} target="_blank" rel="noreferrer" className="truncate font-medium underline decoration-dotted underline-offset-4 hover:text-primary">{contrato.pdfNome}</a> : <span className="truncate">{contrato.pdfNome}</span>}</span>
        {!bloqueado ? <button type="button" disabled={anexar.isPending} onClick={() => void enviar(null)} className="inline-flex items-center gap-1 font-medium text-danger hover:underline disabled:opacity-50"><Trash2 size={12} />Remover</button> : null}
      </> : <span className="text-text-muted">Nenhum PDF anexado.</span>}
      {!bloqueado ? <>
        <input ref={input} type="file" accept="application/pdf,.pdf" aria-label="Escolher PDF do contrato" className="sr-only" onChange={(e) => { const file = e.target.files?.[0] ?? null; e.target.value = ''; if (file) void enviar(file) }} />
        <button type="button" disabled={anexar.isPending} onClick={() => input.current?.click()} className={secondaryButton}><Paperclip size={14} />{contrato.pdfNome ? 'Trocar PDF' : 'Anexar PDF'}</button>
      </> : null}
    </div>
  </section>
}

function HistoricoContrato({ id }: { id: string }) {
  const historico = useContratoHistorico(id)
  const usuarios = useTenantUsers()
  const nomes = useMemo(() => new Map((usuarios.data ?? []).map((u) => [u.id, u.nome])), [usuarios.data])
  const valor = (campo: string, v?: string | null) => {
    if (v === null || v === undefined || v === '') return '—'
    if (campo === 'renovacaoAutomatica' || campo === 'encerrado') return v === 'true' ? 'Sim' : 'Não'
    if (campo === 'vigenciaInicio' || campo === 'vigenciaFim') return dataBr(v)
    if (campo === 'periodicidade') return periodicidadeLabel(v)
    if (campo === 'fornecedorId') return 'Outro fornecedor'
    if (campo === 'valor') return formatBRL(v)
    return v
  }
  return <section aria-label="Histórico do contrato">
    <h2 className="mb-2 text-sm font-semibold text-text-primary">Histórico</h2>
    {historico.isLoading ? <div aria-busy="true" aria-label="Carregando histórico" className="h-24 animate-pulse rounded-lg border border-border bg-surface" />
      : historico.isError ? <p role="alert" className="text-xs text-danger">Não foi possível carregar o histórico.</p>
      : !historico.data?.length ? <p className="rounded-lg border border-dashed border-border p-4 text-sm text-text-secondary">Nenhuma alteração desde o cadastro.</p>
      : <ul className="space-y-2">{historico.data.map((h, i) => <li key={`${h.campo}-${h.alteradoEm}-${i}`} className="rounded-lg border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
        <span className="font-medium text-text-primary">{CAMPO_CONTRATO_LABEL[h.campo] ?? h.campo}</span>: <span className="break-words">{valor(h.campo, h.valorAntigo)}</span> → <span className="break-words font-medium text-text-primary">{valor(h.campo, h.valorNovo)}</span>
        <span className="mt-0.5 block text-[11px] text-text-muted">{h.alteradoPor ? nomes.get(h.alteradoPor) ?? 'Usuário' : 'Sistema'} · {dataHora.format(new Date(h.alteradoEm))}</span>
      </li>)}</ul>}
  </section>
}
