import { Ancora } from '../Ancora'
import { IMG } from '../../assets/v5'

export function SobreEquipe() {
  return (
    <section className="sec D" id="equipe" aria-labelledby="equipe-titulo">
      <div className="in">
        <p className="rot">Quem constrói</p>
        <h2 data-r id="equipe-titulo">Duas especialidades, um projeto em comum.</h2>
        <div className="eqp">
          <article>
            <img loading="lazy" decoding="async" alt="Pedro Costa Widholzer, cofundador do VERON" width="640" height="640" src={IMG.pedro} />
            <div>
              <h3>Pedro Costa Widholzer</h3>
              <p>Founder & CEO</p>
              <ul>
                <li>Java</li>
                <li>Spring Boot</li>
                <li>APIs REST</li>
              </ul>
              <Ancora target="_blank" rel="noopener" aria-label="LinkedIn de Pedro Costa Widholzer" href="https://www.linkedin.com/in/pedro-costa-widholzer-0b4b90242/"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
                  <circle cx="4" cy="4" r="2" />
                </svg>LinkedIn</Ancora>
            </div>
          </article>
          <article>
            <img loading="lazy" decoding="async" alt="Leonardo Schmidt Borges, cofundador do VERON" width="640" height="640" src={IMG.leonardo} />
            <div>
              <h3>Leonardo Schmidt Borges</h3>
              <p>Founder & CEO</p>
              <ul>
                <li>React</li>
                <li>JavaScript</li>
                <li>HTML</li>
                <li>CSS</li>
              </ul>
              <Ancora target="_blank" rel="noopener" aria-label="LinkedIn de Leonardo Schmidt Borges" href="https://www.linkedin.com/in/leonardo-schmidt-borges-3680b8118/"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
                  <circle cx="4" cy="4" r="2" />
                </svg>LinkedIn</Ancora>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
