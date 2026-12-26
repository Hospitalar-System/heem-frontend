/**
 * Só o nome e o caminho das páginas de assunto, para o rodapé: o texto delas (assuntos.ts) fica fora do pacote da
 * página inicial.
 */
export const LINKS_DE_ASSUNTO = [
  { path: '/gestao-de-equipamentos-hospitalares', nome: 'Gestão de equipamentos hospitalares' },
  { path: '/manutencao-preventiva-hospitalar', nome: 'Manutenção preventiva hospitalar' },
  { path: '/software-de-engenharia-clinica', nome: 'Software de engenharia clínica' },
  { path: '/rdc-509', nome: 'RDC 509/2021' },
] as const
