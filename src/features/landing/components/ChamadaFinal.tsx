import type { Agendar } from '../content/origem'

export function ChamadaFinal({ onAgendar }: { onAgendar: Agendar }) {
  return (
    <section className="sec K" id="contato" aria-labelledby="contato-titulo">
      <div className="in">
        <h2 data-r id="contato-titulo">Veja o VERON com os equipamentos do seu hospital.</h2>
        <p className="lead" style={{ marginTop: '26px' }}>Mostramos o fluxo completo, do chamado ao relatório, e conversamos sobre como adaptar à rotina da sua engenharia clínica.</p>
        <button className="bt gr alvo" onClick={() => onAgendar(undefined, 'contato')}>Agendar demonstração<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg></button>
      </div>
    </section>
  )
}
