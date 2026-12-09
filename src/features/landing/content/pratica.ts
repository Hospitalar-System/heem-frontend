import type { ChaveCapturaWeb, ChaveTela } from '../assets/telas'

export interface CardDaPratica {
  /** Âncora do card (usada pelo menu e pela caixa de pergunta). */
  id: string
  tipo: 'Aplicativo' | 'Painel web'
  nome: string
  texto: string
  itens: string[]
  telas?: ChaveTela[]
  captura?: ChaveCapturaWeb
}

export const cartoes: CardDaPratica[] = [
  {
    id: 'pratica-ordens',
    tipo: 'Aplicativo',
    nome: 'Ordens atrasadas',
    texto: 'O técnico vê primeiro o que está atrasado, com equipamento, setor e prazo, e abre a OT com um toque.',
    itens: ['Ordens agendadas, em andamento e atrasadas', 'Equipamento e setor na própria linha', 'Funciona sem internet'],
    telas: ['minhasOts', 'chamados'],
  },
  {
    id: 'pratica-ficha',
    tipo: 'Aplicativo',
    nome: 'Ficha do equipamento',
    texto: 'Modelo, fabricante, número de série e setor num só lugar, com atalhos para abrir chamado e ver o histórico.',
    itens: ['Etiqueta com QR code', 'Histórico e checklist', 'Chamado aberto direto da ficha'],
    telas: ['fichaEquipamento'],
  },
  {
    id: 'pratica-dashboard',
    tipo: 'Painel web',
    nome: 'Dashboard e indicadores',
    texto: 'Disponibilidade, tempos de atendimento e de resolução, MTBF e chamados por severidade, numa tela só.',
    itens: ['Indicadores por hospital e setor', 'SLAs vencidos e preventivas atrasadas em destaque', 'Exportação em PDF e Excel'],
    captura: 'dashboard',
  },
  {
    id: 'pratica-estoque',
    tipo: 'Painel web',
    nome: 'Estoque e compras',
    texto: 'Saldo por local, valor em estoque, itens abaixo do mínimo e consumo do período, da requisição à nota fiscal.',
    itens: ['Alerta de mínimo e lotes vencendo', 'Retiradas e devoluções por técnico', 'Requisição, cotações e nota fiscal'],
    captura: 'estoque',
  },
  {
    id: 'pratica-contratos',
    tipo: 'Painel web',
    nome: 'Contratos e custos',
    texto: 'Custo de manutenção por período e por equipamento, com limite sobre o valor de aquisição e contratos com aviso de vencimento.',
    itens: ['Contrato no chamado', 'Aviso de vencimento', 'Depreciação ao longo da vida útil'],
    captura: 'contratos',
  },
]
