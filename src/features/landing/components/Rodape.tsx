import { useDestinoDeEntrar } from '../hooks/useDestinoDeEntrar'
import { Link } from 'react-router-dom'
import { Ancora } from './Ancora'
import { Simbolo } from './Simbolo'
import { LINKS_DE_ASSUNTO } from '../content/assuntos-links'

export function Rodape() {
  const entrar = useDestinoDeEntrar()
  return (
    <footer className="sec I">
      <div className="in">
        <div className="co">
          <div>
            <div className="marca" style={{ fontSize: '30px' }}><Simbolo style={{ height: '50px', width: '41.6px', display: 'block', color: '#3ED597' }} />VERON</div>
            <p style={{ marginTop: '14px', color: 'var(--mut)' }}>A engenharia clínica, em ordem.</p>
            <p className="soc">
              <Ancora aria-label="Instagram" href="https://www.instagram.com/veron.system/">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <path d="M17.5 6.5h.01" />
                </svg>
              </Ancora>
              <Ancora aria-label="LinkedIn" href="https://br.linkedin.com/company/veron-system">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </Ancora>
            </p>
          </div>
          <nav aria-label="Explorar">
            <p className="tit">Explorar</p>
            <ul>
              <li><Ancora href="#recursos">Recursos</Ancora></li>
              <li><Ancora href="#conformidade">Conformidade</Ancora></li>
              <li><Ancora href="#para-quem">Para quem</Ancora></li>
              <li><Ancora href="#contato">Contato</Ancora></li>
            </ul>
          </nav>
          <nav aria-label="Institucional">
            <p className="tit">Institucional</p>
            <ul>
              <li><Link to="/sobre">Sobre nós</Link></li>
              <li><Link to="/privacidade">Privacidade</Link></li>
              <li><Link to="/termos">Termos de uso</Link></li>
            </ul>
          </nav>
          <nav aria-label="Assuntos">
            <p className="tit">Assuntos</p>
            <ul>
              {LINKS_DE_ASSUNTO.map((a) => <li key={a.path}><Link to={a.path}>{a.nome}</Link></li>)}
            </ul>
          </nav>
          <div>
            <Link className="bt" style={{ background: 'var(--g)', color: 'var(--ink)' }} to={entrar.to}>{entrar.rotulo}</Link>
          </div>
        </div>
        <div className="bx">
          <span>© 2026 VERON. Todos os direitos reservados.</span>
          <span>Telas e números são exemplos ilustrativos.</span>
        </div>
      </div>
    </footer>
  )
}
