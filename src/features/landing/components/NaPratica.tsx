import type { CSSProperties } from 'react'
import { IMG } from '../assets/v5'

export function NaPratica() {
  return (
    <section className="sec P" id="na-pratica" aria-labelledby="na-pratica-titulo">
      <div className="in" style={{ paddingTop: '10px' }}>
        <p className="rot">Na prática</p>
        <h2 data-r id="na-pratica-titulo">O que a equipe vê no dia a dia.</h2>
        <div className="pil">
          <article className="carta I" id="p-ordens-atrasadas" style={{ '--i': '0' } as CSSProperties}>
            <div className="cab">Ordens atrasadas<span>Aplicativo</span></div>
            <div className="cc">
              <div>
                <h3>Ordens atrasadas</h3>
                <p>O técnico vê primeiro o que está atrasado, com equipamento, setor e prazo, e abre a OT com um toque.</p>
                <ul className="li">
                  <li>Ordens agendadas, em andamento e atrasadas</li>
                  <li>Equipamento e setor na própria linha</li>
                  <li>Funciona sem internet, no Android</li>
                </ul>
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
          </article>
          <article className="carta K" id="p-ficha-do-equipamento" style={{ '--i': '1' } as CSSProperties}>
            <div className="cab">Ficha do equipamento<span>Aplicativo</span></div>
            <div className="cc">
              <div>
                <h3>Ficha do equipamento</h3>
                <p>Modelo, fabricante, número de série e setor num só lugar, com atalhos para abrir chamado e ver o histórico.</p>
                <ul className="li">
                  <li>Lê a etiqueta QR que o hospital já usa</li>
                  <li>Histórico e checklist</li>
                  <li>Chamado aberto direto da ficha</li>
                </ul>
              </div>
              <div className="ar">
                <div className="cel">
                  <img loading="lazy" decoding="async" alt="Ficha do equipamento no aplicativo, com atalhos para chamado, histórico, checklist e etiqueta, e os dados técnicos" width="472" height="996" src={IMG.ficha} />
                </div>
              </div>
            </div>
          </article>
          <article className="carta W" id="p-dashboard-e-indicadores" style={{ '--i': '2' } as CSSProperties}>
            <div className="cab">Dashboard e indicadores<span>Painel web</span></div>
            <div className="cc">
              <div>
                <h3>Dashboard e indicadores</h3>
                <p>Disponibilidade, tempos de atendimento e de resolução, MTBF e chamados por severidade, numa tela só.</p>
                <ul className="li">
                  <li>Indicadores por hospital e setor</li>
                  <li>SLAs vencidos e preventivas atrasadas em destaque</li>
                  <li>Exportação em PDF, CSV e Excel</li>
                </ul>
              </div>
              <div className="ar">
                <div className="web">
                  <div className="bar" aria-hidden="true">
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <img loading="lazy" decoding="async" alt="Dashboard do painel web, com equipamentos ativos, ordens e chamados em aberto, disponibilidade em 98,6% e tempos médios" width="1100" height="618" src={IMG.painel} />
                </div>
              </div>
            </div>
          </article>
          <article className="carta D" id="p-estoque-e-compras" style={{ '--i': '3' } as CSSProperties}>
            <div className="cab">Estoque e compras<span>Painel web</span></div>
            <div className="cc">
              <div>
                <h3>Estoque e compras</h3>
                <p>Saldo por local, valor em estoque, itens abaixo do mínimo e consumo do período, da requisição à nota fiscal.</p>
                <ul className="li">
                  <li>Alerta de mínimo e lotes vencendo</li>
                  <li>Retiradas e devoluções por técnico</li>
                  <li>Requisição, cotações, orçamentos e nota fiscal</li>
                </ul>
              </div>
              <div className="ar">
                <div className="web">
                  <div className="bar" aria-hidden="true">
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <img loading="lazy" decoding="async" alt="Visão geral do estoque no painel web, com itens abaixo do mínimo, lotes vencendo, pendências de devolução e valor em estoque" width="1100" height="492" src={IMG.estoque} />
                </div>
              </div>
            </div>
          </article>
          <article className="carta I" id="p-contratos-e-custos" style={{ '--i': '4' } as CSSProperties}>
            <div className="cab">Contratos e custos<span>Painel web</span></div>
            <div className="cc">
              <div>
                <h3>Contratos e custos</h3>
                <p>Custo de manutenção por período e por equipamento, com limite sobre o valor de aquisição e contratos com aviso de vencimento.</p>
                <ul className="li">
                  <li>Contrato no chamado</li>
                  <li>Aviso de vencimento</li>
                  <li>Depreciação ao longo da vida útil</li>
                </ul>
              </div>
              <div className="ar">
                <div className="web">
                  <div className="bar" aria-hidden="true">
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <img loading="lazy" decoding="async" alt="Lista de contratos de manutenção no painel web, com tipo, fornecedor, vigência e situação" width="1100" height="618" src={IMG.contratos} />
                </div>
              </div>
            </div>
          </article>
        </div>
        <p className="obs">Telas reproduzidas com dados de exemplo.</p>
      </div>
    </section>
  )
}
