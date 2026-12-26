import type { CSSProperties } from 'react'

export function DoChamadoAoCusto() {
  return (
    <section className="sec P" id="do-chamado-ao-custo" aria-labelledby="do-chamado-ao-custo-titulo">
      <div className="in cz">
        <p className="rot">Do chamado ao custo</p>
        <h2 data-r id="do-chamado-ao-custo-titulo">Cada etapa alimenta a seguinte.</h2>
        <ul className="eta">
          <li className="no" id="operacao">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.00s' } as CSSProperties}>
              <h3>Operação</h3>
              <ul>
                <li>Chamados com severidade, pausa e prazo</li>
                <li>Ordens de serviço corretivas e preventivas</li>
                <li>Checklists e medições no app, até offline</li>
              </ul>
            </div>
          </li>
          <li className="no" id="estoque">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z" />
                <path d="m7 16.5-4.74-2.85" />
                <path d="m7 16.5 5-3" />
                <path d="M7 16.5v5.17" />
                <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z" />
                <path d="m17 16.5-5-3" />
                <path d="m17 16.5 4.74-2.85" />
                <path d="M17 16.5v5.17" />
                <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z" />
                <path d="M12 8 7.26 5.15" />
                <path d="m12 8 4.74-2.85" />
                <path d="M12 13.5V8" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.08s' } as CSSProperties}>
              <h3>Estoque e compras</h3>
              <ul>
                <li>Entrada e saída, com alerta de mínimo</li>
                <li>Requisição, cotações, orçamentos e nota fiscal</li>
                <li>Retirada de peças em campo</li>
              </ul>
            </div>
          </li>
          <li className="no" id="contratos">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v9.34" />
                <path d="M14 2v5a1 1 0 0 0 1 1h5" />
                <path d="M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.16s' } as CSSProperties}>
              <h3>Contratos e custos</h3>
              <ul>
                <li>Contratos com aviso de vencimento</li>
                <li>Orçamento com decisão registrada</li>
                <li>Custo e depreciação por equipamento</li>
              </ul>
            </div>
          </li>
          <li className="no" id="gestao">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.24s' } as CSSProperties}>
              <h3>Gestão</h3>
              <ul>
                <li>MTBF, disponibilidade e tempos</li>
                <li>Produtividade e custos por hospital</li>
                <li>Exportação em PDF, CSV e Excel</li>
              </ul>
            </div>
          </li>
        </ul>
      </div>
    </section>
  )
}
