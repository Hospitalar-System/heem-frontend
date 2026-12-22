import { ArrowDown, ArrowRight, ArrowUpRight, Code2, HeartPulse, Linkedin, Server, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NOME_PRODUTO } from '../brand'
import { LandingLayout } from '../components/LandingLayout'
import { focusRing, landingButtonClasses } from '../components/button-classes'
import { Reveal } from '../components/Reveal'
import { etapasFluxo, pessoasProjeto } from '../content/sobre-nos'
import { useDocumentHead } from '../useDocumentHead'

const areas: { icone: LucideIcon; numero: string; titulo: string; texto: string }[] = [
  {
    icone: HeartPulse,
    numero: '01',
    titulo: 'Pensado para a saúde',
    texto: 'A engenharia clínica mantém equipamentos essenciais disponíveis e confiáveis. O sistema deve acompanhar essa responsabilidade.',
  },
  {
    icone: Code2,
    numero: '02',
    titulo: 'Tecnologia a serviço da rotina',
    texto: 'Chamados, ativos, ordens de trabalho e informações operacionais conectados em uma experiência feita para o dia a dia.',
  },
  {
    icone: Server,
    numero: '03',
    titulo: 'Construído com responsabilidade',
    texto: 'A plataforma evolui com atenção à rastreabilidade, ao acesso por perfil e à separação dos dados de cada cliente.',
  },
]

function FluxoOperacional() {
  return (
    <div className="relative mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {etapasFluxo.map((etapa, indice) => {
        const Icone = etapa.icone
        return (
          <Reveal key={etapa.titulo} delay={indice * 90} variant="scale" className="flex">
            <div className="relative flex min-h-40 w-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-[var(--primary-text)]">
                  <Icone aria-hidden="true" size={21} />
                </span>
                <span className="font-mono text-xs text-text-muted">0{indice + 1}</span>
              </div>
              <h3 className="mt-5 font-semibold text-text-primary">{etapa.titulo}</h3>
              <p className="mt-1 text-sm leading-6 text-text-secondary">{etapa.texto}</p>
            </div>
          </Reveal>
        )
      })}
    </div>
  )
}

function PessoasCard() {
  return (
    <div className="mt-10 grid gap-5 lg:grid-cols-2">
      {pessoasProjeto.map((pessoa, indice) => (
        <Reveal key={pessoa.nome} delay={indice * 120} variant="scale" className="flex">
        <article className="group w-full overflow-hidden rounded-[2rem] border border-border bg-surface shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg">
          <div className="aspect-[4/3] overflow-hidden bg-surface-hi">
            <img
              src={pessoa.foto}
              alt={pessoa.descricaoFoto}
              width={pessoa.fotoLargura}
              height={pessoa.fotoAltura}
              loading="lazy"
              decoding="async"
              style={{ objectPosition: pessoa.fotoPosicao ?? 'center' }}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
            />
          </div>
          <div className="flex min-h-40 items-start justify-between gap-5 border-t border-border px-6 py-6 sm:min-h-44 sm:items-center sm:px-8 sm:py-7">
            <div className="min-w-0">
              <h3 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">{pessoa.nome}</h3>
              <p className="mt-1 text-lg leading-snug text-text-secondary sm:text-xl">{pessoa.atuacao}</p>
              <ul aria-label={`Especialidades de ${pessoa.nome}`} className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-xs font-medium text-[var(--primary-text)]">
                {pessoa.especialidades.map((especialidade, indice) => (
                  <li key={especialidade} className="inline-flex items-center gap-2">
                    {indice > 0 ? <span aria-hidden="true" className="size-1 rounded-full bg-primary" /> : null}
                    {especialidade}
                  </li>
                ))}
              </ul>
            </div>
            <a
              href={pessoa.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label={`Ver perfil de ${pessoa.nome} no LinkedIn`}
              className={`grid size-14 shrink-0 place-items-center rounded-2xl border border-border text-text-secondary transition-colors hover:border-primary hover:bg-primary-soft hover:text-[var(--primary-text)] ${focusRing}`}
            >
              <Linkedin aria-hidden="true" size={24} />
              <span className="sr-only">LinkedIn</span>
            </a>
          </div>
        </article>
        </Reveal>
      ))}
    </div>
  )
}

export function SobreNosPage() {
  useDocumentHead({
    title: `Sobre nós | ${NOME_PRODUTO}`,
    description: `Conheça o ${NOME_PRODUTO}, plataforma de gestão da engenharia clínica, e os fundadores que estão construindo soluções para conectar equipamentos, chamados e manutenção hospitalar.`,
    path: '/sobre',
  })

  return (
    <LandingLayout>
      <section aria-labelledby="sobre-hero-titulo" className="relative isolate overflow-hidden border-b border-border bg-bg">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,var(--primary-soft),transparent_58%)]" />
        <div className="mx-auto w-[min(1120px,100%-32px)] py-16 sm:py-24 lg:py-28">
          <div className="max-w-4xl">
            <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--primary-text)]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
              Sobre nós
            </p>
            </Reveal>
            <Reveal delay={100}>
            <h1 id="sobre-hero-titulo" className="mt-6 max-w-3xl text-[clamp(2.75rem,6vw,5rem)] font-bold leading-[1.03] tracking-[-0.045em] text-text-primary">
              Tecnologia para quem cuida da <span className="text-[var(--primary-text)]">engenharia clínica.</span>
            </h1>
            </Reveal>
            <Reveal delay={200}>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-text-secondary">
              O {NOME_PRODUTO} está sendo construído para aproximar equipamentos, chamados e manutenção em uma rotina mais organizada e rastreável.
            </p>
            </Reveal>
            <Reveal delay={300}>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/#contato" className={`${landingButtonClasses.primary} gap-2 px-5`}>
                Conheça o projeto <ArrowRight aria-hidden="true" size={16} />
              </a>
              <a href="#equipe" className={`${landingButtonClasses.ghost} gap-2 px-5`}>
                Quem está construindo <ArrowDown aria-hidden="true" size={16} />
              </a>
            </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="sobre-proposito-titulo" className="mx-auto w-[min(1120px,100%-32px)] py-16 sm:py-24">
        <Reveal className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--primary-text)]">O propósito</p>
          <h2 id="sobre-proposito-titulo" className="mt-3 text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl">
            A manutenção hospitalar merece ferramentas à altura da sua importância.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-text-secondary">
            Equipamentos, equipes e processos precisam atuar em conjunto. A proposta do {NOME_PRODUTO} é dar mais contexto para a engenharia clínica acompanhar o parque e organizar o trabalho de manutenção.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {areas.map((area, indice) => {
            const Icone = area.icone
            return (
              <Reveal key={area.numero} delay={indice * 90} variant="scale" className="flex">
              <article className="w-full rounded-2xl border border-border bg-surface p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-[var(--primary-text)]"><Icone aria-hidden="true" size={20} /></span>
                  <span className="font-mono text-xs text-text-muted">{area.numero}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-text-primary">{area.titulo}</h3>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{area.texto}</p>
              </article>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="sobre-fluxo-titulo" className="border-y border-border bg-surface/60">
        <div className="mx-auto w-[min(1120px,100%-32px)] py-16 sm:py-24">
          <Reveal className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--primary-text)]">O produto</p>
            <h2 id="sobre-fluxo-titulo" className="mt-3 text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl">Uma operação conectada, etapa por etapa.</h2>
            <p className="mt-5 text-base leading-7 text-text-secondary">O fluxo do produto parte do equipamento e acompanha o trabalho até a informação que ajuda a equipe a entender a operação.</p>
          </Reveal>
          <FluxoOperacional />
        </div>
      </section>

      <section id="equipe" aria-labelledby="sobre-equipe-titulo" className="mx-auto w-[min(1120px,100%-32px)] py-16 sm:py-24 scroll-mt-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <Reveal className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--primary-text)]">Quem constrói</p>
            <h2 id="sobre-equipe-titulo" className="mt-3 text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl">Duas especialidades, um projeto em comum.</h2>
          </Reveal>
        </div>
        <PessoasCard />
      </section>

      <section aria-labelledby="sobre-cta-titulo" className="mx-auto w-[min(1120px,100%-32px)] pb-16 sm:pb-24">
        <Reveal variant="scale">
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-border bg-surface px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_right,var(--primary-soft),transparent_60%)]" />
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--primary-text)]">Próximo passo</p>
              <h2 id="sobre-cta-titulo" className="mt-3 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">Quer ver como essa proposta ganha forma?</h2>
              <p className="mt-3 leading-7 text-text-secondary">Conheça a landing do produto e veja os fluxos que estamos construindo.</p>
            </div>
            <Link to="/#contato" className={`${landingButtonClasses.primary} shrink-0 gap-2 px-5`}>
              Explorar o {NOME_PRODUTO} <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
        </Reveal>
      </section>
    </LandingLayout>
  )
}
