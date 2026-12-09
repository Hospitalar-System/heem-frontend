import { Boxes, ChartLine, CircleHelp, FileText, LayoutGrid, Layers, Mail, ScrollText, ShieldCheck, Sparkles, Users, Wrench, type LucideIcon } from 'lucide-react'

/** Destino de um item: âncora da página inicial (`hash`) ou rota própria (`rota`). */
export interface ItemNavegacao {
  id: string
  titulo: string
  /** Uma linha. */
  descricao: string
  icone: LucideIcon
  hash?: string
  rota?: string
}

export interface SecaoNavegacao {
  titulo?: string
  itens: ItemNavegacao[]
}

export interface GrupoNavegacao {
  id: 'plataforma' | 'sobre'
  rotulo: string
  /** Largura do painel, em px. */
  largura: number
  secoes: SecaoNavegacao[]
}

/** Story 48.1: dois grupos com painel e "Para quem" como link direto. */
export const grupos: GrupoNavegacao[] = [
  {
    id: 'plataforma',
    rotulo: 'Plataforma',
    largura: 700,
    secoes: [
      {
        titulo: 'O Veron',
        itens: [
          { id: 'visao-geral', titulo: 'Visão geral', descricao: 'Do chamado ao custo, em um fluxo', icone: LayoutGrid, hash: '#do-chamado-ao-custo' },
          { id: 'na-pratica', titulo: 'Na prática', descricao: 'As telas do Veron, uma a uma', icone: Layers, hash: '#na-pratica' },
          { id: 'recursos', titulo: 'Recursos', descricao: 'O que o Veron faz no dia a dia', icone: Sparkles, hash: '#recursos' },
          { id: 'conformidade', titulo: 'Conformidade', descricao: 'Apoia o seu processo e as normas', icone: ShieldCheck, hash: '#conformidade' },
        ],
      },
      {
        titulo: 'Funcionalidades',
        itens: [
          { id: 'operacao', titulo: 'Operação', descricao: 'Chamados, OTs e preventivas', icone: Wrench, hash: '#pratica-ordens' },
          { id: 'estoque', titulo: 'Estoque e compras', descricao: 'Peças, lotes e requisições', icone: Boxes, hash: '#pratica-estoque' },
          { id: 'contratos', titulo: 'Contratos e custos', descricao: 'Cobertura, vencimento e custo', icone: ScrollText, hash: '#pratica-contratos' },
          { id: 'gestao', titulo: 'Gestão', descricao: 'Indicadores e relatórios', icone: ChartLine, hash: '#pratica-dashboard' },
        ],
      },
    ],
  },
  {
    id: 'sobre',
    rotulo: 'Sobre o Veron',
    largura: 340,
    secoes: [
      {
        itens: [
          { id: 'sobre-nos', titulo: 'Sobre nós', descricao: 'Quem faz o Veron', icone: Users, rota: '/sobre' },
          { id: 'contato', titulo: 'Contato', descricao: 'Agende uma demonstração', icone: Mail, hash: '#contato' },
          { id: 'faq', titulo: 'Perguntas frequentes', descricao: 'Dúvidas comuns, respondidas', icone: CircleHelp, hash: '#faq' },
          { id: 'privacidade', titulo: 'Privacidade e termos', descricao: 'Como tratamos os dados', icone: FileText, rota: '/privacidade' },
        ],
      },
    ],
  },
]

export const linkDireto = { id: 'para-quem', rotulo: 'Para quem', hash: '#para-quem' } as const

/** Rotas que contam como "item atual" de cada grupo. */
export const rotasDoGrupo: Record<GrupoNavegacao['id'], string[]> = {
  plataforma: [],
  sobre: ['/sobre', '/privacidade', '/termos'],
}
