import { Download, FileText } from 'lucide-react'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { usePageClamp, usePaginationParams } from '@/hooks/usePaginationParams'
import { useMinhasExportacoes, type ExportacaoItem } from '../api/exportacoes'
import { exportContentLabels } from './export-builder-model'
import { temaLabel } from './reports-themes'

const outros: Record<string, string> = { laudo_ot: 'Laudo da OT', comprovante_chamado: 'Comprovante do chamado', dossie_equipamento: 'Dossiê do equipamento' }
const situacoes = { pendente: { texto: 'Gerando', tom: 'warning' }, concluido: { texto: 'Pronta', tom: 'success' }, falhou: { texto: 'Falhou', tom: 'danger' } } as const
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function nomeDoRelatorio(item: ExportacaoItem) {
  const nome = (exportContentLabels as Record<string, string>)[item.conteudo] ?? outros[item.conteudo] ?? 'Documento'
  return item.tema ? `${nome} · ${temaLabel(item.tema)}` : nome
}

const formato = (item: ExportacaoItem) => item.formato.toUpperCase()
const urlSegura = (url: string | null | undefined) => (url && /^(https?:\/\/|data:)/i.test(url) ? url : null)

function Baixar({ item }: { item: ExportacaoItem }) {
  const url = item.status === 'concluido' ? urlSegura(item.urlDownload) : null
  if (!url) return <span className="text-text-muted">—</span>
  return <a href={url} download rel="noopener noreferrer" aria-label={`Baixar ${nomeDoRelatorio(item)} em ${formato(item)}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium text-text-primary outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-primary"><Download aria-hidden="true" size={13} />Baixar</a>
}

const Situacao = ({ item }: { item: ExportacaoItem }) => <StatusBadge tone={situacoes[item.status]?.tom ?? 'neutral'}>{situacoes[item.status]?.texto ?? item.status}</StatusBadge>

/** Story 39.2: o que o usuário já gerou; com `conteudo`, só as daquele tipo. */
export function ListaDeExportacoes({ conteudo }: { conteudo?: string }) {
  const pagination = usePaginationParams()
  const lista = useMinhasExportacoes(conteudo, pagination.apiParams)
  usePageClamp(pagination, lista.data?.total, !lista.isPlaceholderData)

  const columns: DataColumn<ExportacaoItem>[] = [
    { key: 'relatorio', header: 'Relatório', essential: true, cell: (item) => <span className="font-medium text-text-primary">{nomeDoRelatorio(item)}</span> },
    { key: 'formato', header: 'Formato', cell: formato },
    { key: 'pedido', header: 'Pedido em', cell: (item) => <span className="whitespace-nowrap tabular-nums">{dataHora.format(new Date(item.solicitadoEm))}</span> },
    { key: 'situacao', header: 'Situação', cell: (item) => <Situacao item={item} /> },
    { key: 'arquivo', header: 'Arquivo', cell: (item) => <Baixar item={item} /> },
  ]

  return <DataTable
    label="Exportações"
    columns={columns}
    rows={lista.data?.items ?? []}
    getRowId={(item) => item.id}
    rowLabel={nomeDoRelatorio}
    mobileCard={(item) => <div className="space-y-2">
      <p className="flex items-start justify-between gap-3"><span className="min-w-0 break-words font-semibold text-text-primary">{nomeDoRelatorio(item)}</span><Situacao item={item} /></p>
      <p className="flex items-center justify-between gap-3 text-text-muted"><span>{formato(item)} · {dataHora.format(new Date(item.solicitadoEm))}</span><Baixar item={item} /></p>
    </div>}
    isLoading={lista.isLoading}
    loadingLabel="Carregando exportações"
    pagination={{ page: pagination.page, size: pagination.size, total: lista.data?.total ?? 0, onPageChange: pagination.setPage, onSizeChange: pagination.setSize }}
    minWidth="560px"
    error={lista.isError ? { message: 'Não foi possível carregar as exportações.', onRetry: () => void lista.refetch() } : null}
    empty={{ icon: <FileText />, title: 'Nenhuma exportação ainda', description: conteudo ? 'Os arquivos que você gerar deste relatório aparecem aqui para baixar de novo.' : 'Os relatórios que você gerar aparecem aqui para baixar de novo.' }}
  />
}
