import type { CSSProperties } from 'react'

export function ParaQuem() {
  return (
    <section className="sec D" id="para-quem" aria-labelledby="para-quem-titulo">
      <div className="in">
        <p className="rot">Para quem</p>
        <h2 data-r id="para-quem-titulo">Cada pessoa vê só o que precisa.</h2>
        <div className="abas" role="group" aria-label="Perfis de acesso">
          <input className="sr" type="radio" name="quem" id="q-administrador" defaultChecked />
          <input className="sr" type="radio" name="quem" id="q-tecnico" />
          <input className="sr" type="radio" name="quem" id="q-equipe-do-hospital" />
          <div className="fita gente">
            <label htmlFor="q-administrador">
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 15H6a4 4 0 0 0-4 4v2" />
                  <path d="m14.305 16.53.923-.382" />
                  <path d="m15.228 13.852-.923-.383" />
                  <path d="m16.852 12.228-.383-.923" />
                  <path d="m16.852 17.772-.383.924" />
                  <path d="m19.148 12.228.383-.923" />
                  <path d="m19.53 18.696-.382-.924" />
                  <path d="m20.772 13.852.924-.383" />
                  <path d="m20.772 16.148.924.383" />
                  <circle cx="18" cy="15" r="3" />
                  <circle cx="9" cy="7" r="4" />
                </svg>
              </i>
              <b>Administrador</b>
              <span>Estrutura hospitais, setores, equipamentos, usuários e checklists. Acompanha indicadores, estoque, compras e custos.</span>
            </label>
            <label htmlFor="q-tecnico">
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5" />
                  <path d="M14 6a6 6 0 0 1 6 6v3" />
                  <path d="M4 15v-3a6 6 0 0 1 6-6" />
                  <rect x="2" y="15" width="20" height="4" rx="1" />
                </svg>
              </i>
              <b>Técnico</b>
              <span>Recebe a fila de OTs, executa checklists, registra medições e retira peças em campo, inclusive offline.</span>
            </label>
            <label htmlFor="q-equipe-do-hospital">
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 7v4" />
                  <path d="M14 21v-3a2 2 0 0 0-4 0v3" />
                  <path d="M14 9h-4" />
                  <path d="M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2" />
                  <path d="M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16" />
                </svg>
              </i>
              <b>Equipe do hospital</b>
              <span>Abre chamados quando algo falha e acompanha o andamento sem precisar ligar.</span>
            </label>
          </div>
          <div className="mod" aria-hidden="true">
            <span style={{ '--k': '0' } as CSSProperties}>Hospitais</span>
            <span style={{ '--k': '1' } as CSSProperties}>Setores</span>
            <span style={{ '--k': '2' } as CSSProperties}>Equipamentos</span>
            <span style={{ '--k': '3' } as CSSProperties}>Usuários</span>
            <span style={{ '--k': '4' } as CSSProperties}>Checklists</span>
            <span style={{ '--k': '5' } as CSSProperties}>Indicadores</span>
            <span style={{ '--k': '6' } as CSSProperties}>Estoque</span>
            <span style={{ '--k': '7' } as CSSProperties}>Compras</span>
            <span style={{ '--k': '8' } as CSSProperties}>Custos</span>
            <span style={{ '--k': '9' } as CSSProperties}>Fila de OTs</span>
            <span style={{ '--k': '10' } as CSSProperties}>Medições</span>
            <span style={{ '--k': '11' } as CSSProperties}>Retirada de peças</span>
            <span style={{ '--k': '12' } as CSSProperties}>Chamados</span>
            <span style={{ '--k': '13' } as CSSProperties}>Andamento</span>
          </div>
        </div>
      </div>
    </section>
  )
}
