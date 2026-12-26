import { Link, useLocation } from 'react-router-dom'
import { LandingLayout } from '../components/LandingLayout'
import { assuntoDaRota, assuntos, type Assunto } from '../content/assuntos'
import { metaDaRota } from '../content/seo'
import { useLanding } from '../contexto'
import { useDocumentHead } from '../useDocumentHead'

function Chamada() {
  const { agendar } = useLanding()
  return <button type="button" className="bt" onClick={() => agendar(undefined, 'contato')}>Agendar demonstração</button>
}

function Conteudo({ assunto }: { assunto: Assunto }) {
  useDocumentHead(metaDaRota(assunto.path))
  const indice = [
    ...assunto.secoes.map((s) => ({ id: s.id, titulo: s.titulo })),
    { id: 'perguntas', titulo: 'Perguntas frequentes' },
    ...(assunto.fontes ? [{ id: 'fontes', titulo: 'Fontes oficiais' }] : []),
    { id: 'mais', titulo: 'Leia também' },
  ]
  const id = (secao: string) => `as-${secao}`

  return (
    <LandingLayout pagina="assunto">
      <section className="sec G topo2 lg-topo" id="as-topo">
        <div className="in">
          <nav className="mig" aria-label="Você está em">
            <Link to="/">Página inicial</Link>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{assunto.nome}</span>
          </nav>
          <h1>{assunto.h1}</h1>
          <p className="lead">{assunto.resumo}</p>
        </div>
      </section>
      <section className="sec P" id="as-texto">
        <div className="in">
          <div className="lei">
            <nav className="ind" aria-label="Nesta página">
              <ul>
                {indice.map((item) => (
                  <li key={item.id}><a href={`#${id(item.id)}`}>{item.titulo}</a></li>
                ))}
              </ul>
            </nav>
            <div>
              {assunto.secoes.map((secao) => (
                <section key={secao.id} id={id(secao.id)} aria-labelledby={`${id(secao.id)}-titulo`}>
                  <h2 id={`${id(secao.id)}-titulo`}>{secao.titulo}</h2>
                  {secao.paragrafos.map((p) => <p key={p}>{p}</p>)}
                  {secao.itens && <ul>{secao.itens.map((item) => <li key={item}>{item}</li>)}</ul>}
                  {secao.fecho?.map((p) => <p key={p}>{p}</p>)}
                </section>
              ))}
              <section id={id('perguntas')} aria-labelledby={`${id('perguntas')}-titulo`}>
                <h2 id={`${id('perguntas')}-titulo`}>Perguntas frequentes</h2>
                {assunto.perguntas.map((q) => (
                  <div key={q.pergunta}>
                    <h3>{q.pergunta}</h3>
                    <p>{q.resposta}</p>
                  </div>
                ))}
              </section>
              {assunto.fontes && (
                <section id={id('fontes')} aria-labelledby={`${id('fontes')}-titulo`}>
                  <h2 id={`${id('fontes')}-titulo`}>Fontes oficiais</h2>
                  <ul>
                    {assunto.fontes.map((f) => <li key={f.url}><a href={f.url} rel="noopener">{f.texto}</a></li>)}
                  </ul>
                </section>
              )}
              <section id={id('mais')} aria-labelledby={`${id('mais')}-titulo`}>
                <h2 id={`${id('mais')}-titulo`}>Leia também</h2>
                <ul>
                  {assuntos.filter((a) => a.path !== assunto.path).map((a) => <li key={a.path}><Link to={a.path}>{a.nome}</Link></li>)}
                  <li><Link to="/">Conheça o VERON</Link></li>
                </ul>
                <Chamada />
              </section>
            </div>
          </div>
        </div>
      </section>
    </LandingLayout>
  )
}

export function AssuntoPage() {
  const assunto = assuntoDaRota(useLocation().pathname)
  // key: trocar de assunto remonta a página (linha, índice e rolagem recomeçam).
  return assunto ? <Conteudo key={assunto.path} assunto={assunto} /> : null
}
