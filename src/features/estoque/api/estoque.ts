import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/axios'
import type { StatusTone } from '@/components/ui/StatusBadge'
import type {
  AlertaEstoque, Contagem, DetalheContagem, DevolucaoInput, FinalidadeRetirada, MotivoNaoDevolvido, RegistroContagemInput, Retirada, RetiradaInput, SituacaoUnidade, StatusContagem,
  CategoriaItem, EntradaInput, ItemEstoque, ItemEstoqueInput, LocalEstoque, LocalEstoqueInput, LocalizacaoUnidade,
  MovimentacaoEstoque, SaldoEstoque, TipoLocal, TipoMovimentacao, TransferenciaInput, UnidadeEstoque, UnidadeEstoqueInput, VisaoGeralEstoque,
} from '../types'

export const estoqueKey = ['estoque'] as const

export const TIPO_LOCAL_LABEL: Record<TipoLocal, string> = { almoxarifado: 'Almoxarifado', setor: 'Setor', veiculo: 'Veículo', outro: 'Outro' }
export const CATEGORIA_LABEL: Record<CategoriaItem, string> = { peca: 'Peça', insumo: 'Insumo', ferramenta: 'Ferramenta', equipamento_reserva: 'Equipamento reserva' }
export const MODO_LABEL = { identificado: 'Por unidade', quantidade: 'Por quantidade' } as const
export const TIPO_MOV_LABEL: Record<TipoMovimentacao, string> = { entrada: 'Entrada', transferencia: 'Transferência', retirada: 'Retirada', devolucao: 'Devolução', baixa: 'Baixa', ajuste: 'Ajuste' }

export function useLocaisEstoque(ativo?: boolean, enabled = true) {
  const params = ativo === undefined ? {} : { ativo }
  return useQuery({ queryKey: [...estoqueKey, 'locais', params], queryFn: async () => (await apiClient.get<LocalEstoque[]>('/estoque/locais', { params })).data, enabled })
}

export interface ItemFilters { categoria?: string; ativo?: boolean; localId?: string; abaixoDoMinimo?: boolean }

export function useItensEstoque(filters: ItemFilters = {}) {
  const params = {
    ...(filters.categoria ? { categoria: filters.categoria } : {}),
    ...(filters.ativo === undefined ? {} : { ativo: filters.ativo }),
    ...(filters.localId ? { localId: filters.localId } : {}),
    ...(filters.abaixoDoMinimo ? { abaixoDoMinimo: true } : {}),
  }
  return useQuery({ queryKey: [...estoqueKey, 'itens', params], queryFn: async () => (await apiClient.get<ItemEstoque[]>('/estoque/itens', { params })).data })
}

export function useItemEstoque(id: string) {
  return useQuery({ queryKey: [...estoqueKey, 'item', id], queryFn: async () => (await apiClient.get<ItemEstoque>(`/estoque/itens/${id}`)).data, enabled: Boolean(id) })
}

export function useUnidadesEstoque(itemId: string, enabled = true) {
  return useQuery({ queryKey: [...estoqueKey, 'unidades', itemId], queryFn: async () => (await apiClient.get<UnidadeEstoque[]>(`/estoque/itens/${itemId}/unidades`)).data, enabled: enabled && Boolean(itemId) })
}

export function useLocalizacaoUnidades(itemId: string, enabled = true) {
  return useQuery({ queryKey: [...estoqueKey, 'localizacao', itemId], queryFn: async () => (await apiClient.get<LocalizacaoUnidade[]>(`/estoque/itens/${itemId}/localizacao`)).data, enabled: enabled && Boolean(itemId) })
}

export function useSaldosEstoque(filters: { itemId?: string; localId?: string } = {}) {
  const params = { ...(filters.itemId ? { itemId: filters.itemId } : {}), ...(filters.localId ? { localId: filters.localId } : {}) }
  return useQuery({ queryKey: [...estoqueKey, 'saldos', params], queryFn: async () => (await apiClient.get<SaldoEstoque[]>('/estoque/saldos', { params })).data })
}

export function useMovimentacoesEstoque(filters: { itemId?: string; localId?: string; limite?: number } = {}) {
  const params = { ...(filters.itemId ? { itemId: filters.itemId } : {}), ...(filters.localId ? { localId: filters.localId } : {}), limite: filters.limite ?? 100 }
  return useQuery({ queryKey: [...estoqueKey, 'movimentacoes', params], queryFn: async () => (await apiClient.get<MovimentacaoEstoque[]>('/estoque/movimentacoes', { params })).data })
}

function useInvalidateEstoque() {
  const client = useQueryClient()
  return () => { void client.invalidateQueries({ queryKey: estoqueKey }) }
}

export function useSalvarLocal() {
  const invalidate = useInvalidateEstoque()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: LocalEstoqueInput }) => id
      ? (await apiClient.put<LocalEstoque>(`/estoque/locais/${id}`, data)).data
      : (await apiClient.post<LocalEstoque>('/estoque/locais', data)).data,
    onSuccess: invalidate,
  })
}

export function useDesativarLocal() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async (id: string) => (await apiClient.post<LocalEstoque>(`/estoque/locais/${id}/desativar`)).data, onSuccess: invalidate })
}

export function useSalvarItem() {
  const invalidate = useInvalidateEstoque()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: ItemEstoqueInput }) => id
      ? (await apiClient.put<ItemEstoque>(`/estoque/itens/${id}`, data)).data
      : (await apiClient.post<ItemEstoque>('/estoque/itens', data)).data,
    onSuccess: invalidate,
  })
}

export function useSalvarUnidade() {
  const invalidate = useInvalidateEstoque()
  return useMutation({
    mutationFn: async ({ id, itemId, data }: { id?: string; itemId: string; data: UnidadeEstoqueInput }) => id
      ? (await apiClient.put<UnidadeEstoque>(`/estoque/unidades/${id}`, data)).data
      : (await apiClient.post<UnidadeEstoque>(`/estoque/itens/${itemId}/unidades`, data)).data,
    onSuccess: invalidate,
  })
}

export function useRegistrarEntrada() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async (data: EntradaInput) => (await apiClient.post<MovimentacaoEstoque[]>('/estoque/entradas', data)).data, onSuccess: invalidate })
}

export function useRegistrarTransferencia() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async (data: TransferenciaInput) => (await apiClient.post<MovimentacaoEstoque[]>('/estoque/transferencias', data)).data, onSuccess: invalidate })
}

/** `clientId` idempotente: o reenvio do mesmo pedido devolve as mesmas linhas. */
export function novoClientId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const errorMessages: Record<string, string> = {
  NOME_INVALIDO: 'Informe um nome válido.',
  TIPO_INVALIDO: 'Escolha o tipo do local.',
  HOSPITAL_INVALIDO: 'O hospital escolhido não está disponível.',
  SETOR_INVALIDO: 'O setor escolhido não pertence ao hospital informado.',
  PAI_INVALIDO: 'O local pai precisa ser do mesmo hospital (ou do cliente) e estar ativo.',
  HIERARQUIA_INVALIDA: 'O local pai não pode estar abaixo deste local.',
  LOCAL_DUPLICADO: 'Já existe um local ativo com este nome no mesmo nível.',
  CATEGORIA_INVALIDA: 'Escolha a categoria do item.',
  UNIDADE_INVALIDA: 'Informe a unidade de medida (un, cx, m...).',
  MODO_INVALIDO: 'Escolha o modo de controle.',
  MODO_IMUTAVEL: 'O modo de controle não muda depois do cadastro.',
  MINIMO_INVALIDO: 'O estoque mínimo não pode ser negativo.',
  TEXTO_LONGO: 'Algum campo passou do tamanho permitido.',
  CODIGO_DUPLICADO: 'Já existe um item com este código interno.',
  ITEM_NAO_IDENTIFICADO: 'Só itens controlados por unidade têm unidades cadastradas.',
  IDENTIFICACAO_DUPLICADA: 'Número de série, patrimônio ou etiqueta já usado em outra unidade.',
  ITEM_INVALIDO: 'O item não está disponível.',
  LOCAIS_INVALIDOS: 'Escolha locais válidos (origem e destino diferentes).',
  UNIDADES_OBRIGATORIAS: 'Escolha as unidades que entram ou mudam de lugar.',
  QUANTIDADE_OBRIGATORIA: 'Informe a quantidade (maior que zero).',
  VALOR_INVALIDO: 'O valor unitário não pode ser negativo.',
  ITEM_INATIVO: 'O item está desativado.',
  LOCAL_INATIVO: 'O local está desativado e não recebe entradas novas.',
  UNIDADE_JA_NO_ESTOQUE: 'Alguma unidade escolhida já está no estoque.',
  SALDO_INSUFICIENTE: 'A origem não tem saldo suficiente para esta transferência.',
  UNIDADE_FORA_DA_ORIGEM: 'Alguma unidade escolhida não está no local de origem.',
}

export function getEstoqueErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { code?: string } } }).response
    const code = response?.data?.code
    if (code && errorMessages[code]) return errorMessages[code]
    if (response?.status === 404) return 'Registro não encontrado ou fora do seu escopo. Atualize a página.'
  }
  return fallback
}

const qtdFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })
const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
/** Quantidade com o sinal de menos tipográfico (−), como nos PDFs. */
export const formatQtd = (value: number | null | undefined) => {
  if (value === null || value === undefined) return '—'
  const n = Number(value)
  return n < 0 ? '−' + qtdFormat.format(-n) : qtdFormat.format(n)
}
/** Diferença com sinal (+2, −2). */
export const formatDiferenca = (value: number) => (value > 0 ? '+' : '') + formatQtd(value)
export const formatMoney = (value: number | null | undefined) => (value === null || value === undefined ? '—' : moneyFormat.format(Number(value)))

/** Caminho do local na hierarquia ("Almoxarifado central › Prateleira A"). */
export function caminhoDoLocal(id: string | null | undefined, locais: Map<string, LocalEstoque>): string {
  if (!id) return '—'
  const nomes: string[] = []
  const vistos = new Set<string>()
  let atual = locais.get(id)
  while (atual && !vistos.has(atual.id)) {
    vistos.add(atual.id)
    nomes.unshift(atual.nome)
    atual = atual.paiId ? locais.get(atual.paiId) : undefined
  }
  return nomes.length ? nomes.join(' › ') : 'Local indisponível'
}

/** Ordem de árvore: cada pai seguido dos filhos (por nome), com a profundidade. */
export function locaisEmArvore(locais: LocalEstoque[]): { local: LocalEstoque; nivel: number }[] {
  const ids = new Set(locais.map((l) => l.id))
  const filhos = new Map<string | null, LocalEstoque[]>()
  for (const local of locais) {
    const pai = local.paiId && ids.has(local.paiId) ? local.paiId : null
    filhos.set(pai, [...(filhos.get(pai) ?? []), local])
  }
  const out: { local: LocalEstoque; nivel: number }[] = []
  const visitar = (pai: string | null, nivel: number) => {
    for (const local of (filhos.get(pai) ?? []).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))) {
      out.push({ local, nivel })
      visitar(local.id, nivel + 1)
    }
  }
  visitar(null, 0)
  return out
}

/** Saldo total por item, somando os locais. */
export function saldoTotalPorItem(saldos: SaldoEstoque[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const s of saldos) out.set(s.itemId, (out.get(s.itemId) ?? 0) + Number(s.quantidade))
  return out
}

export function abaixoDoMinimo(item: ItemEstoque, saldo: number) {
  return item.estoqueMinimo !== null && item.estoqueMinimo !== undefined && saldo <= Number(item.estoqueMinimo)
}

export function descricaoUnidade(u: UnidadeEstoque) {
  const partes = [u.numeroSerie ? `S/N ${u.numeroSerie}` : null, u.patrimonio ? `Patr. ${u.patrimonio}` : null, u.etiqueta ? `Etiq. ${u.etiqueta}` : null].filter(Boolean)
  return partes.length ? partes.join(' · ') : 'Unidade sem identificação'
}

// ---------------------------------------------------------------------------------------------------------------
// Stories 30.4 a 30.8

export const FINALIDADE_LABEL: Record<FinalidadeRetirada, string> = { ot: 'OT', chamado: 'Chamado', uso_geral: 'Uso geral' }
export const MOTIVO_NAO_DEVOLVIDO_LABEL: Record<MotivoNaoDevolvido, string> = { perda: 'Perda', consumo: 'Consumo', dano: 'Dano' }
export const STATUS_CONTAGEM_LABEL: Record<StatusContagem, string> = { aberta: 'Em andamento', fechada: 'Fechada, aguardando aprovação', aprovada: 'Aprovada', cancelada: 'Cancelada' }
export const SITUACAO_UNIDADE_LABEL: Record<SituacaoUnidade, string> = { no_local: 'No local', com_tecnico: 'Com o técnico', instalada: 'Instalada no equipamento', fora: 'Fora do estoque' }

export function useRetiradas(filters: { tecnicoId?: string; itemId?: string; pendentes?: boolean; localId?: string; hospitalId?: string } = {}) {
  const params = { ...(filters.localId ? { localId: filters.localId } : {}), ...(filters.hospitalId ? { hospitalId: filters.hospitalId } : {}), ...(filters.tecnicoId ? { tecnicoId: filters.tecnicoId } : {}), ...(filters.itemId ? { itemId: filters.itemId } : {}), ...(filters.pendentes ? { pendentes: true } : {}) }
  return useQuery({ queryKey: [...estoqueKey, 'retiradas', params], queryFn: async () => (await apiClient.get<Retirada[]>('/estoque/retiradas', { params })).data })
}

export function useRegistrarRetirada() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async (data: RetiradaInput) => (await apiClient.post<MovimentacaoEstoque[]>('/estoque/retiradas', data)).data, onSuccess: invalidate })
}

export function useDevolver() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async ({ retiradaId, data }: { retiradaId: string; data: DevolucaoInput }) => (await apiClient.post<MovimentacaoEstoque>(`/estoque/retiradas/${retiradaId}/devolucao`, data)).data, onSuccess: invalidate })
}

/** Story 30.6: só o Admin; mínimo e vencimento calculados na leitura. */
/** Story 36.1: o retrato do estoque numa leitura só (período em dias, hospital e local opcionais). */
export function useVisaoGeralEstoque(filters: { dias?: number; hospitalId?: string; localId?: string } = {}) {
  const params = { ...(filters.dias ? { dias: filters.dias } : {}), ...(filters.hospitalId ? { hospitalId: filters.hospitalId } : {}), ...(filters.localId ? { localId: filters.localId } : {}) }
  return useQuery({ queryKey: [...estoqueKey, 'visao-geral', params], queryFn: async () => (await apiClient.get<VisaoGeralEstoque>('/estoque/visao-geral', { params })).data })
}

export function useAlertasEstoque(enabled = true, escopo: { localId?: string; hospitalId?: string } = {}) {
  const params = { ...(escopo.localId ? { localId: escopo.localId } : {}), ...(escopo.hospitalId ? { hospitalId: escopo.hospitalId } : {}) }
  return useQuery({ queryKey: [...estoqueKey, 'alertas', params], queryFn: async () => (await apiClient.get<AlertaEstoque[]>('/estoque/alertas', { params })).data, enabled })
}

/** Story 30.5: saldos negativos (baixa offline maior que o saldo), para o Admin corrigir. */
export function useDivergencias(enabled = true) {
  return useQuery({ queryKey: [...estoqueKey, 'divergencias'], queryFn: async () => (await apiClient.get<SaldoEstoque[]>('/estoque/divergencias')).data, enabled })
}

export function useContagens(filters: { localId?: string; status?: string } = {}) {
  const params = { ...(filters.localId ? { localId: filters.localId } : {}), ...(filters.status ? { status: filters.status } : {}) }
  return useQuery({ queryKey: [...estoqueKey, 'contagens', params], queryFn: async () => (await apiClient.get<Contagem[]>('/estoque/contagens', { params })).data })
}

export function useContagem(id: string) {
  return useQuery({ queryKey: [...estoqueKey, 'contagem', id], queryFn: async () => (await apiClient.get<DetalheContagem>(`/estoque/contagens/${id}`)).data, enabled: Boolean(id) })
}

export function useAbrirContagem() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async (data: { localId: string; observacao?: string | null }) => (await apiClient.post<Contagem>('/estoque/contagens', data)).data, onSuccess: invalidate })
}

export function useRegistrarContagem() {
  const invalidate = useInvalidateEstoque()
  return useMutation({ mutationFn: async ({ contagemId, data }: { contagemId: string; data: RegistroContagemInput }) => (await apiClient.post(`/estoque/contagens/${contagemId}/itens`, data)).data, onSuccess: invalidate })
}

/** fechar | aprovar | cancelar */
export function useAcaoContagem() {
  const invalidate = useInvalidateEstoque()
  return useMutation({
    mutationFn: async ({ contagemId, acao, motivo }: { contagemId: string; acao: 'fechar' | 'aprovar' | 'cancelar'; motivo?: string | null }) =>
      (await apiClient.post(`/estoque/contagens/${contagemId}/${acao}`, acao === 'aprovar' ? { motivo: motivo ?? null } : undefined)).data,
    onSuccess: invalidate,
  })
}

Object.assign(errorMessages, {
  FINALIDADE_INVALIDA: 'Escolha a finalidade da retirada (OT, chamado ou uso geral com descrição).',
  SEM_DEVOLUCAO: 'Consumível descartável não tem devolução.',
  QUANTIDADE_INVALIDA: 'A quantidade precisa ficar entre zero e o que falta devolver.',
  MOTIVO_OBRIGATORIO: 'Devolver menos do que foi retirado exige o motivo (perda, consumo ou dano).',
  RETIRADA_ENCERRADA: 'Esta retirada já foi devolvida ou encerrada.',
  CONTAGEM_EM_ANDAMENTO: 'Já existe uma contagem em andamento neste local.',
  CONTAGEM_NAO_ABERTA: 'A contagem não está mais aberta para registros.',
  CONTAGEM_STATUS_INVALIDO: 'A contagem mudou de situação. Atualize a página.',
  CONTAGEM_ENCERRADA: 'A contagem já foi encerrada.',
  UNIDADES_INVALIDAS: 'Alguma unidade escolhida não é deste item.',
})

/** Tom do selo da situação da contagem. */
export const TOM_CONTAGEM: Record<StatusContagem, StatusTone> = { aberta: 'info', fechada: 'warning', aprovada: 'success', cancelada: 'neutral' }

// Ajuste do Pedro: o aviso do item vira um ícone com o detalhe no tooltip.
const dataCurta = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })

/** Linhas do tooltip: "Abaixo do mínimo: 185 de 200 un" e "Lote X vence em 20 dias (12/12)". */
export function textosAlertaItem(item: ItemEstoque, saldo: number, abaixo: boolean, alertas: AlertaEstoque[]): string[] {
  const linhas: string[] = []
  if (abaixo) linhas.push(`Abaixo do mínimo: ${formatQtd(saldo)} de ${formatQtd(item.estoqueMinimo)} ${item.unidade}`)
  const lotes = alertas.filter((a) => a.tipo === 'vencimento' && a.itemId === item.id)
  for (const a of lotes) {
    const quando = a.validade ? ` (${dataCurta.format(new Date(`${a.validade}T00:00:00Z`))})` : ''
    const dias = a.diasParaVencer
    const prazo = dias === null ? 'vencendo' : dias < 0 ? `venceu há ${-dias} ${-dias === 1 ? 'dia' : 'dias'}` : dias === 0 ? 'vence hoje' : `vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
    linhas.push(`Lote ${a.lote ?? 'sem número'} ${prazo}${quando}`)
  }
  // Técnico (sem os alertas do Admin): só o sinal do servidor.
  if (item.loteVencendo && lotes.length === 0) linhas.push('Lote vencendo ou vencido')
  return linhas
}
