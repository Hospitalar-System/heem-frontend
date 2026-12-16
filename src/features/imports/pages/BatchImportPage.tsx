import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Loader2, RefreshCw, Undo2, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { AdminPageShell } from '@/components/layout/AdminPageShell'
import { SettingsNav } from '@/features/settings/components/SettingsNav'
import { fetchImportTemplate, getImportRequestErrorMessage, isImportInProgress, useConfirmImport, useImportStatus, useSubmitImport, useUndoImport, type ImportResult } from '../api/imports'
import { ImportErrorsTable } from '../components/ImportErrorsTable'
import { batchImportErrorMessages, batchImportTypes, createBatchImportTemplate, formatFileSize, validateImportFile, type BatchImportType } from '../types'

const choiceClass = 'flex min-h-[76px] cursor-pointer items-start gap-3 rounded-md border border-border bg-surface p-3 outline-none transition-colors hover:bg-bg/60 has-[:checked]:border-primary has-[:checked]:bg-primary/5 focus-within:ring-2 focus-within:ring-primary'

export function BatchImportPage() {
  const [type, setType] = useState<BatchImportType>('hospitais')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [uploadPercent, setUploadPercent] = useState(0)
  const [templateError, setTemplateError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [started, setStarted] = useState<ImportResult | null>(null)
  const [conferir, setConferir] = useState(true)
  const [askUndo, setAskUndo] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const sending = useRef(false)
  const submit = useSubmitImport()
  const confirm = useConfirmImport()
  const undo = useUndoImport()
  const statusQuery = useImportStatus(started?.id ?? null, started ?? undefined)
  const result = statusQuery.data ?? started
  const inProgress = submit.isPending || confirm.isPending || (started !== null && isImportInProgress(result?.status))
  const finished = result !== null && !isImportInProgress(result.status)
  const awaiting = result?.status === 'aguardando_confirmacao'
  const canUndo = result?.status === 'concluido' && result.modo === 'gravar' && result.criados > 0 && result.tipo !== 'usuarios'
  const selectedType = batchImportTypes.find((item) => item.id === type)!

  function saveFile(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    URL.revokeObjectURL(url)
  }

  async function downloadExcelTemplate() {
    setTemplateError('')
    setDownloading(true)
    try {
      saveFile(await fetchImportTemplate(type), `modelo-${type}.xlsx`)
    } catch (error) {
      setTemplateError(getImportRequestErrorMessage(error))
    } finally {
      setDownloading(false)
    }
  }

  function downloadCsvTemplate() {
    saveFile(new Blob([createBatchImportTemplate(type)], { type: 'text/csv;charset=utf-8' }), `modelo-${type}.csv`)
  }

  function selectFile(nextFile?: File) {
    setFileError('')
    if (!nextFile) return
    const problem = validateImportFile(nextFile)
    if (problem) {
      setFile(null)
      setFileError(problem)
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    submit.reset()
    setFile(nextFile)
  }

  function startOver() {
    submit.reset()
    confirm.reset()
    undo.reset()
    setAskUndo(false)
    setStarted(null)
    setUploadPercent(0)
    removeFile()
  }

  function sendFile() {
    if (!file || sending.current) return
    sending.current = true
    setUploadPercent(0)
    submit.mutate({ tipo: type, arquivo: file, conferir, onUploadProgress: setUploadPercent }, {
      onSuccess: (created) => setStarted(created),
      onSettled: () => { sending.current = false },
    })
  }

  function removeFile() {
    setFile(null)
    setFileError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return <AdminPageShell sideNav={<SettingsNav />} title="Importação em lote" subtitle="Prepare planilhas Excel ou CSV para cadastro de dados">
    <div className="mx-auto max-w-4xl space-y-4">
      <section className="rounded-lg border border-border bg-surface p-4 md:p-5">
        <div className="mb-4 flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><FileSpreadsheet aria-hidden="true" size={17} /></span>
          <div><h2 className="text-sm font-semibold text-text-primary">O que deseja importar?</h2><p className="mt-1 text-xs text-text-secondary">Selecione o tipo de registro para baixar o modelo e preparar seu arquivo.</p></div>
        </div>
        <fieldset className="grid gap-2 md:grid-cols-3">
          <legend className="sr-only">Tipo de importação</legend>
          {batchImportTypes.map((item) => <label key={item.id} className={choiceClass}>
            <input type="radio" name="import-type" value={item.id} checked={type === item.id} onChange={() => { setType(item.id); setTemplateError(''); removeFile() }} disabled={inProgress} className="mt-0.5 accent-primary focus-visible:ring-2 focus-visible:ring-primary" />
            <span className="min-w-0"><span className="block text-xs font-semibold text-text-primary">{item.label}</span><span className="mt-1 block text-[11px] leading-4 text-text-secondary">{item.description}</span></span>
          </label>)}
        </fieldset>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-sm font-semibold text-text-primary">Modelo de {selectedType.label.toLocaleLowerCase('pt-BR')}</h2><p className="mt-1 text-xs text-text-secondary">Planilha Excel com as colunas, um exemplo e as instruções.</p></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void downloadExcelTemplate()} disabled={downloading} className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-bg px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"><Download aria-hidden="true" size={14} />Baixar modelo Excel</button>
            <button type="button" onClick={downloadCsvTemplate} className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-bg px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"><Download aria-hidden="true" size={14} />Modelo CSV</button>
          </div>
        </div>
        {templateError && <p role="alert" className="mt-2 text-xs text-danger">{templateError}</p>}
        <details className="mt-3 rounded-md border border-border bg-bg px-3 py-2">
          <summary className="cursor-pointer text-[11px] font-medium text-text-secondary">Colunas do modelo</summary>
          <p className="mt-2 break-words font-mono text-[11px] leading-5 text-text-muted">{selectedType.headers.join(';')}</p>
          {'requiredNote' in selectedType ? <p className="mt-2 text-xs leading-5 text-text-secondary">{selectedType.requiredNote}</p> : null}
          {type === 'equipamentos' ? <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-4 text-text-secondary">{Object.entries(batchImportErrorMessages).map(([code, message]) => <li key={code}><code className="text-text-primary">{code}</code>: {message}</li>)}</ul> : null}
        </details>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4 md:p-5">
        <div className="mb-3"><h2 className="text-sm font-semibold text-text-primary">Arquivo Excel ou CSV</h2><p className="mt-1 text-xs text-text-secondary">Escolha o arquivo correspondente ao modelo de {selectedType.label.toLocaleLowerCase('pt-BR')}.</p></div>
        <input ref={inputRef} type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Selecionar arquivo" onChange={(event) => selectFile(event.target.files?.[0])} className="sr-only" />
        {file ? <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-bg p-3">
          <FileSpreadsheet aria-hidden="true" size={18} className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-text-primary">{file.name}</span><span className="mt-0.5 block text-[11px] text-text-muted">{formatFileSize(file.size)}</span></span>
          <button type="button" onClick={removeFile} disabled={inProgress} aria-label="Remover arquivo" title="Remover arquivo" className="grid size-8 place-items-center rounded-md text-text-secondary hover:bg-surface hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><X aria-hidden="true" size={15} /></button>
        </div> : <button type="button" onClick={() => inputRef.current?.click()} disabled={inProgress} className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-bg px-4 py-5 text-center outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary">
          <Upload aria-hidden="true" size={18} className="text-text-secondary" /><span className="text-xs font-medium text-text-primary">Selecionar arquivo</span><span className="text-[11px] text-text-muted">Extensões aceitas: .xlsx e .csv</span>
        </button>}
        {fileError && <p role="alert" className="mt-2 text-xs text-danger">{fileError}</p>}
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <label className="mr-auto inline-flex items-center gap-2 text-xs text-text-primary"><input type="checkbox" checked={conferir} onChange={(event) => setConferir(event.target.checked)} disabled={inProgress || finished} className="accent-primary focus-visible:ring-2 focus-visible:ring-primary" /><span className="flex flex-col sm:flex-row sm:gap-2">Conferir antes de gravar<span className="text-text-muted">(nada é gravado até você confirmar)</span></span></label>
        {submit.isPending && <span className="text-xs text-text-secondary">Enviando arquivo… {uploadPercent}%</span>}
        <button type="button" onClick={sendFile} disabled={!file || inProgress || finished} aria-busy={submit.isPending} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-semibold text-bg-brand outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">{submit.isPending ? <Loader2 aria-hidden="true" size={14} className="animate-spin" /> : <Upload aria-hidden="true" size={14} />}Enviar para processamento</button>
      </div>
      {submit.isPending && <div role="progressbar" aria-label="Progresso do envio do arquivo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadPercent} className="h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full bg-primary transition-[width]" style={{ width: `${uploadPercent}%` }} /></div>}
      {submit.isError && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/5 p-3 text-xs text-danger">
        <span className="min-w-0 flex-1">{getImportRequestErrorMessage(submit.error)}</span>
        <button type="button" onClick={sendFile} className="inline-flex h-8 items-center gap-2 rounded-md border border-danger/40 px-3 font-medium outline-none hover:bg-danger/10 focus-visible:ring-2 focus-visible:ring-primary"><RefreshCw aria-hidden="true" size={13} />Tentar novamente</button>
      </div>}

      {result && <section aria-labelledby="import-result-title" className="space-y-4 rounded-lg border border-border bg-surface p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 id="import-result-title" className="text-sm font-semibold text-text-primary">Acompanhamento da importação</h2><p className="mt-1 text-xs text-text-secondary">Arquivo {file?.name ?? 'enviado'} · {selectedType.label}</p></div>
          {finished && <button type="button" onClick={startOver} className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-bg px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"><Upload aria-hidden="true" size={14} />Enviar outro arquivo</button>}
        </div>
        <div role="status" aria-live="polite" className="flex items-start gap-2 text-xs text-text-primary">
          {hasRowErrors(result) ? <AlertTriangle aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-[var(--warning)]" /> : isImportInProgress(result.status) ? <Loader2 aria-hidden="true" size={15} className="mt-0.5 shrink-0 animate-spin text-primary" /> : result.status === 'concluido' || result.status === 'aguardando_confirmacao' || result.status === 'desfeito' ? <CheckCircle2 aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-primary" /> : <AlertTriangle aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-danger" />}
          <span>{statusText(result)}</span>
        </div>
        <div role="progressbar" aria-label="Progresso do processamento" aria-valuemin={0} aria-valuemax={Math.max(result.total, 1)} aria-valuenow={Math.min(result.processadas, Math.max(result.total, 1))} className="h-1.5 overflow-hidden rounded-full bg-border"><div className={`h-full transition-[width] ${hasRowErrors(result) ? 'bg-[var(--warning)]' : 'bg-primary'}`} style={{ width: `${percent(result)}%` }} /></div>
        <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {[['Processadas', `${result.processadas.toLocaleString('pt-BR')} de ${result.total.toLocaleString('pt-BR')}`], [result.status === 'aguardando_confirmacao' ? 'Entram' : 'Criadas', result.criados], ['Ignoradas (já existentes)', result.ignorados], ['Com erro', result.comErro]].map(([label, value]) => <div key={label} className="rounded-md border border-border bg-bg p-3"><dt className="text-[11px] text-text-secondary">{label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums text-text-primary">{typeof value === 'number' ? value.toLocaleString('pt-BR') : value}</dd></div>)}
        </dl>
        {statusQuery.isError && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 p-3 text-xs text-danger">
          <span className="min-w-0 flex-1">Não foi possível atualizar o status. {getImportRequestErrorMessage(statusQuery.error)}</span>
          <button type="button" onClick={() => void statusQuery.refetch()} className="inline-flex h-8 items-center gap-2 rounded-md border border-danger/40 px-3 font-medium outline-none hover:bg-danger/10 focus-visible:ring-2 focus-visible:ring-primary"><RefreshCw aria-hidden="true" size={13} />Atualizar status</button>
        </div>}
        {awaiting && <div className="flex flex-col gap-3 rounded-md border border-border bg-bg p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 flex-1 text-xs text-text-secondary">Nada foi gravado ainda. Confira os números e as linhas com erro; confirme para gravar o que entra.</p>
          <button type="button" onClick={() => confirm.mutate(result.id, { onSuccess: () => void statusQuery.refetch() })} disabled={confirm.isPending || result.criados === 0} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-semibold text-bg-brand outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">{confirm.isPending ? <Loader2 aria-hidden="true" size={14} className="animate-spin" /> : <CheckCircle2 aria-hidden="true" size={14} />}Confirmar e gravar</button>
        </div>}
        {confirm.isError && <p role="alert" className="text-xs text-danger">{getImportRequestErrorMessage(confirm.error)}</p>}
        {canUndo && !askUndo && <button type="button" onClick={() => setAskUndo(true)} className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-bg px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"><Undo2 aria-hidden="true" size={14} />Desfazer esta importação</button>}
        {canUndo && askUndo && <div role="alert" className="flex flex-col gap-3 rounded-md border border-danger/30 bg-danger/5 p-3 text-xs text-text-primary sm:flex-row sm:items-center sm:justify-between">
          <span className="min-w-0 flex-1">Isto apaga os registros criados por esta importação que ainda não foram usados. O que já foi usado (chamados, ordens, setores ou equipamentos ligados a eles) permanece e será listado. Deseja continuar?</span>
          <span className="flex shrink-0 flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAskUndo(false)} disabled={undo.isPending} className="inline-flex h-8 items-center rounded-md border border-border bg-bg px-3 font-medium outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary">Cancelar</button>
            <button type="button" onClick={() => undo.mutate(result.id, { onSuccess: () => setAskUndo(false) })} disabled={undo.isPending} className="inline-flex h-8 items-center gap-2 rounded-md bg-danger px-3 font-semibold text-bg-brand outline-none focus-visible:ring-2 focus-visible:ring-primary">{undo.isPending && <Loader2 aria-hidden="true" size={13} className="animate-spin" />}Desfazer importação</button>
          </span>
        </div>}
        {undo.isError && <p role="alert" className="text-xs text-danger">{getImportRequestErrorMessage(undo.error)}</p>}
        {undo.data && (undo.data.permanecem.length > 0 || result.status !== 'desfeito') && <div role="status" className="rounded-md border border-border bg-bg p-3 text-xs text-text-primary">
          <p>{counted(undo.data.removidos, 'registro removido', 'registros removidos')}{undo.data.permanecem.length > 0 ? `; ${counted(undo.data.permanecem.length, 'permanece', 'permanecem')}:` : '.'}</p>
          {undo.data.permanecem.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-4 text-text-secondary">{undo.data.permanecem.map((item, index) => <li key={`${item.entidade}-${item.codigo ?? index}`}><span className="text-text-primary">{item.codigo ?? 'sem código'}</span> ({entityLabel(item.entidade)}): {undoReason(item.motivo)}</li>)}</ul>}
        </div>}
        {result.status === 'falhou' && <button type="button" onClick={() => void statusQuery.refetch()} className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-bg px-3 text-xs font-medium text-text-primary outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary"><RefreshCw aria-hidden="true" size={13} />Atualizar status</button>}
        <ImportErrorsTable errors={result.erros} inProgress={isImportInProgress(result.status)} truncated={result.errosTruncados} totalWithError={result.comErro} fileName={file?.name ?? 'importacao.csv'} preview={result.status === 'aguardando_confirmacao'} />
      </section>}
    </div>
  </AdminPageShell>
}

function hasRowErrors(result: ImportResult) {
  return (result.status === 'concluido' || result.status === 'aguardando_confirmacao') && result.comErro > 0
}

function entityLabel(entity: string) {
  const labels: Record<string, string> = { hospital: 'hospital', setor: 'setor', equipamento: 'equipamento', chamado: 'chamado', ordem_trabalho: 'ordem de trabalho' }
  return labels[entity] ?? entity
}

function undoReason(reason: string) {
  if (reason === 'JA_UTILIZADO') return 'já foi usado depois da importação.'
  if (reason === 'FORA_DO_ESCOPO') return 'pertence a um hospital fora do seu escopo.'
  return 'não pôde ser removido.'
}

function counted(value: number, singular: string, plural: string) {
  return `${value.toLocaleString('pt-BR')} ${value === 1 ? singular : plural}`
}

function percent(result: ImportResult) {
  if (result.status === 'concluido' || result.status === 'aguardando_confirmacao' || result.status === 'desfeito') return 100
  return result.total > 0 ? Math.min(100, Math.round((result.processadas / result.total) * 100)) : 0
}

function statusText(result: ImportResult) {
  const count = `${result.processadas.toLocaleString('pt-BR')} de ${result.total.toLocaleString('pt-BR')} linhas`
  switch (result.status) {
    case 'pendente': return 'Importação recebida e aguardando processamento.'
    case 'processando': return `Processando: ${count}.`
    case 'aguardando_confirmacao': return `Conferência pronta, nada foi gravado: ${counted(result.criados, 'linha entra', 'linhas entram')}, ${counted(result.ignorados, 'ignorada (já existente)', 'ignoradas (já existentes)')} e ${result.comErro.toLocaleString('pt-BR')} com erro.`
    case 'desfeito': return `Importação desfeita: ${counted(result.desfeitos, 'registro removido', 'registros removidos')}. O que já foi usado permanece.`
    case 'concluido': return result.comErro > 0
      ? `Importação concluída com erros: ${counted(result.criados, 'criada', 'criadas')}, ${counted(result.ignorados, 'ignorada', 'ignoradas')} e ${result.comErro.toLocaleString('pt-BR')} com erro. Corrija as linhas com erro e envie o arquivo de novo; linhas já criadas serão ignoradas.`
      : `Importação concluída com sucesso: ${counted(result.criados, 'criada', 'criadas')} e ${counted(result.ignorados, 'ignorada (já existente)', 'ignoradas (já existentes)')}.`
    case 'falhou': return `A importação falhou após ${count}. O que já foi processado foi mantido; o sistema pode tentar novamente. Atualize o status ou envie o arquivo de novo (linhas já criadas serão ignoradas).`
  }
}
