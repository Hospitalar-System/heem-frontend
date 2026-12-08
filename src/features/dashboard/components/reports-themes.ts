/** Story 39.3 e 39.4: temas dos indicadores; os valores são os do parâmetro `tema` da exportação. */
export const TEMAS = [
  { id: 'visao_geral', slug: 'visao-geral', label: 'Visão geral' },
  { id: 'chamados', slug: 'chamados', label: 'Chamados' },
  { id: 'preventivas_ots', slug: 'preventivas-ots', label: 'Preventivas e OTs' },
  { id: 'equipamentos', slug: 'equipamentos', label: 'Equipamentos' },
  { id: 'estoque_compras', slug: 'estoque-compras', label: 'Estoque e compras' },
  { id: 'custos_contratos', slug: 'custos-contratos', label: 'Custos e contratos' },
  { id: 'equipe', slug: 'equipe', label: 'Equipe' },
] as const

export type TemaId = (typeof TEMAS)[number]['id']

export const TEMAS_IDS = TEMAS.map((tema) => tema.id) as [TemaId, ...TemaId[]]

/** Atalhos de cada aba para os relatórios do catálogo (ids dos cartões). */
export const RELATORIOS_DO_TEMA: Record<TemaId, string[]> = {
  visao_geral: ['indicadores'],
  chamados: ['chamados', 'emergencias', 'comprovante-chamado'],
  preventivas_ots: ['ordens_trabalho', 'campanha', 'laudo-ot'],
  equipamentos: ['dossie-equipamento', 'evolucao_parque', 'posicao_parque', 'medicoes'],
  estoque_compras: ['movimentacao_estoque', 'compras'],
  custos_contratos: ['custos', 'orcamentos', 'contratos'],
  equipe: ['produtividade'],
}

export const rotaDoTema = (rotaBase: string, tema: (typeof TEMAS)[number]) => (tema.id === 'visao_geral' ? rotaBase : `${rotaBase}/${tema.slug}`)

export const temaLabel = (id: string) => TEMAS.find((tema) => tema.id === id)?.label ?? 'Tema'
/** Só os quatro primeiros aceitam setor e agrupamento. */
export const temaComSetor = (id: TemaId) => !['estoque_compras', 'custos_contratos', 'equipe'].includes(id)
