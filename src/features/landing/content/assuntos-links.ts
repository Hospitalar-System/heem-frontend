/**
 * Caminho, nome e metas das páginas de assunto. O rodapé e o SEO usam só isto: o texto delas (assuntos.ts) fica fora
 * do pacote da página inicial.
 */
export const LINKS_DE_ASSUNTO = [
  {
  path: '/gestao-de-equipamentos-hospitalares',
  nome: 'Gestão de equipamentos hospitalares',
  title: 'Gestão de equipamentos hospitalares | VERON',
  description: 'Como organizar o parque de equipamentos de um hospital: inventário, ficha, localização, criticidade, contratos e custos, e onde o VERON ajuda.',
  },
  {
  path: '/manutencao-preventiva-hospitalar',
  nome: 'Manutenção preventiva hospitalar',
  title: 'Manutenção preventiva hospitalar | VERON',
  description: 'Como montar um plano de manutenção preventiva para equipamentos hospitalares: periodicidade, checklist, agenda, registro e indicadores.',
  },
  {
  path: '/software-de-engenharia-clinica',
  nome: 'Software de engenharia clínica',
  title: 'Software de engenharia clínica: o que avaliar | VERON',
  description: 'O que perguntar antes de escolher um software de engenharia clínica, e como o VERON responde: inventário, chamados, preventivas, estoque, custos e dados.',
  },
  {
  path: '/rdc-509',
  nome: 'RDC 509/2021',
  title: 'RDC 509/2021: gerenciamento de tecnologias em saúde | VERON',
  description: 'Resumo da RDC 509/2021 da Anvisa, artigo por artigo nos pontos que afetam a engenharia clínica: plano, responsável, registros, rastreabilidade e prazos.',
  },
] as const

export function metaDeAssunto(path: (typeof LINKS_DE_ASSUNTO)[number]['path']) {
  return LINKS_DE_ASSUNTO.find((l) => l.path === path)!
}
