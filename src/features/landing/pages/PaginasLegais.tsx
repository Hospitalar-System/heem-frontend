import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { NOME_PRODUTO } from '../brand'
import { Ancora } from '../components/Ancora'
import { LandingLayout } from '../components/LandingLayout'
import { politicaPrivacidade, termosDeUso, type DocumentoLegal } from '../legais/conteudo'
import { useDocumentHead } from '../useDocumentHead'

const PENDENTE = /(\[PENDENTE[^\]]*\])/
const EMAIL = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/

/** Destaca cada `[PENDENTE: ...]` (visível, com contorno tracejado, nunca só por cor) e transforma e-mails em links. */
function comMarcas(texto: string): ReactNode {
  return texto.split(PENDENTE).map((parte, indice) => {
    if (PENDENTE.test(parte)) return <mark key={indice} className="pendente">{parte}</mark>
    return (
      <Fragment key={indice}>
        {parte.split(EMAIL).map((pedaco, i) => (EMAIL.test(pedaco) ? <Ancora key={i} href={`mailto:${pedaco}`}>{pedaco}</Ancora> : <Fragment key={i}>{pedaco}</Fragment>))}
      </Fragment>
    )
  })
}

function PaginaLegal({ documento, prefixo }: { documento: DocumentoLegal; prefixo: 'pv' | 'tu' }) {
  useDocumentHead({ title: `${documento.titulo} | ${NOME_PRODUTO}`, description: documento.descricao, path: documento.path })
  const id = (secao: string) => `${prefixo}-${secao}`

  return (
    <LandingLayout pagina={prefixo === 'pv' ? 'privacidade' : 'termos'}>
      <section className="sec G topo2 lg-topo" id={id('topo')}>
        <div className="in">
          <nav className="mig" aria-label="Você está em">
            <Link to="/">Página inicial</Link>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{documento.titulo}</span>
          </nav>
          <h1>{documento.titulo}</h1>
        </div>
      </section>
      <section className="sec P" id={id('texto')}>
        <div className="in">
          <div className="lei">
            <nav className="ind" aria-label="Nesta página">
              <ul>
                {documento.secoes.map((secao) => (
                  <li key={secao.id}><a href={`#${id(secao.id)}`}>{secao.titulo}</a></li>
                ))}
              </ul>
            </nav>
            <div>
              {documento.secoes.map((secao) => (
                <section key={secao.id} id={id(secao.id)} aria-labelledby={`${id(secao.id)}-titulo`}>
                  <h2 id={`${id(secao.id)}-titulo`}>{secao.titulo}</h2>
                  {secao.paragrafos.map((paragrafo) => (
                    <p key={paragrafo}>{comMarcas(paragrafo)}</p>
                  ))}
                  {secao.itens && <ul>{secao.itens.map((item) => <li key={item}>{comMarcas(item)}</li>)}</ul>}
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

export function PoliticaPrivacidadePage() {
  return <PaginaLegal documento={politicaPrivacidade} prefixo="pv" />
}

export function TermosDeUsoPage() {
  return <PaginaLegal documento={termosDeUso} prefixo="tu" />
}
