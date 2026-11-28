import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { NOME_PRODUTO } from '../brand'
import { LandingLayout } from '../components/LandingLayout'
import { focusRing } from '../components/button-classes'
import { politicaPrivacidade, termosDeUso, type DocumentoLegal } from '../legais/conteudo'
import { useDocumentHead } from '../useDocumentHead'

const PENDENTE = /(\[PENDENTE[^\]]*\])/

/** Destaca cada `[PENDENTE: ...]` (visível, com contorno tracejado, nunca só por cor). */
function comPendentes(texto: string) {
  return texto.split(PENDENTE).map((parte, indice) =>
    PENDENTE.test(parte) ? (
      <mark key={indice} className="landing-pendente">{parte}</mark>
    ) : (
      <Fragment key={indice}>{parte}</Fragment>
    ),
  )
}

function BreadcrumbLegal({ titulo }: { titulo: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-text-secondary">
        <li>
          <Link to="/" className={`rounded-md px-1 py-0.5 transition-colors hover:text-[var(--primary-text)] ${focusRing}`}>
            Página inicial
          </Link>
        </li>
        <li aria-hidden="true"><ChevronRight size={14} className="text-text-muted" /></li>
        <li aria-current="page" className="font-medium text-text-primary">{titulo}</li>
      </ol>
    </nav>
  )
}

function PaginaLegal({ documento }: { documento: DocumentoLegal }) {
  useDocumentHead({ title: `${documento.titulo} | ${NOME_PRODUTO}`, description: documento.descricao, path: documento.path })

  return (
    <LandingLayout>
      <article className="mx-auto w-[min(760px,100%-32px)] pb-16 pt-10">
        <BreadcrumbLegal titulo={documento.titulo} />
        <h1 className="mt-6 text-[clamp(30px,5vw,44px)] font-bold leading-tight tracking-tight">{documento.titulo}</h1>
        <nav aria-label="Nesta página" className="mt-8 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <p className="mb-3 text-sm font-semibold text-text-primary">Nesta página</p>
          <ol className="grid list-decimal gap-x-8 gap-y-2 pl-5 text-sm text-text-secondary sm:grid-cols-2">
            {documento.secoes.map((secao) => (
              <li key={secao.id}>
                <a href={`#${secao.id}`} className={`rounded-sm underline-offset-4 transition-colors hover:text-[var(--primary-text)] hover:underline ${focusRing}`}>{secao.titulo}</a>
              </li>
            ))}
          </ol>
        </nav>
        {documento.secoes.map((secao) => (
          <section key={secao.id} id={secao.id} aria-labelledby={`${secao.id}-titulo`} className="mt-12 scroll-mt-28 first:mt-10">
            <h2 id={`${secao.id}-titulo`} className="border-b border-border pb-3 text-xl font-semibold tracking-tight">{secao.titulo}</h2>
            <div className="mt-4 space-y-4 leading-7 text-text-secondary">
              {secao.paragrafos.map((paragrafo) => (
                <p key={paragrafo}>{comPendentes(paragrafo)}</p>
              ))}
            </div>
            {secao.itens && (
              <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-text-secondary">
                {secao.itens.map((item) => <li key={item}>{comPendentes(item)}</li>)}
              </ul>
            )}
          </section>
        ))}
      </article>
    </LandingLayout>
  )
}

export function PoliticaPrivacidadePage() {
  return <PaginaLegal documento={politicaPrivacidade} />
}

export function TermosDeUsoPage() {
  return <PaginaLegal documento={termosDeUso} />
}
