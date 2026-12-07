import { useState } from 'react'
import { Pencil, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { DataTable, type DataColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useEquipmentsPage, useSectors } from '@/features/assets/api/assets'
import { useCategories } from '@/features/assets/api/categories'
import { useServerSearchValue } from '../hooks/useServerSearchValue'
import {
  coberturaErrorMessage, TIPOS_ALVO, tipoAlvoLabel, useCobertura, useEquipamentosCobertos, useImportarCobertura, useSalvarCobertura,
  type EquipamentoCoberto, type ItemCobertura, type TipoAlvo,
} from '../api/cobertura'
import type { Contrato } from '../api/contratos'

const secondaryButton = 'inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'
const inputClass = 'h-9 w-full rounded-md border border-border bg-bg px-3 text-xs text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
const chave = (i: Pick<ItemCobertura, 'tipo' | 'alvoId'>) => `${i.tipo}:${i.alvoId}`

/**
 * Story 38.2: o que o contrato terceirizado cobre (equipamentos escolhidos, setores ou categorias do hospital), os
 * equipamentos resolvidos e a importação por códigos. Um equipamento tem no máximo um contrato terceirizado vigente.
 */
export function CoberturaSection({ contrato }: { contrato: Contrato }) {
  const itens = useCobertura(contrato.id)
  const [pagina, setPagina] = useState(1)
  const [tamanho, setTamanho] = useState(10)
  const cobertos = useEquipamentosCobertos(contrato.id, { pagina: pagina - 1, tamanho })
  const [editando, setEditando] = useState(false)
  const [importando, setImportando] = useState(false)
  const encerrado = contrato.situacao === 'encerrado'
  const lista = itens.data ?? []

  const columns: DataColumn<EquipamentoCoberto>[] = [
    { key: 'codigo', header: 'Código', essential: true, className: 'whitespace-nowrap', cell: (e) => <span className="font-medium text-text-secondary">{e.codigo}</span> },
    { key: 'nome', header: 'Equipamento', essential: true, cell: (e) => <span className="text-text-primary">{e.nome}</span> },
    { key: 'setor', header: 'Setor', hideBelow: 'sm', cell: (e) => <span className="text-text-secondary">{e.setorNome ?? '—'}</span> },
  ]

  return <section aria-label="Cobertura do contrato" className="rounded-lg border border-border bg-surface p-4 md:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-text-primary">Cobertura</h2>
        <p className="mt-1 max-w-2xl text-xs text-text-muted">Equipamentos, setores ou categorias do hospital cobertos por este contrato. A ficha do equipamento mostra "Coberto por …".</p>
      </div>
      {!encerrado ? <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setImportando(true)} className={secondaryButton}><Upload size={14} />Importar por códigos</button>
        <button type="button" onClick={() => setEditando(true)} className={secondaryButton}><Pencil size={14} />Editar cobertura</button>
      </div> : null}
    </div>
    {itens.isLoading ? <div aria-busy="true" aria-label="Carregando cobertura" className="mt-4 h-16 animate-pulse rounded-md bg-bg" />
      : itens.isError ? <p role="alert" className="mt-4 text-xs text-danger">Não foi possível carregar a cobertura. <button type="button" onClick={() => void itens.refetch()} className="font-semibold text-primary underline">Tentar novamente</button></p>
      : lista.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-border px-4 py-5 text-center text-xs text-text-muted">Nenhum item na cobertura. Escolha equipamentos, setores ou categorias.</p>
      : <ul aria-label="Itens da cobertura" className="mt-4 flex flex-wrap gap-2">{lista.map((i) => <li key={chave(i)} className="rounded-md bg-bg px-2 py-1 text-[11px] text-text-secondary"><span className="text-text-muted">{tipoAlvoLabel(i.tipo)}:</span> <span className="font-medium text-text-primary">{i.nome ?? i.alvoId}</span></li>)}</ul>}
    <h3 className="mb-2 mt-5 text-xs font-semibold text-text-primary">Equipamentos cobertos{cobertos.data ? ` (${cobertos.data.total})` : ''}</h3>
    <DataTable
      label="Equipamentos cobertos"
      columns={columns}
      rows={cobertos.data?.items ?? []}
      getRowId={(e) => e.id}
      rowLabel={(e) => e.nome}
      isLoading={cobertos.isLoading}
      loadingLabel="Carregando equipamentos cobertos"
      pagination={{ page: pagina, size: tamanho, total: cobertos.data?.total ?? 0, onPageChange: setPagina, onSizeChange: (s) => { setTamanho(s); setPagina(1) } }}
      minWidth="420px"
      mobileCard={(e) => <span className="block min-w-0 break-words"><span className="block font-medium text-text-primary">{e.nome}</span><span className="mt-0.5 block text-text-muted">{[e.codigo, e.setorNome].filter(Boolean).join(' · ')}</span></span>}
      error={cobertos.isError ? { message: 'Não foi possível carregar os equipamentos cobertos.', onRetry: () => void cobertos.refetch() } : null}
      empty={{ title: 'Nenhum equipamento coberto', description: 'Quando a cobertura tiver itens, os equipamentos resolvidos aparecem aqui.' }}
    />
    {editando ? <CoberturaModal contrato={contrato} atuais={lista} onClose={() => setEditando(false)} /> : null}
    {importando ? <ImportarModal contrato={contrato} onClose={() => setImportando(false)} /> : null}
  </section>
}

function CoberturaModal({ contrato, atuais, onClose }: { contrato: Contrato; atuais: ItemCobertura[]; onClose: () => void }) {
  const salvar = useSalvarCobertura(contrato.id)
  const [itens, setItens] = useState<ItemCobertura[]>(atuais)
  const [tipo, setTipo] = useState<TipoAlvo>('setor')
  const [escolha, setEscolha] = useState('')
  const busca = useServerSearchValue()
  const setores = useSectors(contrato.hospitalId, {}, tipo === 'setor')
  const categorias = useCategories({}, tipo === 'categoria')
  const equipamentos = useEquipmentsPage({ hospitalId: contrato.hospitalId, q: busca.termo, pagina: 0, tamanho: 8 }, tipo === 'equipamento' && busca.termo.length >= 2)
  const [erro, setErro] = useState('')

  const adicionar = (novo: ItemCobertura) => {
    setErro('')
    setItens((atual) => (atual.some((i) => chave(i) === chave(novo)) ? atual : [...atual, novo]))
  }
  const opcoes = tipo === 'setor' ? (setores.data ?? []).map((s) => ({ value: s.id, label: s.nome }))
    : tipo === 'categoria' ? (categorias.data ?? []).map((c) => ({ value: c.id, label: c.nome })) : []

  async function confirmar() {
    setErro('')
    try {
      await salvar.mutateAsync(itens)
      toast.success('Cobertura atualizada.')
      onClose()
    } catch (error) {
      setErro(coberturaErrorMessage(error))
    }
  }

  return <Modal title="Editar cobertura" description="Escolha o que o contrato cobre. Salvar substitui a cobertura anterior." onClose={onClose} busy={salvar.isPending}>
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="grid gap-1.5 text-xs font-medium text-text-secondary"><span>Tipo</span><Select aria-label="Tipo de item" value={tipo} onChange={(v) => { setTipo(v as TipoAlvo); setEscolha('') }} options={TIPOS_ALVO.map((t) => ({ value: t.value, label: t.label }))} /></label>
        {tipo === 'equipamento'
          ? <label className="grid gap-1.5 text-xs font-medium text-text-secondary"><span>Buscar equipamento</span><input aria-label="Buscar equipamento" type="search" className={inputClass} value={busca.entrada} onChange={(e) => busca.setEntrada(e.target.value)} placeholder="Código ou nome (2 letras ou mais)" /></label>
          : <label className="grid gap-1.5 text-xs font-medium text-text-secondary"><span>{tipo === 'setor' ? 'Setor' : 'Categoria'}</span><Select aria-label={tipo === 'setor' ? 'Setor' : 'Categoria'} value={escolha} onChange={(v) => { const o = opcoes.find((x) => x.value === v); if (o) adicionar({ tipo, alvoId: o.value, nome: o.label }); setEscolha('') }} placeholder="Escolha para adicionar" options={opcoes} /></label>}
      </div>
      {tipo === 'equipamento' && busca.termo.length >= 2 ? <ul aria-label="Equipamentos encontrados" className="max-h-40 divide-y divide-border overflow-y-auto rounded-md border border-border">
        {(equipamentos.data?.items ?? []).map((e) => <li key={e.id}><button type="button" onClick={() => adicionar({ tipo: 'equipamento', alvoId: e.id, nome: `${e.codigo} · ${e.nome}` })} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs hover:bg-bg"><span className="min-w-0 truncate"><span className="font-medium text-text-primary">{e.codigo}</span> · {e.nome}</span><span className="shrink-0 font-semibold text-primary">Adicionar</span></button></li>)}
        {equipamentos.isSuccess && (equipamentos.data?.items.length ?? 0) === 0 ? <li className="px-3 py-2 text-xs text-text-muted">Nenhum equipamento encontrado neste hospital.</li> : null}
      </ul> : null}
      <div>
        <p className="mb-2 text-xs font-medium text-text-secondary">Cobertura ({itens.length})</p>
        {itens.length === 0 ? <p className="rounded-md border border-dashed border-border px-3 py-3 text-xs text-text-muted">Nenhum item. O contrato não cobre nenhum equipamento.</p>
          : <ul aria-label="Itens escolhidos" className="flex flex-wrap gap-2">{itens.map((i) => <li key={chave(i)} className="inline-flex items-center gap-1 rounded-md bg-bg px-2 py-1 text-[11px] text-text-secondary"><span className="text-text-muted">{tipoAlvoLabel(i.tipo)}:</span><span className="font-medium text-text-primary">{i.nome ?? i.alvoId}</span><button type="button" aria-label={`Remover ${i.nome ?? i.alvoId}`} onClick={() => setItens((atual) => atual.filter((x) => chave(x) !== chave(i)))} className="rounded p-0.5 hover:text-danger"><X size={12} /></button></li>)}</ul>}
      </div>
      {erro ? <p role="alert" className="rounded-md border border-danger p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={salvar.isPending} onClick={onClose} className={secondaryButton}>Cancelar</button><button type="button" disabled={salvar.isPending} onClick={() => void confirmar()} className={primaryButton}>{salvar.isPending ? 'Salvando…' : 'Salvar cobertura'}</button></div>
    </div>
  </Modal>
}

function ImportarModal({ contrato, onClose }: { contrato: Contrato; onClose: () => void }) {
  const importar = useImportarCobertura(contrato.id)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState<{ adicionados: number; jaCobertos: number; naoEncontrados: string[] } | null>(null)
  const codigos = Array.from(new Set(texto.split(/[\s,;]+/).map((c) => c.trim()).filter(Boolean)))

  async function enviar() {
    setErro('')
    if (codigos.length === 0) { setErro('Cole os códigos dos equipamentos.'); return }
    if (codigos.length > 2000) { setErro('Envie até 2.000 códigos por vez.'); return }
    try {
      setResultado(await importar.mutateAsync(codigos))
    } catch (error) {
      setErro(coberturaErrorMessage(error, 'Não foi possível importar os códigos.'))
    }
  }

  return <Modal title="Importar equipamentos por códigos" description="Cole a coluna de códigos da planilha (um por linha, ou separados por vírgula). Os equipamentos encontrados entram na cobertura." onClose={onClose} busy={importar.isPending}>
    <div className="space-y-4">
      <textarea aria-label="Códigos dos equipamentos" rows={6} className="w-full rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={'EQ-0001\nEQ-0002'} disabled={Boolean(resultado)} />
      {!resultado ? <p className="text-[11px] text-text-muted">{codigos.length} {codigos.length === 1 ? 'código' : 'códigos'}</p> : null}
      {resultado ? <div role="status" className="rounded-md border border-border p-3 text-xs text-text-secondary">
        <p><span className="font-semibold text-text-primary">{resultado.adicionados}</span> adicionados · <span className="font-semibold text-text-primary">{resultado.jaCobertos}</span> já cobertos</p>
        {resultado.naoEncontrados.length ? <p className="mt-1 break-words text-warning">Não encontrados ({resultado.naoEncontrados.length}): {resultado.naoEncontrados.slice(0, 20).join(', ')}{resultado.naoEncontrados.length > 20 ? '…' : ''}</p> : null}
      </div> : null}
      {erro ? <p role="alert" className="rounded-md border border-danger p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" disabled={importar.isPending} onClick={onClose} className={secondaryButton}>{resultado ? 'Fechar' : 'Cancelar'}</button>
        {!resultado ? <button type="button" disabled={importar.isPending} onClick={() => void enviar()} className={primaryButton}>{importar.isPending ? 'Importando…' : 'Importar'}</button> : null}
      </div>
    </div>
  </Modal>
}
