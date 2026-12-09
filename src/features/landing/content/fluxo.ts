import { ChartLine, FileSignature, Wrench, Boxes } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface EtapaDoFluxo {
  titulo: string
  icone: LucideIcon
  /** Funções que existem hoje; conferidas contra docs/planejamento.md (seção "O que está pronto"). */
  funcoes: string[]
}

export const etapas: EtapaDoFluxo[] = [
  {
    titulo: 'Operação',
    icone: Wrench,
    funcoes: [
      'Chamados com severidade, pausa e prazo',
      'Ordens de serviço corretivas e preventivas',
      'Checklists e medições no app, até offline',
    ],
  },
  {
    titulo: 'Estoque e compras',
    icone: Boxes,
    funcoes: [
      'Estoque de peças com alerta de mínimo',
      'Requisição, cotações e nota fiscal',
      'Retirada de peças em campo',
    ],
  },
  {
    titulo: 'Contratos e custos',
    icone: FileSignature,
    funcoes: [
      'Contratos com aviso de vencimento',
      'Orçamento com decisão registrada',
      'Custo e depreciação por equipamento',
    ],
  },
  {
    titulo: 'Gestão',
    icone: ChartLine,
    funcoes: [
      'MTBF, disponibilidade e tempos',
      'Produtividade e custos por hospital',
      'Exportação em PDF e Excel',
    ],
  },
]
