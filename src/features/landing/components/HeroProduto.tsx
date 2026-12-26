import type { CSSProperties } from 'react'
import { Ancora } from './Ancora'
import { Busca } from './Busca'
import { IMG } from '../assets/v5'
import { Simbolo } from './Simbolo'
import type { Agendar } from '../content/origem'

export function HeroProduto({ onAgendar }: { onAgendar: Agendar }) {
  return (
    <section className="sec G hero" id="hero" aria-labelledby="hero-titulo">
      <div className="agua">
        <Simbolo style={{ height: '900px', width: '749.7px', display: 'block' }} />
      </div>
      <div className="in">
        <h1 aria-label="A engenharia clínica, em ordem." id="hero-titulo">
          <span aria-hidden="true"><i style={{ '--d': '.05s' } as CSSProperties}>A engenharia</i></span>
          <span aria-hidden="true"><i style={{ '--d': '.14s' } as CSSProperties}>clínica,</i></span>
          <span aria-hidden="true"><i style={{ '--d': '.23s' } as CSSProperties}>em ordem.</i></span>
        </h1>
        <div className="tx">
          <p className="lead hin" style={{ '--d': '.35s' } as CSSProperties}>Engenharia clínica hospitalar: equipamentos, chamados e ordens de serviço, medições e indicadores, no computador e no celular, até sem internet.</p>
          <div className="ac hin" style={{ '--d': '.45s' } as CSSProperties}>
            <button className="bt" onClick={() => onAgendar(undefined, 'hero')}>Agendar demonstração</button>
            <Ancora className="bt b2" href="#na-pratica">Ver na prática</Ancora>
          </div>
        <Busca />
        </div>
        <div className="mostra hin" style={{ '--d': '.3s' } as CSSProperties}>
          <div className="web">
            <div className="bar" aria-hidden="true">
              <i></i>
              <i></i>
              <i></i>
            </div>
            <img fetchPriority="high" decoding="async" alt="Dashboard do painel web, com equipamentos ativos, ordens e chamados em aberto, disponibilidade em 98,6% e tempos médios" width="1100" height="618" src={IMG.painel} />
          </div>
        </div>
        <ul className="gar" aria-label="O que o VERON garante">
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h.01" />
                <path d="M8.5 16.429a5 5 0 0 1 7 0" />
                <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
                <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
                <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
                <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
                <path d="m2 2 20 20" />
              </svg>
            </i>
            <div>
              <b>Funciona offline</b>
              <span>em campo, sem sinal</span>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="5" height="5" x="3" y="3" rx="1" />
                <rect width="5" height="5" x="16" y="3" rx="1" />
                <rect width="5" height="5" x="3" y="16" rx="1" />
                <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                <path d="M21 21v.01" />
                <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                <path d="M3 12h.01" />
                <path d="M12 3h.01" />
                <path d="M12 16v.01" />
                <path d="M16 12h1" />
                <path d="M21 12v.01" />
                <path d="M12 21v-1" />
              </svg>
            </i>
            <div>
              <b>QR code</b>
              <span>da etiqueta que já usa</span>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </i>
            <div>
              <b>Dados separados</b>
              <span>por cliente</span>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </i>
            <div>
              <b>Pensado para a LGPD</b>
              <span>desde o início</span>
            </div>
          </li>
        </ul>
      </div>
    </section>
  )
}
