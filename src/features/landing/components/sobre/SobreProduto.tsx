import type { CSSProperties } from 'react'

export function SobreProduto() {
  return (
    <section className="sec I" id="sb-produto" aria-labelledby="sb-produto-titulo">
      <div className="in cz">
        <p className="rot">O produto</p>
        <h2 data-r id="sb-produto-titulo">Uma operação conectada, etapa por etapa.</h2>
        <p className="lead" data-r style={{ marginTop: '22px', maxWidth: '60ch' }}>O fluxo do produto parte do equipamento e acompanha o trabalho até a informação que ajuda a equipe a entender a operação.</p>
        <ol className="eta">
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
            <div data-r style={{ '--d': '0.00s' } as CSSProperties}>
              <h3>Equipamentos</h3>
              <p>Ativos e seu contexto técnico.</p>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.08s' } as CSSProperties}>
              <h3>Chamados</h3>
              <p>Ocorrências registradas e priorizadas.</p>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.16s' } as CSSProperties}>
              <h3>Manutenção</h3>
              <p>Ordens de trabalho e checklists.</p>
            </div>
          </li>
          <li className="no">
            <i className="pt">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                <path d="M18 17V9" />
                <path d="M13 17V5" />
                <path d="M8 17v-3" />
              </svg>
            </i>
            <div data-r style={{ '--d': '0.24s' } as CSSProperties}>
              <h3>Indicadores</h3>
              <p>Informação para acompanhar a operação.</p>
            </div>
          </li>
        </ol>
      </div>
    </section>
  )
}
