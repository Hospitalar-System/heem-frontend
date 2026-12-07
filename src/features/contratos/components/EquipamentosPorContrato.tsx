import { ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { dataBr } from '../api/contratos'
import { useEquipamentosPorContrato, type EquipamentoContrato, type FiltroContrato } from '../api/cobertura'

/**
 * Story 38.2: a lista de equipamentos filtrada por contrato (com, sem ou vencendo). Usa o hospital e o setor da lista; os
 * outros filtros da tela ficam de fora enquanto este filtro está ligado.
 */
export function EquipamentosPorContrato({ situacao, hospitalId, setorId, page, size, onPageChange, onSizeChange, onClear }: { situacao: FiltroContrato; hospitalId?: string; setorId?: string; page: number; size: number; onPageChange: (page: number) => void; onSizeChange: (size: number) => void; onClear: () => void }) {
  const navigate = useNavigate()
  const lista = useEquipamentosPorContrato({ hospitalId, setorId, situacao }, { pagina: page - 1, tamanho: size })
  const columns: DataColumn<EquipamentoContrato>[] = [
    { key: 'codigo', header: 'Código', essential: true, className: 'whitespace-nowrap', cell: (e) => <span className="font-medium text-text-secondary">{e.codigo}</span> },
    { key: 'nome', header: 'Nome', essential: true, cell: (e) => <span className="text-text-primary">{e.nome}</span> },
    { key: 'setor', header: 'Setor', hideBelow: 'md', cell: (e) => <span className="text-text-secondary">{e.setorNome}</span> },
    { key: 'contrato', header: 'Contrato', cell: (e) => e.contratoId ? <span className="flex flex-wrap items-center gap-2"><ShieldCheck aria-hidden="true" size={13} className="shrink-0 text-text-muted" /><span className="text-text-secondary">{e.fornecedorNome ?? 'Contrato'}</span></span> : <StatusBadge tone="neutral">Sem contrato</StatusBadge> },
    { key: 'fim', header: 'Vigência até', hideBelow: 'sm', cell: (e) => <span className="whitespace-nowrap tabular-nums text-text-secondary">{dataBr(e.vigenciaFim)}</span> },
  ]
  return <DataTable
    label="Equipamentos por contrato"
    columns={columns}
    rows={lista.data?.items ?? []}
    getRowId={(e) => e.id}
    rowLabel={(e) => e.nome}
    onRowClick={(e) => navigate(`/assets/${e.id}`)}
    isLoading={lista.isLoading}
    loadingLabel="Carregando equipamentos"
    pagination={{ page, size, total: lista.data?.total ?? 0, onPageChange, onSizeChange }}
    minWidth="640px"
    mobileCard={(e) => <span className="block min-w-0 break-words"><span className="block font-medium text-text-primary">{e.nome}</span><span className="mt-0.5 block text-text-muted">{[e.codigo, e.setorNome].filter(Boolean).join(' · ')}</span><span className="mt-0.5 block text-text-secondary">{e.contratoId ? `${e.fornecedorNome ?? 'Contrato'} · até ${dataBr(e.vigenciaFim)}` : 'Sem contrato'}</span></span>}
    error={lista.isError ? { message: 'Não foi possível carregar os equipamentos por contrato.', onRetry: () => void lista.refetch() } : null}
    empty={{ title: 'Nenhum equipamento encontrado', description: 'Nenhum equipamento corresponde a este filtro de contrato.', action: <button type="button" onClick={onClear} className="text-xs font-semibold text-primary underline">Limpar filtro de contrato</button> }}
  />
}
