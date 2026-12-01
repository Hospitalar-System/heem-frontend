import { FileText, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { Badge } from '@/components/ui/Badge'
import { DatePicker } from '@/components/ui/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { Pagination } from '@/components/ui/Pagination'
import { formatBRL, parseBRL } from '@/lib/money'
import { custoErrorMessage, enviarArquivoNota, lerXmlNota, useNotasFiscais, useRegistrarNota, type ItemNota } from '../api/custos'
import { CustosNav } from '../components/CustosNav'
import { formatCnpj, formatDateBr } from '../utils'

const fieldClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const labelClass = 'grid gap-1.5 text-xs font-medium text-text-secondary'
const primaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50'
const fileClass = 'text-xs text-text-secondary file:mr-3 file:h-9 file:rounded-md file:border file:border-border file:bg-bg file:px-3 file:text-xs file:font-medium file:text-text-primary'

const onlyDigits = (value: string) => value.replace(/\D/g, '')

/** Story 32.4: notas fiscais de entrada (só registro, sem SEFAZ). Só o Admin do Cliente. */
export function NotasFiscaisPage() {
  const [page, setPage] = useState(1)
  // 25 é um dos tamanhos do seletor (10, 25, 50); 20 deixava o seletor vazio ("Sel...")
  const [size, setSize] = useState(25)
  const [registrar, setRegistrar] = useState(false)
  const query = useNotasFiscais(page - 1, size)
  const notas = query.data?.items ?? []
  return <AdminPageShell title="Custos" subtitle="Notas fiscais de entrada">
    <CustosNav />
    <section aria-labelledby="notas-title" className="rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="notas-title" className="text-sm font-semibold text-text-primary">Notas fiscais de entrada</h2><p className="mt-1 text-xs text-text-muted">Registre com o XML da NF-e: os campos e os itens vêm dele. A nota pode dar entrada no estoque uma vez.</p></div>
        <button type="button" onClick={() => setRegistrar(true)} className={primaryButton}><Plus aria-hidden="true" size={14} />Registrar nota</button>
      </div>
      {query.isLoading ? <div aria-busy="true" aria-label="Carregando notas fiscais" className="mt-4 h-32 animate-pulse rounded-md bg-bg" />
        : query.isError ? <p role="alert" className="mt-4 text-xs text-danger">{custoErrorMessage(query.error, 'Não foi possível carregar as notas fiscais.')} <button type="button" onClick={() => void query.refetch()} className="font-medium text-primary hover:underline">Tentar novamente</button></p>
        : notas.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-border px-4 py-6 text-center text-xs text-text-muted">Nenhuma nota fiscal registrada.</p>
        : <ul className="mt-4 divide-y divide-border">{notas.map((nota) => <li key={nota.id}>
          <Link to={`/custos/notas/${nota.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-md px-1 py-3 outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary">
            <span className="min-w-0"><span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-text-primary"><FileText aria-hidden="true" size={14} />NF-e {nota.numero}/{nota.serie}{nota.entradaEstoqueEm ? <Badge variant="success">Entrada no estoque</Badge> : null}</span><span className="mt-0.5 block truncate text-xs text-text-secondary">{nota.nomeEmitente ?? formatCnpj(nota.cnpjEmitente)} · emitida em {formatDateBr(nota.dataEmissao)}</span></span>
            <span className="text-sm font-semibold tabular-nums text-text-primary">{formatBRL(nota.valorTotal)}</span>
          </Link>
        </li>)}</ul>}
      <Pagination className="mt-4" page={page} size={size} total={query.data?.total ?? 0} onPageChange={setPage} onSizeChange={(next) => { setSize(next); setPage(1) }} />
    </section>
    {registrar ? <RegistrarNotaModal onClose={() => setRegistrar(false)} /> : null}
  </AdminPageShell>
}

function RegistrarNotaModal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const registrar = useRegistrarNota()
  const [lendo, setLendo] = useState(false)
  const [xmlChave, setXmlChave] = useState<string | null>(null)
  const [itens, setItens] = useState<ItemNota[]>([])
  const [pdf, setPdf] = useState<File | null>(null)
  const [chaveAcesso, setChaveAcesso] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [nomeEmitente, setNomeEmitente] = useState('')
  const [numero, setNumero] = useState('')
  const [serie, setSerie] = useState('')
  const [dataEmissao, setDataEmissao] = useState('')
  const [valorTotal, setValorTotal] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function lerXml(file: File) {
    setErro(null)
    setLendo(true)
    try {
      const chave = await enviarArquivoNota(file)
      const lida = await lerXmlNota(chave)
      setXmlChave(chave)
      setItens(lida.itens ?? [])
      setChaveAcesso(lida.chaveAcesso ?? '')
      setCnpj(lida.cnpjEmitente ?? '')
      setNomeEmitente(lida.nomeEmitente ?? '')
      setNumero(lida.numero ?? '')
      setSerie(lida.serie ?? '')
      setDataEmissao(lida.dataEmissao ?? '')
      setValorTotal(lida.valorTotal === null || lida.valorTotal === undefined ? '' : String(lida.valorTotal.toFixed(2)).replace('.', ','))
    } catch (error) {
      setXmlChave(null)
      setItens([])
      setErro(custoErrorMessage(error, 'Não foi possível ler o XML.'))
    } finally {
      setLendo(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro(null)
    const valor = parseBRL(valorTotal)
    if (valor === null) { setErro('Valor total inválido: use reais com até 2 casas.'); return }
    if (onlyDigits(chaveAcesso).length !== 44) { setErro('A chave de acesso tem 44 dígitos.'); return }
    if (onlyDigits(cnpj).length !== 14) { setErro('O CNPJ tem 14 dígitos.'); return }
    try {
      const pdfChave = pdf ? await enviarArquivoNota(pdf) : null
      const nota = await registrar.mutateAsync({ chaveAcesso: onlyDigits(chaveAcesso), cnpjEmitente: onlyDigits(cnpj), nomeEmitente: nomeEmitente.trim() || null, numero: numero.trim(), serie: serie.trim(), dataEmissao, valorTotal: valor, xmlChave, pdfChave })
      toast.success('Nota fiscal registrada.')
      onClose()
      navigate(`/custos/notas/${nota.id}`)
    } catch (error) {
      setErro(custoErrorMessage(error))
    }
  }

  const pending = registrar.isPending || lendo
  return <Modal title="Registrar nota fiscal" description="Envie o XML da NF-e para preencher os campos e os itens. Sem o XML, a nota fica sem itens e não dá entrada no estoque." busy={pending} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <label className={labelClass}>XML da NF-e<input type="file" accept=".xml,text/xml,application/xml" disabled={pending} onChange={(event) => { const file = event.target.files?.[0]; if (file) void lerXml(file) }} className={fileClass} /></label>
      {lendo ? <p role="status" className="text-xs text-text-secondary">Lendo o XML…</p> : null}
      {xmlChave ? <p role="status" className="text-xs text-text-secondary">XML lido: {itens.length} {itens.length === 1 ? 'item' : 'itens'}. Confira os campos.</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={`${labelClass} sm:col-span-2`}>Chave de acesso<input required inputMode="numeric" maxLength={54} value={chaveAcesso} onChange={(event) => setChaveAcesso(event.target.value)} disabled={pending} className={`${fieldClass} font-mono text-xs`} /></label>
        <label className={labelClass}>CNPJ do fornecedor<input required inputMode="numeric" maxLength={18} value={cnpj} onChange={(event) => setCnpj(event.target.value)} disabled={pending} className={fieldClass} /></label>
        <label className={labelClass}>Fornecedor<input maxLength={150} value={nomeEmitente} onChange={(event) => setNomeEmitente(event.target.value)} disabled={pending} className={fieldClass} /></label>
        <label className={labelClass}>Número<input required maxLength={20} value={numero} onChange={(event) => setNumero(event.target.value)} disabled={pending} className={fieldClass} /></label>
        <label className={labelClass}>Série<input required maxLength={5} value={serie} onChange={(event) => setSerie(event.target.value)} disabled={pending} className={fieldClass} /></label>
        <div className={labelClass}><span id="nota-emissao">Data de emissão</span><DatePicker aria-labelledby="nota-emissao" required value={dataEmissao} onChange={setDataEmissao} disabled={pending} /></div>
        <label className={labelClass}>Valor total (R$)<input required inputMode="decimal" placeholder="0,00" value={valorTotal} onChange={(event) => setValorTotal(event.target.value)} disabled={pending} className={fieldClass} /></label>
      </div>
      <label className={labelClass}>PDF (DANFE, opcional)<input type="file" accept="application/pdf" disabled={pending} onChange={(event) => setPdf(event.target.files?.[0] ?? null)} className={fileClass} /></label>
      {erro ? <p role="alert" className="text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={pending} onClick={onClose} className={secondaryButton}>Cancelar</button>
        <button type="submit" disabled={pending || !chaveAcesso || !cnpj || !numero || !serie || !dataEmissao || !valorTotal} className={primaryButton}>{registrar.isPending ? 'Registrando…' : 'Registrar'}</button>
      </div>
    </form>
  </Modal>
}
