import type { Interesse } from './vitrine'

/**
 * Lista fixa de destinos da caixa de pergunta do hero. A busca roda só no navegador,
 * sobre estes termos: nada do que é digitado é enviado, guardado ou medido.
 */
export type AlvoDeBusca =
  | { tipo: 'painel'; id: Interesse }
  | { tipo: 'ancora'; id: string }

export interface DestinoDeBusca {
  id: string
  nome: string
  /** Onde a escolha leva, mostrado ao lado do nome. */
  onde: 'No painel do hero' | 'Na prática' | 'Em Recursos'
  alvo: AlvoDeBusca
  /** Palavras e sinônimos que o visitante pode digitar. */
  termos: string[]
}

export const destinos: DestinoDeBusca[] = [
  { id: 'painel-chamado', nome: 'Abrir um chamado', onde: 'No painel do hero', alvo: { tipo: 'painel', id: 'chamado' }, termos: ['chamado', 'abrir', 'ocorrência', 'problema', 'falha', 'emergência', 'severidade'] },
  { id: 'painel-equipamento', nome: 'Consultar um equipamento', onde: 'No painel do hero', alvo: { tipo: 'painel', id: 'equipamento' }, termos: ['equipamento', 'consultar', 'ficha', 'etiqueta', 'qr', 'série', 'fabricante'] },
  { id: 'painel-ordens', nome: 'Ver ordens atrasadas', onde: 'No painel do hero', alvo: { tipo: 'painel', id: 'ordens' }, termos: ['ordem', 'ordens', 'os', 'ot', 'atrasada', 'atraso', 'fila', 'prazo'] },
  { id: 'painel-indicadores', nome: 'Acompanhar indicadores', onde: 'No painel do hero', alvo: { tipo: 'painel', id: 'indicadores' }, termos: ['indicador', 'indicadores', 'disponibilidade', 'mtbf', 'dashboard', 'painel', 'gestão', 'relatório'] },
  { id: 'pratica-ordens', nome: 'Ordens atrasadas', onde: 'Na prática', alvo: { tipo: 'ancora', id: 'pratica-ordens' }, termos: ['ordem', 'ordens', 'atrasada', 'app', 'aplicativo', 'celular', 'técnico'] },
  { id: 'pratica-ficha', nome: 'Ficha do equipamento', onde: 'Na prática', alvo: { tipo: 'ancora', id: 'pratica-ficha' }, termos: ['ficha', 'equipamento', 'histórico', 'qr', 'app', 'aplicativo'] },
  { id: 'pratica-dashboard', nome: 'Dashboard e indicadores', onde: 'Na prática', alvo: { tipo: 'ancora', id: 'pratica-dashboard' }, termos: ['dashboard', 'indicador', 'indicadores', 'disponibilidade', 'mtbf', 'painel', 'gestão', 'pdf', 'excel'] },
  { id: 'pratica-estoque', nome: 'Estoque e compras', onde: 'Na prática', alvo: { tipo: 'ancora', id: 'pratica-estoque' }, termos: ['estoque', 'compras', 'peça', 'peças', 'insumo', 'fornecedor', 'cotação', 'requisição'] },
  { id: 'pratica-contratos', nome: 'Contratos e custos', onde: 'Na prática', alvo: { tipo: 'ancora', id: 'pratica-contratos' }, termos: ['contrato', 'contratos', 'custo', 'custos', 'depreciação', 'vencimento', 'garantia'] },
  { id: 'recursos-offline', nome: 'App que funciona offline', onde: 'Em Recursos', alvo: { tipo: 'ancora', id: 'recursos' }, termos: ['offline', 'sem internet', 'sem sinal', 'rede', 'sincronizar', 'campo'] },
  { id: 'recursos-checklist', nome: 'Checklists sob medida', onde: 'Em Recursos', alvo: { tipo: 'ancora', id: 'recursos' }, termos: ['checklist', 'checklists', 'modelo', 'conformidade', 'medição'] },
  { id: 'recursos-preventiva', nome: 'Preventivas em calendário', onde: 'Em Recursos', alvo: { tipo: 'ancora', id: 'recursos' }, termos: ['preventiva', 'preventivas', 'calendário', 'agenda', 'campanha', 'plano'] },
  { id: 'recursos-orcamento', nome: 'Orçamento e assinatura', onde: 'Em Recursos', alvo: { tipo: 'ancora', id: 'recursos' }, termos: ['orçamento', 'assinatura', 'assinar', 'aprovação'] },
  { id: 'recursos-estoque', nome: 'Estoque de peças e insumos', onde: 'Em Recursos', alvo: { tipo: 'ancora', id: 'recursos' }, termos: ['estoque', 'peça', 'peças', 'lote', 'contagem', 'saldo'] },
  { id: 'recursos-lgpd', nome: 'Dados separados por cliente', onde: 'Em Recursos', alvo: { tipo: 'ancora', id: 'recursos' }, termos: ['lgpd', 'privacidade', 'segurança', 'perfil', 'acesso', 'dados'] },
]

/** Minúsculas e sem acento, para casar "peca", "PEÇA" e "peça". */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

const LIMITE = 3
const MINIMO = 2

/** Até 3 destinos cujo nome ou termos contêm todas as palavras digitadas. */
export function buscar(consulta: string): DestinoDeBusca[] {
  const q = normalizar(consulta)
  if (q.length < MINIMO) return []
  const palavras = q.split(/\s+/).filter(Boolean)
  const pontuados = destinos
    .map((destino, ordem) => {
      const nome = normalizar(destino.nome)
      const termos = destino.termos.map(normalizar)
      const campo = [nome, ...termos].join(' ')
      if (!palavras.every((p) => campo.includes(p))) return null
      const exato = termos.includes(q) || nome === q ? 0 : nome.startsWith(q) || termos.some((t) => t.startsWith(q)) ? 1 : 2
      return { destino, exato, ordem }
    })
    .filter((x): x is { destino: DestinoDeBusca; exato: number; ordem: number } => x !== null)
    .sort((a, b) => a.exato - b.exato || a.ordem - b.ordem)
  return pontuados.slice(0, LIMITE).map((x) => x.destino)
}
