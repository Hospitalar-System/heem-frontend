export interface ItemDeFaq {
  id: string
  pergunta: string
  /** Parágrafos antes da lista. */
  abertura?: string
  /** Itens em lista; cada um pode ter um título em negrito. */
  lista?: { titulo?: string; texto: string }[]
  /** Parágrafo depois da lista. */
  fecho?: string
  link?: { texto: string; to: string }
}

/**
 * Perguntas e respostas finais. A página (PerguntasFrequentes.tsx) mostra o mesmo texto; este arquivo alimenta a marcação
 * estruturada FAQPage, e um teste garante que os dois não se afastem. O que ainda não foi aprovado não entra.
 */
export const faq: ItemDeFaq[] = [
  {
    id: 'dados',
    pergunta: 'Onde ficam os dados e quem pode vê-los?',
    abertura:
      'Os dados de cada cliente ficam isolados dos demais: um hospital ou prestadora só enxerga o que é seu, e dentro da conta cada usuário vê apenas o que o seu perfil permite. Informamos a região de hospedagem por escrito antes da contratação.',
  },
  {
    id: 'lgpd',
    pergunta: 'O VERON está de acordo com a LGPD?',
    abertura: 'O VERON foi construído com os princípios da LGPD em mente:',
    lista: [
      { titulo: 'Separação por cliente', texto: 'cada cliente tem seus dados isolados.' },
      { titulo: 'Registro das ações', texto: 'as ações no sistema ficam registradas e podem ser rastreadas.' },
      { titulo: 'Minimização', texto: 'coletamos apenas os dados necessários para a operação.' },
      { titulo: 'Encarregado', texto: 'o contato está na Política de Privacidade.' },
    ],
    link: { texto: 'Ler a Política de Privacidade', to: '/privacidade' },
  },
  {
    id: 'offline',
    pergunta: 'Funciona sem internet?',
    abertura:
      'App do técnico, para Android: sim. O técnico registra o atendimento no próprio aparelho, e os dados sincronizam quando a conexão volta. Isso cobre porões, subsolos e áreas hospitalares com sinal fraco. Painel web: precisa de conexão com a internet.',
  },
  {
    id: 'equipamentos',
    pergunta: 'Como entram os equipamentos que já temos?',
    abertura: 'Você escolhe o caminho que combina com o seu parque:',
    lista: [
      { titulo: 'Cadastro manual', texto: 'equipamento a equipamento.' },
      { titulo: 'Importação em lote por planilha', texto: 'para trazer o parque inteiro de uma vez.' },
      { titulo: 'Etiqueta que o hospital já usa', texto: 'o aplicativo lê o QR code, vincula ao equipamento e abre o histórico dele.' },
    ],
  },
  {
    id: 'implantacao',
    pergunta: 'Como é a implantação e quanto tempo leva?',
    abertura: 'A implantação do VERON tem quatro etapas:',
    lista: [
      { titulo: 'Levantamento', texto: 'entendemos o seu parque, seus perfis de usuário e seus fluxos atuais.' },
      { titulo: 'Carga inicial', texto: 'cadastramos ou importamos os equipamentos e usuários.' },
      { titulo: 'Treinamento', texto: 'sessão online de 2 a 3 horas por perfil, administrador e técnicos, com material de apoio.' },
      { titulo: 'Acompanhamento', texto: '30 dias após o início, por e-mail e WhatsApp em horário comercial.' },
    ],
    fecho: 'O prazo total depende do tamanho do parque e da qualidade dos dados de origem; em geral, de alguns dias a poucas semanas.',
  },
]

/** Texto corrido de um item, usado na marcação estruturada (schema.org/FAQPage). */
export function respostaEmTexto(item: ItemDeFaq): string {
  const partes = [item.abertura, ...(item.lista ?? []).map((l) => (l.titulo ? `${l.titulo}: ${l.texto}` : l.texto)), item.fecho]
  return partes.filter(Boolean).join(' ')
}
