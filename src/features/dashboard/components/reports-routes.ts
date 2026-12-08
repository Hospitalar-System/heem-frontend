/** Story 39.1: endereços da área "Relatórios & Indicadores". */
export const ROTA_INDICADORES = '/reports/indicadores'
export const ROTA_RELATORIOS = '/reports/relatorios'

export const ABAS_DE_RELATORIOS = [
  { label: 'Relatórios', to: ROTA_RELATORIOS },
  { label: 'Indicadores', to: ROTA_INDICADORES },
]

/** Para onde vão o menu e o endereço antigo `/reports`. */
export const ABA_PADRAO = ROTA_INDICADORES
