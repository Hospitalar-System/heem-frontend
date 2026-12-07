import { z } from 'zod'
import { endOfSystemDay, startOfSystemDay } from '@/lib/system-day'
import { EMERGENCIAS_CONTEUDO, OT_STATUS_VALUES, OT_TIPO_VALUES } from '../api/documents'
import { COMPRAS_CONTEUDO, CONTRATOS_CONTEUDO, SITUACOES_CONTRATO_EXPORT, CUSTOS_CONTEUDO, EXPORT_CONTENTS, EXPORT_FORMATS, MOVIMENTACAO_ESTOQUE_CONTEUDO, ORCAMENTOS_CONTEUDO, POSICAO_PARQUE_CONTEUDO, PRODUTIVIDADE_CONTEUDO, SITUACOES_COMPRA, SITUACOES_ORCAMENTO } from '../api/reports'
import type { ExportRequest } from '../api/reports'

/**
 * Controles que o backend (ExportacaoRequest) aceita. Com false, somem da tela e não entram no corpo.
 */
export const EXPORT_BACKEND_SUPPORT = {
  nivel: true,
  orientacao: true,
  /** Tipo "Emergências" na lista de tipos. */
  emergencias: true,
  /** Filtros tipo e status das Ordens de trabalho (PDF, XLSX e CSV). */
  filtrosOt: true,
  /** Botão "Gerar laudo da OT" na ficha da OT concluída. */
  laudoOt: true,
  /** Botão "Gerar dossiê do equipamento" na ficha do equipamento. */
  dossieEquipamento: true,
  /** Botão "Gerar comprovante" no detalhe do chamado resolvido (Story 22.4). */
  comprovanteChamado: true,
}

/** Tipos exibidos na tela, respeitando as flags de suporte do backend. */
export const visibleExportContents = () => EXPORT_CONTENTS.filter((value) => value !== EMERGENCIAS_CONTEUDO || EXPORT_BACKEND_SUPPORT.emergencias)

/** Orientação padrão do backend por tipo: paisagem nas listagens, retrato nos demais. */
export function defaultOrientation(conteudo: string): 'retrato' | 'paisagem' {
  return ['chamados', 'ordens_trabalho'].includes(conteudo) ? 'paisagem' : 'retrato'
}

export const exportContentLabels: Record<(typeof EXPORT_CONTENTS)[number], string> = {
  chamados: 'Chamados',
  ordens_trabalho: 'Ordens de trabalho',
  medicoes: 'Medições',
  indicadores: 'Indicadores',
  campanha: 'Campanha preventiva',
  emergencias: 'Emergências',
  produtividade: 'Produtividade dos técnicos',
  evolucao_parque: 'Evolução do parque',
  posicao_parque: 'Posição do parque numa data',
  movimentacao_estoque: 'Movimentação do estoque',
  orcamentos: 'Orçamentos',
  custos: 'Custos de manutenção',
  compras: 'Requisições de compra',
  contratos: 'Contratos de manutenção',
}

/** Conteúdos que usam o período da página (os demais: campanha usa a campanha; posição do parque, uma data). */
export const usesPeriod = (conteudo: string) => conteudo !== 'campanha' && conteudo !== POSICAO_PARQUE_CONTEUDO
/** Produtividade não filtra por setor (o backend não aceita setorId nela). */
export const usesSector = (conteudo: string) => conteudo !== PRODUTIVIDADE_CONTEUDO && conteudo !== MOVIMENTACAO_ESTOQUE_CONTEUDO && conteudo !== ORCAMENTOS_CONTEUDO && conteudo !== COMPRAS_CONTEUDO && conteudo !== CONTRATOS_CONTEUDO

export const exportFormatLabels: Record<(typeof EXPORT_FORMATS)[number], string> = { pdf: 'PDF', xlsx: 'XLSX', csv: 'CSV' }

export const exportBuilderSchema = z.object({
  conteudo: z.enum(EXPORT_CONTENTS),
  desde: z.string(),
  ate: z.string(),
  hospitalId: z.string(),
  setorId: z.string(),
  campanhaId: z.string(),
  tipoOt: z.union([z.enum(OT_TIPO_VALUES), z.literal('')]),
  statusOt: z.union([z.enum(OT_STATUS_VALUES), z.literal('')]),
  nivel: z.enum(['resumo', 'completo']),
  orientacao: z.enum(['retrato', 'paisagem']),
  formato: z.enum(EXPORT_FORMATS),
  tecnicoId: z.string(),
  dataReferencia: z.string(),
  localEstoqueId: z.string(),
  categoriaEstoque: z.union([z.enum(['peca', 'insumo', 'ferramenta', 'equipamento_reserva']), z.literal('')]),
  situacaoOrcamento: z.union([z.enum(SITUACOES_ORCAMENTO), z.literal('')]),
  situacaoCompra: z.union([z.enum(SITUACOES_COMPRA), z.literal('')]),
  situacaoContrato: z.union([z.enum(SITUACOES_CONTRATO_EXPORT), z.literal('')]),
  categoriaEquipamentoId: z.string(),
}).superRefine((value, ctx) => {
  if (value.conteudo === 'campanha') {
    if (!value.campanhaId) ctx.addIssue({ code: 'custom', path: ['campanhaId'], message: 'Escolha a campanha.' })
    return
  }
  if (value.conteudo === POSICAO_PARQUE_CONTEUDO) {
    const erro = dataReferenciaError(value.dataReferencia)
    if (erro) ctx.addIssue({ code: 'custom', path: ['dataReferencia'], message: erro })
    return
  }
  if (!value.desde) ctx.addIssue({ code: 'custom', path: ['desde'], message: 'Informe a data inicial.' })
  if (!value.ate) ctx.addIssue({ code: 'custom', path: ['ate'], message: 'Informe a data final.' })
  if (value.desde && value.ate && value.desde > value.ate) ctx.addIssue({ code: 'custom', path: ['ate'], message: 'A data final deve ser igual ou posterior à data inicial.' })
})

export type ExportBuilderValues = z.infer<typeof exportBuilderSchema>

const startOfDay = startOfSystemDay
const endOfDay = endOfSystemDay

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Data de referência da posição do parque: obrigatória e nunca no futuro (o backend responde 400 DATA_FUTURA). */
export function dataReferenciaError(value: string, now = new Date()): string | null {
  if (!value) return 'Informe a data de referência.'
  if (value > isoDate(now)) return 'A data de referência não pode estar no futuro.'
  return null
}

/** Padrão: últimos 30 dias, incluindo hoje; a posição do parque começa em hoje. */
export function defaultExportValues(now = new Date(), conteudo: ExportBuilderValues['conteudo'] = 'chamados'): ExportBuilderValues {
  const from = new Date(now)
  from.setDate(from.getDate() - 29)
  return { conteudo, desde: isoDate(from), ate: isoDate(now), hospitalId: '', setorId: '', campanhaId: '', tipoOt: '', statusOt: '', nivel: 'completo', orientacao: defaultOrientation(conteudo), formato: 'pdf', tecnicoId: '', dataReferencia: isoDate(now), localEstoqueId: '', categoriaEstoque: '', situacaoOrcamento: '', situacaoCompra: '', situacaoContrato: '', categoriaEquipamentoId: '' }
}

/** Hoje no formato do DatePicker (AAAA-MM-DD), para o limite da data de referência. */
export const todayIso = (now = new Date()) => isoDate(now)

/** Corpo do POST: nível e orientação só para PDF (CSV/XLSX ignoram); o backend aceita qualquer caixa, enviamos maiúsculas. */
export function buildExportBody(values: ExportBuilderValues): ExportRequest {
  const pdf = values.formato === 'pdf'
  const layout = {
    ...(EXPORT_BACKEND_SUPPORT.nivel && pdf ? { nivel: values.nivel.toUpperCase() as 'RESUMO' | 'COMPLETO' } : {}),
    ...(EXPORT_BACKEND_SUPPORT.orientacao && pdf ? { orientacao: values.orientacao.toUpperCase() as 'RETRATO' | 'PAISAGEM' } : {}),
  }
  if (values.conteudo === 'campanha') return { conteudo: 'campanha', formato: values.formato, campanhaId: values.campanhaId, ...layout }
  if (values.conteudo === POSICAO_PARQUE_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      dataReferencia: values.dataReferencia,
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.hospitalId && values.setorId ? { setorId: values.setorId } : {}),
    }
  }
  if (values.conteudo === MOVIMENTACAO_ESTOQUE_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      desde: startOfDay(values.desde),
      ate: endOfDay(values.ate),
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.localEstoqueId ? { localEstoqueId: values.localEstoqueId } : {}),
      ...(values.categoriaEstoque ? { categoriaEstoque: values.categoriaEstoque } : {}),
    }
  }
  if (values.conteudo === CUSTOS_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      desde: startOfDay(values.desde),
      ate: endOfDay(values.ate),
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.hospitalId && values.setorId ? { setorId: values.setorId } : {}),
      ...(values.categoriaEquipamentoId ? { categoriaEquipamentoId: values.categoriaEquipamentoId } : {}),
    }
  }
  if (values.conteudo === ORCAMENTOS_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      desde: startOfDay(values.desde),
      ate: endOfDay(values.ate),
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.situacaoOrcamento ? { situacaoOrcamento: values.situacaoOrcamento } : {}),
    }
  }
  if (values.conteudo === COMPRAS_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      desde: startOfDay(values.desde),
      ate: endOfDay(values.ate),
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.situacaoCompra ? { situacaoOrcamento: values.situacaoCompra } : {}),
    }
  }
  if (values.conteudo === CONTRATOS_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      desde: startOfDay(values.desde),
      ate: endOfDay(values.ate),
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.situacaoContrato ? { situacaoOrcamento: values.situacaoContrato } : {}),
    }
  }
  if (values.conteudo === PRODUTIVIDADE_CONTEUDO) {
    return {
      conteudo: values.conteudo,
      formato: values.formato,
      ...layout,
      desde: startOfDay(values.desde),
      ate: endOfDay(values.ate),
      ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
      ...(values.tecnicoId ? { tecnicoId: values.tecnicoId } : {}),
    }
  }
  return {
    conteudo: values.conteudo,
    formato: values.formato,
    ...layout,
    desde: startOfDay(values.desde),
    ate: endOfDay(values.ate),
    ...(EXPORT_BACKEND_SUPPORT.filtrosOt && values.conteudo === 'ordens_trabalho' && values.tipoOt ? { tipo: values.tipoOt } : {}),
    ...(EXPORT_BACKEND_SUPPORT.filtrosOt && values.conteudo === 'ordens_trabalho' && values.statusOt ? { status: values.statusOt } : {}),
    ...(values.hospitalId ? { hospitalId: values.hospitalId } : {}),
    ...(values.hospitalId && values.setorId ? { setorId: values.setorId } : {}),
  }
}

/** Mensagem amigável por code do backend; 503 SERVICO_OCUPADO pede nova tentativa. */
export function exportErrorMessage(error: unknown): string {
  const response = typeof error === 'object' && error !== null && 'response' in error
    ? (error as { response?: { status?: number; data?: { code?: string; detail?: string } } }).response
    : undefined
  const code = response?.data?.code
  if (response?.status === 503 || code === 'SERVICO_OCUPADO') return 'O serviço de relatórios está ocupado no momento. Aguarde alguns instantes e tente novamente.'
  if (code === 'CAMPANHA_NAO_ENCONTRADA') return 'Campanha não encontrada. Atualize a lista e escolha outra.'
  if (code === 'DATA_FUTURA') return 'A data de referência não pode estar no futuro.'
  return response?.data?.detail || (code ? `Não foi possível gerar o relatório (${code}).` : 'Não foi possível gerar o relatório. Tente novamente.')
}

/** "Completo · Paisagem" a partir dos valores efetivos devolvidos pelo backend (qualquer caixa). */
export function exportLayoutLabel(nivel?: string | null, orientacao?: string | null) {
  const pretty = (value?: string | null) => (value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : '')
  return [pretty(nivel), pretty(orientacao)].filter(Boolean).join(' · ')
}

/** Nome do arquivo baixado: relatorio-<tipo>-<data>.<extensão>. */
export function exportFilename(body: ExportRequest, now = new Date()) {
  return `relatorio-${body.conteudo.replaceAll('_', '-')}-${isoDate(now)}.${body.formato}`
}
