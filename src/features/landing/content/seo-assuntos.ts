import { assuntoDaRota } from './assuntos.ts'
import { dadosEstruturadosBase, paginaDePerguntas } from './seo.ts'

/**
 * Dados de uma rota pública interna: base e, nas páginas de assunto, a trilha e as perguntas exibidas. Só o build usa
 * (vite.config.ts); fica fora de seo.ts para o texto das páginas não entrar no pacote do site.
 */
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
