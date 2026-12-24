import { Link } from 'react-router-dom'

export function SobreFim() {
  return (
    <section className="sec K" id="sb-fim" aria-labelledby="sb-fim-titulo">
      <div className="in">
        <h2 data-r id="sb-fim-titulo">Quer ver como essa proposta ganha forma?</h2>
        <p className="lead" style={{ marginTop: '26px' }}>Conheça a landing do produto e veja os fluxos que estamos construindo.</p>
        <Link className="bt gr alvo" to="/">Explorar o VERON<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg></Link>
      </div>
    </section>
  )
}
