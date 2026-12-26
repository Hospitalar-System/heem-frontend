import { Ancora } from '../Ancora'
import { Simbolo } from '../Simbolo'

export function SobreTopo() {
  return (
    <section className="sec G topo2 sb-topo" id="sb-topo" aria-labelledby="sb-topo-titulo">
      <div className="agua">
        <Simbolo style={{ height: '900px', width: '749.7px', display: 'block' }} />
      </div>
      <div className="in">
        <p className="rot">Sobre nós</p>
        <h1 id="sb-topo-titulo">Tecnologia para quem cuida da engenharia clínica.</h1>
        <p className="lead">O VERON está sendo construído para aproximar equipamentos, chamados e manutenção em uma rotina mais organizada e rastreável.</p>
        <div className="ac">
          <Ancora className="bt" href="#contato">Conheça o projeto</Ancora>
          <Ancora className="bt b2" href="#equipe">Quem está construindo</Ancora>
        </div>
      </div>
    </section>
  )
}
