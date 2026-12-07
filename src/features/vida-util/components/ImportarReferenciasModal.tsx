import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/Modal'
import { plural } from '@/lib/plural'
import { useCategories } from '@/features/assets/api/categories'
import { useLoteReferencias, vidaUtilErrorMessage, mensagemDoCodigo, type ResultadoLote } from '../api/vida-util'
import { converterPlanilha, decodificarCsv, MODELO_CSV, type PlanilhaLida } from '../utils/planilha'

const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'

function baixarModelo() {
  const url = URL.createObjectURL(new Blob([MODELO_CSV], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'modelo-vida-util.csv'
  a.click()
  URL.revokeObjectURL(url)
}

interface Relatorio { resultado: ResultadoLote; problemas: { linha: number; mensagem: string }[] }

/**
 * Cadastro por planilha (CSV): o arquivo é lido no navegador, a categoria vira o id pelo nome e as linhas válidas vão ao
 * servidor de uma vez (até 500). Linha com problema aparece no relatório com o número da linha da planilha.
 */
export function ImportarReferenciasModal({ onClose }: { onClose: () => void }) {
  const categorias = useCategories({})
  const lote = useLoteReferencias()
  const entrada = useRef<HTMLInputElement>(null)
  const [nomeArquivo, setNomeArquivo] = useState('')
  const [lida, setLida] = useState<PlanilhaLida | null>(null)
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null)
  const [erro, setErro] = useState('')

  async function escolher(arquivo: File | undefined) {
    setRelatorio(null)
    setErro('')
    if (!arquivo) return
    setNomeArquivo(arquivo.name)
    setLida(converterPlanilha(decodificarCsv(await arquivo.arrayBuffer()), categorias.data ?? []))
  }

  const validas = lida?.linhas.filter((l) => l.dados) ?? []
  const invalidas = lida?.linhas.filter((l) => l.erro) ?? []

  async function enviar() {
    setErro('')
    try {
      const resultado = await lote.mutateAsync(validas.map((l) => l.dados!))
      // o servidor numera as linhas que recebeu; aqui voltam para o número da planilha
      const doServidor = resultado.erros.map((e) => ({ linha: validas[e.linha - 1]?.linha ?? e.linha, mensagem: mensagemDoCodigo(e.codigo, 'O servidor recusou esta linha.') }))
      const problemas = [...invalidas.map((l) => ({ linha: l.linha, mensagem: l.erro! })), ...doServidor].sort((a, b) => a.linha - b.linha)
      setRelatorio({ resultado, problemas })
      toast.success(`${plural(resultado.criadas, 'criada', 'criadas')} e ${plural(resultado.atualizadas, 'atualizada', 'atualizadas')}.`)
    } catch (error) {
      setErro(vidaUtilErrorMessage(error, 'Não foi possível importar a planilha.'))
    }
  }

  return <Modal title="Importar por planilha" description="Uma referência por linha, em CSV. Se a marca, o modelo ou a categoria já têm referência, ela é atualizada." onClose={onClose} busy={lote.isPending}>
    <div className="space-y-4 text-xs">
      <div className="relative flex flex-wrap items-center gap-2">
        <button type="button" onClick={baixarModelo} className={secondaryButton}><Download size={14} aria-hidden="true" />Baixar modelo</button>
        <button type="button" onClick={() => entrada.current?.click()} disabled={lote.isPending || categorias.isPending} className={secondaryButton}><Upload size={14} aria-hidden="true" />Escolher arquivo CSV</button>
        <input ref={entrada} type="file" accept=".csv,text/csv" aria-label="Arquivo da planilha" className="sr-only" onChange={(e) => void escolher(e.target.files?.[0])} />
        {nomeArquivo ? <span className="text-text-secondary">{nomeArquivo}</span> : null}
      </div>
      <p className="text-[11px] leading-5 text-text-muted">Colunas: marca, modelo, categoria, vida_util_anos, fonte e observacao. Use marca e modelo, marca e categoria, ou só a categoria. No Excel, salve como "CSV (separado por vírgulas)".</p>

      {lida?.erroGeral ? <p role="alert" className="rounded-md border border-danger p-3 text-danger">{lida.erroGeral}</p> : null}
      {lida && !lida.erroGeral && !relatorio ? <p>{plural(validas.length, 'linha pronta', 'linhas prontas')} para importar{invalidas.length > 0 ? `, ${invalidas.length} com problema (não serão enviadas)` : ''}.</p> : null}
      {lida && !relatorio && invalidas.length > 0 ? <ul className="max-h-32 space-y-1 overflow-y-auto rounded-md border border-border p-2 text-danger">{invalidas.map((l) => <li key={l.linha}>Linha {l.linha}: {l.erro}</li>)}</ul> : null}

      {relatorio ? <div role="status" className="space-y-2 rounded-md border border-border p-3">
        <p className="font-medium text-text-primary">{plural(relatorio.resultado.criadas, 'criada', 'criadas')}, {plural(relatorio.resultado.atualizadas, 'atualizada', 'atualizadas')}, {relatorio.problemas.length} com problema.</p>
        {relatorio.problemas.length > 0 ? <ul className="max-h-32 space-y-1 overflow-y-auto text-danger">{relatorio.problemas.map((p) => <li key={`${p.linha}-${p.mensagem}`}>Linha {p.linha}: {p.mensagem}</li>)}</ul> : null}
      </div> : null}
      {erro ? <p role="alert" className="rounded-md border border-danger p-3 text-danger">{erro}</p> : null}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={lote.isPending} onClick={onClose} className="h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50">{relatorio ? 'Fechar' : 'Cancelar'}</button>
        {!relatorio ? <button type="button" disabled={lote.isPending || validas.length === 0} onClick={() => void enviar()} className={primaryButton}>{lote.isPending ? 'Importando…' : validas.length ? `Importar ${plural(validas.length, 'linha', 'linhas')}` : 'Importar linhas'}</button> : null}
      </div>
    </div>
  </Modal>
}
