import { useNavigate } from 'react-router-dom'
import { parseDate, formatBr } from '@/components/ui/civil-date'
import { DataTable, type DataColumn, type DataTableProps } from '@/components/ui/DataTable'
import type { Equipment } from '../types'
import { EquipmentStateBadge } from './EquipmentStateBadge'
import { RecurrenceBadge, RecurrenceIcon } from './RecurrenceBadge'
import { formatLastMaintenance } from '../utils/last-maintenance'
import { EmprestimoBadge, EmprestimoIcon } from './EmprestimoBadge'
import { EquipmentThumb } from './EquipmentPhotoSection'

export function DocumentsIndicator({ vencidos, vencendo, proximaValidade }: { vencidos?: number | null; vencendo?: number | null; proximaValidade?: string | null }) {
  const expired = vencidos ?? 0
  const expiring = vencendo ?? 0
  if (expired === 0 && expiring === 0) return <span className="text-text-muted" aria-label="Sem documentos com atenção">—</span>
  const next = parseDate(proximaValidade)
  const expiredText = `${expired} ${expired === 1 ? 'vencido' : 'vencidos'}`
  const expiringText = `${expiring} vencendo`
  const nextText = next ? formatBr(next) : null
  const label = [expired > 0 ? expiredText : null, expiring > 0 ? expiringText : null, nextText ? `próxima validade ${nextText}` : null].filter(Boolean).join(', ')
  return <span className="flex flex-col gap-0.5" role="group" aria-label={`Documentos: ${label}`}>
    <span className="flex flex-wrap gap-x-2 font-semibold">
      {expired > 0 ? <span className="text-danger">{expiredText}</span> : null}
      {expiring > 0 ? <span className="text-warning">{expiringText}</span> : null}
    </span>
    {nextText ? <span className="text-[11px] text-text-muted">Próx.: {nextText}</span> : null}
  </span>
}

type EquipmentListTableProps = Pick<DataTableProps<Equipment>, 'isLoading' | 'error' | 'empty' | 'sort' | 'onSortChange' | 'pagination'> & { items: Equipment[]; sectorNameById: Map<string, string> }

export function EquipmentListTable({ items, sectorNameById, isLoading, error, empty, sort, onSortChange, pagination }: EquipmentListTableProps) {
  const navigate = useNavigate()
  const columns: DataColumn<Equipment>[] = [
    { key: 'codigo', header: 'Código', sortable: true, essential: true, className: 'whitespace-nowrap', cell: (item) => <span className="font-medium text-text-secondary">{item.codigo}</span> },
    { key: 'nome', header: 'Nome', sortable: true, essential: true, className: 'w-full min-w-[200px] max-w-0', cell: (item) => <span className="flex items-center gap-2.5 text-xs font-medium text-text-primary" title={item.nome}><EquipmentThumb equipmentId={item.id} nome={item.nome} fotoVersao={item.fotoVersao} /><span className="min-w-0 max-w-full truncate">{item.nome}</span></span> },
    { key: 'categoria', header: 'Categoria', sortable: true, className: 'max-w-[170px]', cell: (item) => <span title={item.categoriaNome ?? undefined} className="block truncate text-text-secondary">{item.categoriaNome ?? <span className="text-text-muted">Sem categoria</span>}</span> },
    { key: 'modelo', header: 'Modelo', className: 'max-w-[150px]', cell: (item) => <span title={item.modelo || undefined} className="block truncate text-text-secondary">{item.modelo || '—'}</span> },
    { key: 'serie', header: 'Nº série', defaultHidden: true, className: 'whitespace-nowrap', cell: (item) => <span className="text-text-secondary">{item.numeroSerie || '—'}</span> },
    { key: 'setor', header: 'Setor', className: 'max-w-[140px]', cell: (item) => <span title={sectorNameById.get(item.setorId)} className="block truncate text-text-secondary">{sectorNameById.get(item.setorId) ?? '—'}</span> },
    { key: 'manutencao', header: 'Últ. manut.', className: 'whitespace-nowrap tabular-nums', cell: (item) => {
      const date = formatLastMaintenance(item.ultimaManutencaoEm)
      return date ? <span className="text-text-secondary">{date}</span> : <span className="text-text-muted" title="Nenhuma manutenção concluída">—</span>
    } },
    { key: 'documentos', header: 'Documentos', className: 'whitespace-nowrap', cell: (item) => <DocumentsIndicator vencidos={item.documentosVencidos} vencendo={item.documentosVencendo} proximaValidade={item.proximaValidade} /> },
    { key: 'status', header: 'Status', width: '13rem', className: 'whitespace-nowrap', cell: (item) => <span className="inline-flex items-center gap-1.5"><EquipmentStateBadge state={item.statusCicloVida} /><RecurrenceIcon recurrence={item.reincidencia} /><EmprestimoIcon emprestimo={item.emprestimo} /></span> },
  ]
  return <DataTable
    label="Equipamentos"
    columns={columns}
    rows={items}
    getRowId={(item) => item.id}
    onRowClick={(item) => navigate(`/assets/${item.id}`)}
    // Celular: cartão com tudo à vista (sem rolar). Selos de texto, não os ícones da tabela: o cartão inteiro é um botão.
    mobileCard={(item) => <>
      <span className="flex items-start gap-2.5">
        <EquipmentThumb equipmentId={item.id} nome={item.nome} fotoVersao={item.fotoVersao} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-text-primary">{item.nome}</span>
          <span className="block truncate text-[11px] text-text-muted">{[item.codigo, item.categoriaNome, item.modelo].filter(Boolean).join(' · ')}</span>
          <span className="block truncate text-[11px] text-text-muted">{sectorNameById.get(item.setorId) ?? '—'}</span>
        </span>
      </span>
      <span className="mt-2 flex flex-wrap items-center gap-1.5">
        <EquipmentStateBadge state={item.statusCicloVida} />
        <RecurrenceBadge recurrence={item.reincidencia} />
        {item.emprestimo ? <EmprestimoBadge compact emprestimo={item.emprestimo} /> : null}
      </span>
    </>}
    rowProps={(item) => ({ role: 'link', 'aria-label': `Abrir ${item.codigo}, ${item.nome}` })}
    isLoading={isLoading}
    loadingLabel="Carregando equipamentos"
    error={error}
    empty={empty}
    sort={sort}
    onSortChange={onSortChange}
    pagination={pagination}
    minWidth="860px"
    storageKey="equipamentos"
    columnsMenuContainerId="equipamentos-colunas"
  />
}
