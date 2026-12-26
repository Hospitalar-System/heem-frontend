import type { CSSProperties } from 'react'
import { IMG } from '../assets/v5'
import type { Agendar } from '../content/origem'

export function SituacoesDoDia({ onAgendar }: { onAgendar: Agendar }) {
  return (
    <section className="sec I" id="produto" aria-labelledby="produto-titulo">
      <div className="in">
        <h2 className="sr" id="produto-titulo">Situações do dia a dia</h2>
        <div className="abas" role="group" aria-label="Situações do dia a dia">
          <input className="sr" type="radio" name="sit" id="s-chamado" defaultChecked />
          <input className="sr" type="radio" name="sit" id="s-equipamento" />
          <input className="sr" type="radio" name="sit" id="s-ordens" />
          <input className="sr" type="radio" name="sit" id="s-indicadores" />
          <div className="fita f4">
            <label htmlFor="s-chamado">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
                <path d="M8 6v8" />
              </svg>
              <span>Abrir um chamado</span>
            </label>
            <label htmlFor="s-equipamento">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
              <span>Consultar um equipamento</span>
            </label>
            <label htmlFor="s-ordens">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                <path d="M12 11h4" />
                <path d="M12 16h4" />
                <path d="M8 11h.01" />
                <path d="M8 16h.01" />
              </svg>
              <span>Ver ordens atrasadas</span>
            </label>
            <label htmlFor="s-indicadores">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
              <span>Acompanhar indicadores</span>
            </label>
          </div>
          <div className="pn">
            <div className="pa">
              <div>
                <h3>Um chamado em menos de um minuto.</h3>
                <p>Leia a etiqueta do equipamento ou escolha na lista, indique a gravidade e descreva o problema. Cada nível de severidade vem explicado na tela.</p>
                <p>Para emergências, a tela inicial tem um atalho direto. O formulário também lembra a equipe de não informar dados de paciente.</p>
                <button className="bt b2" onClick={() => onAgendar('chamado', 'na-pratica')}>Quero ver isso na demonstração</button>
              </div>
              <div className="ar">
                <div className="cel">
                  <img loading="lazy" decoding="async" alt="Tela Novo chamado do aplicativo: equipamento escolhido, quatro níveis de severidade (crítica, alta, média e baixa) e campo de descrição" width="472" height="996" src={IMG.novoChamado} />
                </div>
                <div className="cel">
                  <img loading="lazy" decoding="async" alt="Tela inicial do aplicativo, com o atalho Abrir chamado de emergência, a fila do técnico e a lista de hospitais" width="472" height="996" src={IMG.inicioApp} />
                </div>
              </div>
            </div>
            <div className="pa">
              <div>
                <h3>A ficha do equipamento na palma da mão.</h3>
                <p>Modelo, fabricante, número de série, data de instalação, hospital e setor, com atalhos para abrir um chamado, ver o histórico, o checklist e a etiqueta.</p>
                <p>Dá para vincular ao equipamento a etiqueta QR que o hospital já usa e encontrá-lo depois em segundos.</p>
                <button className="bt b2" onClick={() => onAgendar('equipamento', 'na-pratica')}>Quero ver isso na demonstração</button>
              </div>
              <div className="ar">
                <div className="cel">
                  <img loading="lazy" decoding="async" alt="Ficha do equipamento no aplicativo, com atalhos para chamado, histórico, checklist e etiqueta, e os dados técnicos" width="472" height="996" src={IMG.ficha} />
                </div>
              </div>
            </div>
            <div className="pa">
              <div>
                <h3>A fila de trabalho já organizada.</h3>
                <p>Ordens agendadas, em andamento e atrasadas, com o tipo de manutenção, o equipamento, o setor e há quantos dias o prazo passou.</p>
                <p>Ao lado, a lista de chamados mostra severidade, status e local de cada ocorrência.</p>
                <button className="bt b2" onClick={() => onAgendar('ordens', 'na-pratica')}>Quero ver isso na demonstração</button>
              </div>
              <div className="ar">
                <div className="cel">
                  <img loading="lazy" decoding="async" alt="Lista de ordens de trabalho do aplicativo, com uma preventiva atrasada" width="472" height="996" src={IMG.ots} />
                </div>
                <div className="cel">
                  <img loading="lazy" decoding="async" alt="Lista de chamados do aplicativo, com severidade e status em cada chamado" width="472" height="996" src={IMG.chamados} />
                </div>
              </div>
            </div>
            <div className="pa">
              <div>
                <h3>Os números que a gestão pede, prontos.</h3>
                <p>MTBF, disponibilidade, tempo de atendimento e de resolução por hospital e setor, a proporção entre manutenção preventiva e corretiva, a produtividade da equipe e os custos.</p>
                <p>Exporte em PDF, CSV ou Excel para reuniões e auditorias.</p>
                <button className="bt b2" onClick={() => onAgendar('indicadores', 'na-pratica')}>Quero ver isso na demonstração</button>
              </div>
              <div className="ar">
                <div className="web">
                  <div className="bar" aria-hidden="true">
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <div className="co">
                    <div className="kp">
                      <div className="cx">
                        <small>MTBF</small>
                        <b>286 h</b>
                      </div>
                      <div className="cx">
                        <small>Atendimento</small>
                        <b>2,4 h</b>
                      </div>
                      <div className="cx">
                        <small>Disponibilidade</small>
                        <b>97,4%</b>
                      </div>
                    </div>
                    <div className="cx">
                      <svg className="graf" viewBox="0 0 440 180" role="img" aria-label="Disponibilidade mensal, de 95,1% em fevereiro a 97,4% em julho" style={{ width: '100%', display: 'block' }}>
                        <path d="M44 20H430" stroke="#46474E" />
                        <text x="36" y="24" textAnchor="end" fill="#A9ABB3" fontSize="11">98%</text>
                        <path d="M44 62H430" stroke="#46474E" />
                        <text x="36" y="66" textAnchor="end" fill="#A9ABB3" fontSize="11">97%</text>
                        <path d="M44 104H430" stroke="#46474E" />
                        <text x="36" y="108" textAnchor="end" fill="#A9ABB3" fontSize="11">96%</text>
                        <path d="M44 146H430" stroke="#46474E" />
                        <text x="36" y="150" textAnchor="end" fill="#A9ABB3" fontSize="11">95%</text>
                        <path className="a" pathLength="1" d="M60 128 L135 100 L210 112 L285 70 L360 54 L420 40" />
                        <circle cx="60" cy="128" r="4.5" style={{ '--i': '0' } as CSSProperties} />
                        <text x="60" y="168" textAnchor="middle" fill="#A9ABB3" fontSize="11">Fev</text>
                        <circle cx="135" cy="100" r="4.5" style={{ '--i': '1' } as CSSProperties} />
                        <text x="135" y="168" textAnchor="middle" fill="#A9ABB3" fontSize="11">Mar</text>
                        <circle cx="210" cy="112" r="4.5" style={{ '--i': '2' } as CSSProperties} />
                        <text x="210" y="168" textAnchor="middle" fill="#A9ABB3" fontSize="11">Abr</text>
                        <circle cx="285" cy="70" r="4.5" style={{ '--i': '3' } as CSSProperties} />
                        <text x="285" y="168" textAnchor="middle" fill="#A9ABB3" fontSize="11">Mai</text>
                        <circle cx="360" cy="54" r="4.5" style={{ '--i': '4' } as CSSProperties} />
                        <text x="360" y="168" textAnchor="middle" fill="#A9ABB3" fontSize="11">Jun</text>
                        <circle cx="420" cy="40" r="4.5" style={{ '--i': '5' } as CSSProperties} />
                        <text x="420" y="168" textAnchor="middle" fill="#A9ABB3" fontSize="11">Jul</text>
                        <text x="412" y="28" textAnchor="end" fill="#fff" fontSize="14" fontWeight="700">97,4%</text>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="obs" style={{ marginTop: '34px' }}>Telas reproduzidas com dados de exemplo.</p>
      </div>
    </section>
  )
}
