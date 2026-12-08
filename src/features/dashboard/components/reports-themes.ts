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

export const temaLabel = (id: string) => TEMAS.find((tema) => tema.id === id)?.label ?? 'Tema'
/** Só os quatro primeiros aceitam setor e agrupamento. */
export const temaComSetor = (id: TemaId) => !['estoque_compras', 'custos_contratos', 'equipe'].includes(id)
