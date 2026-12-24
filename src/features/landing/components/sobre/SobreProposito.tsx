import type { CSSProperties } from 'react'

export function SobreProposito() {
  return (
    <section className="sec P" id="sb-proposito" aria-labelledby="sb-proposito-titulo">
      <div className="in">
        <p className="rot">O propósito</p>
        <h2 data-r style={{ maxWidth: '20ch' }} id="sb-proposito-titulo">A manutenção hospitalar merece ferramentas à altura da sua importância.</h2>
        <p className="lead" data-r style={{ marginTop: '22px', maxWidth: '60ch' }}>Equipamentos, equipes e processos precisam atuar em conjunto. A proposta do VERON é dar mais contexto para a engenharia clínica acompanhar o parque e organizar o trabalho de manutenção.</p>
        <ul className="eta tr">
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
                <path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.00s' } as CSSProperties}>
              <h3>Pensado para a saúde</h3>
              <p>A engenharia clínica mantém equipamentos essenciais disponíveis e confiáveis. O sistema deve acompanhar essa responsabilidade.</p>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                <path d="m9 14 2 2 4-4" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.08s' } as CSSProperties}>
              <h3>Tecnologia a serviço da rotina</h3>
              <p>Chamados, ativos, ordens de trabalho e informações operacionais conectados em uma experiência feita para o dia a dia.</p>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.16s' } as CSSProperties}>
              <h3>Construído com responsabilidade</h3>
              <p>A plataforma evolui com atenção à rastreabilidade, ao acesso por perfil e à separação dos dados de cada cliente.</p>
            </div>
          </li>
        </ul>
      </div>
    </section>
  )
}
