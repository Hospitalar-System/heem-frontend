export function Recursos() {
  return (
    <section className="sec P" id="recursos" aria-labelledby="recursos-titulo">
      <div className="in" style={{ paddingBottom: '0' }}>
        <p className="rot">Recursos</p>
        <h2 data-r id="recursos-titulo">Tudo o que a rotina precisa, em um só lugar.</h2>
      </div>
      <div className="varal" tabIndex={0} role="group" aria-label="Recursos. Arraste ou use as setas para ver todos.">
        <ul className="tri_">
          <li className="eq" id="r-ficha-completa-do-equipamento">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13 19a4 4 0 00-8 0" />
                  <path d="M16 10h2" />
                  <path d="M16 14h2" />
                  <circle cx="9" cy="12" r="3" />
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Ficha completa do equipamento</h3>
            <p>Dados técnicos, histórico, movimentações, documentos e a etiqueta QR que o hospital já usa, em um só lugar.</p>
          </li>
          <li className="eq" id="r-app-que-funciona-offline">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h.01" />
                  <path d="M8.5 16.429a5 5 0 0 1 7 0" />
                  <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
                  <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
                  <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
                  <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
                  <path d="m2 2 20 20" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>App que funciona offline</h3>
            <p>Para Android. Registros guardados no aparelho e sincronizados quando a rede volta.</p>
          </li>
          <li className="eq" id="r-checklists-sob-medida">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13 5h8" />
                  <path d="M13 12h8" />
                  <path d="M13 19h8" />
                  <path d="m3 17 2 2 4-4" />
                  <path d="m3 7 2 2 4-4" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Checklists sob medida</h3>
            <p>Monte modelos com itens numéricos, sim/não, seleção e texto, com limites de conformidade.</p>
          </li>
          <li className="eq" id="r-chamados-com-fluxo-proprio">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Chamados com fluxo próprio</h3>
            <p>Quatro níveis de severidade, pausa do atendimento, prazo por contrato e OT corretiva com um toque.</p>
          </li>
          <li className="eq" id="r-preventivas-em-calendario">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 2v3" />
                  <path d="M16 2v3" />
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18" />
                  <path d="M8 13h.01" />
                  <path d="M12 13h.01" />
                  <path d="M16 13h.01" />
                  <path d="M8 17h.01" />
                  <path d="M12 17h.01" />
                  <path d="M16 17h.01" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Preventivas em calendário</h3>
            <p>Planos recorrentes e campanhas numa agenda, com o acompanhamento do que já foi revisado.</p>
          </li>
          <li className="eq" id="r-orcamento-e-assinatura">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v9.34" />
                  <path d="M14 2v5a1 1 0 0 0 1 1h5" />
                  <path d="M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z" />
                </svg>
              </i>
              <small>Contratos e custos</small>
            </div>
            <h3>Orçamento e assinatura</h3>
            <p>Orçamento de serviço externo e de peça com decisão registrada, e assinatura na finalização da OT.</p>
          </li>
          <li className="eq" id="r-estoque-de-pecas-e-insumos">
            <div>
              <i className="ico">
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
              <small>Estoque e compras</small>
            </div>
            <h3>Estoque de peças e insumos</h3>
            <p>Locais, lotes, entradas, retiradas e devoluções, alerta de mínimo e contagem, com visão geral do saldo.</p>
          </li>
          <li className="eq" id="r-fornecedores-e-compras">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                  <path d="M15 18H9" />
                  <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                  <circle cx="17" cy="18" r="2" />
                  <circle cx="7" cy="18" r="2" />
                </svg>
              </i>
              <small>Estoque e compras</small>
            </div>
            <h3>Fornecedores e compras</h3>
            <p>Requisição, cotações com comparativo e aprovação, atendidas pela nota fiscal.</p>
          </li>
          <li className="eq" id="r-contratos-de-manutencao">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 12h-5" />
                  <path d="M15 8h-5" />
                  <path d="M19 17V5a2 2 0 0 0-2-2H4" />
                  <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />
                </svg>
              </i>
              <small>Contratos e custos</small>
            </div>
            <h3>Contratos de manutenção</h3>
            <p>Cobertura por equipamento, setor ou categoria, com o contrato no chamado e aviso de vencimento.</p>
          </li>
          <li className="eq" id="r-custos-e-depreciacao">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                  <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
              </i>
              <small>Contratos e custos</small>
            </div>
            <h3>Custos e depreciação</h3>
            <p>Aquisição, lançamentos e custo de cada equipamento, com depreciação ao longo da vida útil.</p>
          </li>
          <li className="eq" id="r-indicadores-e-relatorios">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                  <path d="M18 17V9" />
                  <path d="M13 17V5" />
                  <path d="M8 17v-3" />
                </svg>
              </i>
              <small>Gestão</small>
            </div>
            <h3>Indicadores e relatórios</h3>
            <p>MTBF, disponibilidade, tempos, produtividade e custos, com exportação em PDF, CSV e Excel.</p>
          </li>
          <li className="eq" id="r-dados-separados-por-cliente">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </i>
              <small>Gestão</small>
            </div>
            <h3>Dados separados por cliente</h3>
            <p>Acesso por perfil e registro das ações, em linha com a LGPD.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13 19a4 4 0 00-8 0" />
                  <path d="M16 10h2" />
                  <path d="M16 14h2" />
                  <circle cx="9" cy="12" r="3" />
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Ficha completa do equipamento</h3>
            <p>Dados técnicos, histórico, movimentações, documentos e a etiqueta QR que o hospital já usa, em um só lugar.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h.01" />
                  <path d="M8.5 16.429a5 5 0 0 1 7 0" />
                  <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
                  <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
                  <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
                  <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
                  <path d="m2 2 20 20" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>App que funciona offline</h3>
            <p>Para Android. Registros guardados no aparelho e sincronizados quando a rede volta.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13 5h8" />
                  <path d="M13 12h8" />
                  <path d="M13 19h8" />
                  <path d="m3 17 2 2 4-4" />
                  <path d="m3 7 2 2 4-4" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Checklists sob medida</h3>
            <p>Monte modelos com itens numéricos, sim/não, seleção e texto, com limites de conformidade.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Chamados com fluxo próprio</h3>
            <p>Quatro níveis de severidade, pausa do atendimento, prazo por contrato e OT corretiva com um toque.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 2v3" />
                  <path d="M16 2v3" />
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18" />
                  <path d="M8 13h.01" />
                  <path d="M12 13h.01" />
                  <path d="M16 13h.01" />
                  <path d="M8 17h.01" />
                  <path d="M12 17h.01" />
                  <path d="M16 17h.01" />
                </svg>
              </i>
              <small>Operação</small>
            </div>
            <h3>Preventivas em calendário</h3>
            <p>Planos recorrentes e campanhas numa agenda, com o acompanhamento do que já foi revisado.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v9.34" />
                  <path d="M14 2v5a1 1 0 0 0 1 1h5" />
                  <path d="M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z" />
                </svg>
              </i>
              <small>Contratos e custos</small>
            </div>
            <h3>Orçamento e assinatura</h3>
            <p>Orçamento de serviço externo e de peça com decisão registrada, e assinatura na finalização da OT.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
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
              <small>Estoque e compras</small>
            </div>
            <h3>Estoque de peças e insumos</h3>
            <p>Locais, lotes, entradas, retiradas e devoluções, alerta de mínimo e contagem, com visão geral do saldo.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                  <path d="M15 18H9" />
                  <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                  <circle cx="17" cy="18" r="2" />
                  <circle cx="7" cy="18" r="2" />
                </svg>
              </i>
              <small>Estoque e compras</small>
            </div>
            <h3>Fornecedores e compras</h3>
            <p>Requisição, cotações com comparativo e aprovação, atendidas pela nota fiscal.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 12h-5" />
                  <path d="M15 8h-5" />
                  <path d="M19 17V5a2 2 0 0 0-2-2H4" />
                  <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />
                </svg>
              </i>
              <small>Contratos e custos</small>
            </div>
            <h3>Contratos de manutenção</h3>
            <p>Cobertura por equipamento, setor ou categoria, com o contrato no chamado e aviso de vencimento.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                  <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
              </i>
              <small>Contratos e custos</small>
            </div>
            <h3>Custos e depreciação</h3>
            <p>Aquisição, lançamentos e custo de cada equipamento, com depreciação ao longo da vida útil.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                  <path d="M18 17V9" />
                  <path d="M13 17V5" />
                  <path d="M8 17v-3" />
                </svg>
              </i>
              <small>Gestão</small>
            </div>
            <h3>Indicadores e relatórios</h3>
            <p>MTBF, disponibilidade, tempos, produtividade e custos, com exportação em PDF, CSV e Excel.</p>
          </li>
          <li aria-hidden="true" className="eq">
            <div>
              <i className="ico">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </i>
              <small>Gestão</small>
            </div>
            <h3>Dados separados por cliente</h3>
            <p>Acesso por perfil e registro das ações, em linha com a LGPD.</p>
          </li>
        </ul>
      </div>
    </section>
  )
}
