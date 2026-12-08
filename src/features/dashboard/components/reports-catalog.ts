import { EXPORT_CONTENTS } from '../api/reports'
import { exportContentLabels } from './export-builder-model'
import { ROTA_RELATORIOS } from './reports-routes'

export type TipoDeRelatorio = (typeof EXPORT_CONTENTS)[number]

export interface CartaoDeRelatorio {
  id: string
  titulo: string
  /** Uma frase sobre o que o relatório traz. */
  descricao: string
  to: string
  /** Presente nos relatórios gerados pela exportação; ausente nos documentos de um item só. */
  conteudo?: TipoDeRelatorio
}

const doTipo = (conteudo: TipoDeRelatorio, descricao: string): CartaoDeRelatorio => ({ id: conteudo, conteudo, titulo: exportContentLabels[conteudo], descricao, to: `${ROTA_RELATORIOS}/${conteudo}` })

/** Story 39.2: um cartão por relatório, agrupado por tema. */
export const CATALOGO: { tema: string; cartoes: CartaoDeRelatorio[] }[] = [
  { tema: 'Chamados e OTs', cartoes: [
    doTipo('chamados', 'Os chamados do período, com situação, severidade e prazos.'),
    doTipo('emergencias', 'Os chamados de emergência do período e como foram atendidos.'),
    doTipo('ordens_trabalho', 'As ordens de trabalho do período, com filtro por tipo e situação.'),
    doTipo('medicoes', 'As medições registradas e a conformidade de cada uma.'),
    doTipo('campanha', 'O andamento e o resultado de uma campanha de preventiva.'),
    { id: 'comprovante-chamado', titulo: 'Comprovante do chamado', descricao: 'Documento de um chamado resolvido. Escolha o chamado na lista.', to: '/tickets' },
    { id: 'laudo-ot', titulo: 'Laudo da OT', descricao: 'Documento de uma OT concluída. Escolha a OT na lista.', to: '/work-orders' },
  ] },
  { tema: 'Equipamentos', cartoes: [
    { id: 'dossie-equipamento', titulo: 'Dossiê do equipamento', descricao: 'O histórico completo de um equipamento. Escolha o equipamento na lista.', to: '/assets' },
    doTipo('evolucao_parque', 'Como o parque mudou de estado ao longo do período.'),
    doTipo('posicao_parque', 'Como o parque estava em uma data escolhida.'),
  ] },
  { tema: 'Estoque e compras', cartoes: [
    doTipo('movimentacao_estoque', 'Entradas, saídas e ajustes do estoque no período.'),
    doTipo('compras', 'As requisições de compra, com situação e valores.'),
  ] },
  { tema: 'Custos e contratos', cartoes: [
    doTipo('custos', 'Quanto a manutenção custou no período, por equipamento.'),
    doTipo('orcamentos', 'Os orçamentos do período e a decisão de cada um.'),
    doTipo('contratos', 'Os contratos de manutenção, com vigência, valor e cobertura.'),
  ] },
  { tema: 'Equipe', cartoes: [
    doTipo('produtividade', 'O que cada técnico concluiu e o tempo médio de execução.'),
  ] },
  { tema: 'Indicadores', cartoes: [
    doTipo('indicadores', 'Os indicadores de manutenção do período em um documento.'),
  ] },
]

export const cartaoDoTipo = (tipo: string | undefined) => CATALOGO.flatMap((grupo) => grupo.cartoes).find((cartao) => cartao.conteudo === tipo)
