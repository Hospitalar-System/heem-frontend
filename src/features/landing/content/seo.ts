import { DESCRICAO_SEO, EMAIL_CONTATO, NOME_COMPLETO, NOME_PRODUTO } from '../brand.ts'
import { assuntoDaRota, assuntos } from './assuntos.ts'
import { faq, respostaEmTexto } from './faq.ts'

/**
 * Fonte única do SEO da landing. É usada pelas páginas (título e metas no cliente) e pelo build (vite.config.ts:
 * cópias estáticas das rotas públicas e dados estruturados), então não pode importar React nem nada fora do conteúdo.
 */

/** Imagem de compartilhamento (1200x630, no visual da v5). */
export const IMAGEM_OG = '/og-landing.png'

export interface MetaRota {
  path: string
  title: string
  description: string
}

export const DESCRICAO_SOBRE = `Conheça o ${NOME_PRODUTO}, plataforma de gestão da engenharia clínica, e os fundadores que estão construindo soluções para conectar equipamentos, chamados e manutenção hospitalar.`
export const DESCRICAO_PRIVACIDADE = `Como o ${NOME_PRODUTO} trata dados pessoais de quem visita o site e de quem usa a plataforma e o aplicativo, conforme a LGPD.`
export const DESCRICAO_TERMOS = `Condições para acessar e usar o site, a plataforma e o aplicativo do ${NOME_PRODUTO}.`

/** Rotas públicas indexáveis (index, follow). A primeira é a landing. */
export const ROTAS_PUBLICAS: MetaRota[] = [
  { path: '/', title: NOME_COMPLETO, description: DESCRICAO_SEO },
  { path: '/sobre', title: `Sobre nós | ${NOME_PRODUTO}`, description: DESCRICAO_SOBRE },
  { path: '/privacidade', title: `Política de Privacidade | ${NOME_PRODUTO}`, description: DESCRICAO_PRIVACIDADE },
  { path: '/termos', title: `Termos de Uso | ${NOME_PRODUTO}`, description: DESCRICAO_TERMOS },
  ...assuntos.map((a) => ({ path: a.path, title: a.title, description: a.description })),
]

/** Telas de acesso: fora da busca (o Disallow do robots.txt sozinho não tira uma página que já tenha link para ela). */
export const ROTAS_SEM_INDEXAR: MetaRota[] = [
  { path: '/login', title: `Entrar | ${NOME_PRODUTO}`, description: `Acesso ao painel do ${NOME_PRODUTO}.` },
  { path: '/esqueci-senha', title: `Esqueci minha senha | ${NOME_PRODUTO}`, description: `Recuperação de senha do ${NOME_PRODUTO}.` },
  { path: '/redefinir-senha', title: `Redefinir senha | ${NOME_PRODUTO}`, description: `Definição de nova senha do ${NOME_PRODUTO}.` },
]

export function metaDaRota(path: string): MetaRota {
  const meta = ROTAS_PUBLICAS.find((m) => m.path === path)
  if (!meta) throw new Error(`rota pública sem metas: ${path}`)
  return meta
}

export const ROBOTS_INDEXAR = 'index, follow'
export const ROBOTS_NAO_INDEXAR = 'noindex, nofollow'

export const REDES = {
  instagram: 'https://www.instagram.com/veron.system/',
  linkedin: 'https://br.linkedin.com/company/veron-system',
} as const

/** Organization e WebSite: valem para todas as páginas públicas. */
export function dadosEstruturadosBase(siteUrl: string): object[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: NOME_PRODUTO,
      alternateName: NOME_COMPLETO,
      description: DESCRICAO_SEO,
      url: `${siteUrl}/`,
      logo: `${siteUrl}/simbolo-128.png`,
      email: EMAIL_CONTATO ?? undefined,
      sameAs: [REDES.instagram, REDES.linkedin],
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: NOME_COMPLETO, url: `${siteUrl}/`, inLanguage: 'pt-BR' },
  ]
}

/** Só da página inicial: o produto e o FAQ (gerado do mesmo conteúdo da seção de perguntas frequentes). */
export function dadosEstruturadosInicio(siteUrl: string): object[] {
  return [
    ...dadosEstruturadosBase(siteUrl),
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: NOME_COMPLETO,
      url: `${siteUrl}/`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android',
      description: DESCRICAO_SEO,
      inLanguage: 'pt-BR',
    },
    dadosFaq(),
  ]
}

/** Dados de uma rota pública interna: base e, nas páginas de assunto, a trilha e as perguntas exibidas. */
export function dadosDaRota(path: string, siteUrl: string): object[] {
  const assunto = assuntoDaRota(path)
  if (!assunto) return dadosEstruturadosBase(siteUrl)
  return [
    ...dadosEstruturadosBase(siteUrl),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Página inicial', item: `${siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: assunto.nome, item: `${siteUrl}${assunto.path}` },
      ],
    },
    paginaDePerguntas(assunto.perguntas),
  ]
}

function paginaDePerguntas(perguntas: { pergunta: string; resposta: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: perguntas.map((q) => ({
      '@type': 'Question',
      name: q.pergunta,
      acceptedAnswer: { '@type': 'Answer', text: q.resposta },
    })),
  }
}

export function dadosFaq(): object {
  return paginaDePerguntas(faq.map((item) => ({ pergunta: item.pergunta, resposta: respostaEmTexto(item) })))
}
