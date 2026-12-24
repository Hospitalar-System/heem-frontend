import type { CSSProperties } from 'react'

export function Normas() {
  return (
    <section className="sec I" id="conformidade" aria-labelledby="conformidade-titulo">
      <div className="in">
        <p className="rot">Conformidade</p>
        <h2 data-r id="conformidade-titulo">Apoia o seu processo, sem prometer certificação.</h2>
        <p className="lead" data-r style={{ marginTop: '22px', maxWidth: '62ch' }}>O VERON não é certificado por nenhuma norma. Ele registra informações que apoiam o seu processo; a conformidade continua sendo responsabilidade da instituição.</p>
        <div className="abas" role="group" aria-label="Normas">
          <input className="sr" type="radio" name="norma" id="n-rdc-509-2021" defaultChecked />
          <input className="sr" type="radio" name="norma" id="n-nbr-iec-62353" />
          <input className="sr" type="radio" name="norma" id="n-nbr-iec-60601-1" />
          <input className="sr" type="radio" name="norma" id="n-iso-14971" />
          <input className="sr" type="radio" name="norma" id="n-rdc-50-2002" />
          <input className="sr" type="radio" name="norma" id="n-nbr-13534" />
          <input className="sr" type="radio" name="norma" id="n-lgpd" />
          <div className="fita chips">
            <label htmlFor="n-rdc-509-2021">RDC 509/2021</label>
            <label htmlFor="n-nbr-iec-62353">NBR IEC 62353</label>
            <label htmlFor="n-nbr-iec-60601-1">NBR IEC 60601-1</label>
            <label htmlFor="n-iso-14971">ISO 14971</label>
            <label htmlFor="n-rdc-50-2002">RDC 50/2002</label>
            <label htmlFor="n-nbr-13534">NBR 13534</label>
            <label htmlFor="n-lgpd">LGPD</label>
          </div>
          <div className="pn">
            <div className="doc">
              <div>
                <h3>RDC 509/2021</h3>
                <p className="sub">Gerenciamento de tecnologias em saúde.</p>
                <p><b>O que é.</b> Resolução da ANVISA que define como os estabelecimentos de saúde devem gerenciar suas tecnologias, do recebimento do equipamento ao descarte, com manutenção, calibração e rastreabilidade documentadas.</p>
                <p><b>Por que importa.</b> É a base regulatória da engenharia clínica no Brasil e costuma ser o ponto de partida de auditorias e vistorias sanitárias.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Registra uma ficha por equipamento, com histórico, documentos e OTs, e apoia o acompanhamento do parque com indicadores como disponibilidade e MTBF.</p>
                <ul>
                  <li>Ficha do equipamento com histórico e documentos</li>
                  <li>OTs registradas por equipamento, com quem fez e quando</li>
                  <li>Disponibilidade e MTBF, com exportação em PDF, CSV e Excel</li>
                </ul>
              </div>
            </div>
            <div className="doc">
              <div>
                <h3>NBR IEC 62353</h3>
                <p className="sub">Ensaios recorrentes e após reparo.</p>
                <p><b>O que é.</b> Norma que trata dos ensaios de segurança elétrica em equipamentos eletromédicos, feitos periodicamente e depois de reparos, com limites a respeitar e registro dos valores medidos.</p>
                <p><b>Por que importa.</b> Sem comparar o valor medido com o limite e guardar o resultado, o ensaio não vira evidência.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Registra os valores medidos em checklists com limites de conformidade, compara cada valor ao limite e guarda o parecer técnico na OT. O ensaio em si continua sendo feito pela equipe.</p>
                <ul>
                  <li>Itens numéricos com limite de conformidade</li>
                  <li>Resultado calculado a cada medição, sem conta manual</li>
                  <li>Parecer técnico registrado na própria OT</li>
                </ul>
              </div>
            </div>
            <div className="doc">
              <div>
                <h3>NBR IEC 60601-1</h3>
                <p className="sub">Segurança básica e desempenho essencial.</p>
                <p><b>O que é.</b> Norma de requisitos gerais de segurança de equipamentos eletromédicos. Define, entre outros pontos, a classe e o tipo de proteção contra choque elétrico de cada equipamento.</p>
                <p><b>Por que importa.</b> A classificação do equipamento orienta quais ensaios e limites se aplicam a ele.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Registra, na ficha do equipamento, a classe de risco ANVISA e o tipo de proteção elétrica informados no cadastro.</p>
                <ul>
                  <li>Classe de risco ANVISA na ficha do equipamento</li>
                  <li>Tipo de proteção elétrica cadastrado</li>
                  <li>Informações à mão para montar checklists de cada equipamento</li>
                </ul>
              </div>
            </div>
            <div className="doc">
              <div>
                <h3>ISO 14971</h3>
                <p className="sub">Gerenciamento de riscos de produtos para a saúde.</p>
                <p><b>O que é.</b> Norma internacional de gestão de riscos de produtos para a saúde: identificar perigos, estimar a gravidade e a probabilidade, e controlar o que for inaceitável.</p>
                <p><b>Por que importa.</b> Ajuda a decidir onde o esforço da manutenção rende mais segurança, em vez de tratar todos os equipamentos igual.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Registra a criticidade e a classe de risco de cada equipamento e a severidade de cada chamado, dados que apoiam a equipe a decidir onde a manutenção precisa de mais atenção.</p>
                <ul>
                  <li>Criticidade e classe de risco na ficha do equipamento</li>
                  <li>Histórico de chamados e OTs por equipamento</li>
                  <li>Chamados em quatro níveis de severidade</li>
                </ul>
              </div>
            </div>
            <div className="doc">
              <div>
                <h3>RDC 50/2002</h3>
                <p className="sub">Projeto físico de estabelecimentos de saúde.</p>
                <p><b>O que é.</b> Regulamento técnico para planejar, programar, elaborar e avaliar projetos físicos de estabelecimentos assistenciais de saúde, com a classificação dos ambientes por tipo de atividade.</p>
                <p><b>Por que importa.</b> A forma como o setor é classificado influencia as exigências sobre os equipamentos que funcionam nele.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Organiza hospitais, setores e equipamentos em hierarquia e registra a criticidade de cada equipamento na ficha. Não avalia o projeto físico do estabelecimento.</p>
                <ul>
                  <li>Hospitais, setores e equipamentos organizados em hierarquia</li>
                  <li>Criticidade registrada na ficha do equipamento</li>
                  <li>Administrador estrutura o parque sem depender de planilhas</li>
                </ul>
              </div>
            </div>
            <div className="doc">
              <div>
                <h3>NBR 13534</h3>
                <p className="sub">Instalações elétricas em estabelecimentos de saúde.</p>
                <p><b>O que é.</b> Norma de requisitos para instalações elétricas em estabelecimentos assistenciais de saúde, que separa os locais por grupo de acordo com o risco que a falha elétrica representa para o paciente.</p>
                <p><b>Por que importa.</b> O grupo do ambiente é uma referência para definir o rigor e a periodicidade dos ensaios.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Registra o hospital e o setor de cada equipamento e guarda as medições feitas nas OTs, com histórico. A classificação do ambiente segundo a norma continua com a instituição.</p>
                <ul>
                  <li>Hospital e setor registrados em cada equipamento</li>
                  <li>Checklists com limites numéricos para os ensaios que a instituição definir</li>
                  <li>Medições registradas na OT, com histórico</li>
                </ul>
              </div>
            </div>
            <div className="doc">
              <div>
                <h3>LGPD</h3>
                <p className="sub">Proteção de dados pessoais.</p>
                <p><b>O que é.</b> Lei geral de proteção de dados pessoais, que define como dados de pessoas podem ser coletados, usados e guardados, e quais são as responsabilidades de quem os trata.</p>
                <p><b>Por que importa.</b> Um sistema de manutenção não precisa de dados de paciente, e o ideal é que eles nunca entrem nele.</p>
              </div>
              <div className="nv">
                <b>No VERON</b>
                <p>Apoia a proteção de dados com dados separados por cliente, acesso por perfil, registro das ações e um lembrete no chamado para não informar dados de paciente.</p>
                <ul>
                  <li>Dados separados por cliente</li>
                  <li>Acesso por perfil e registro das ações</li>
                  <li>Lembrete no chamado para não informar dados de paciente</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
        <div className="tres">
          <div data-r style={{ '--d': '0.00s' } as CSSProperties}>
            <i className="ico">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
                <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
              </svg>
            </i>
            <small>No cadastro</small>
            <h3>Classificação registrada</h3>
            <p>Classe de risco, tipo de proteção elétrica e criticidade entram na ficha do equipamento.</p>
          </div>
          <div data-r style={{ '--d': '0.08s' } as CSSProperties}>
            <i className="ico">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m12 14 4-4" />
                <path d="M3.34 19a10 10 0 1 1 17.32 0" />
              </svg>
            </i>
            <small>Na medição</small>
            <h3>Resultado calculado</h3>
            <p>O valor medido é comparado ao limite do checklist e o parecer técnico fica registrado na OT.</p>
          </div>
          <div data-r style={{ '--d': '0.16s' } as CSSProperties}>
            <i className="ico">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v18" />
                <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />
                <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />
                <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />
                <path d="M7 21h10" />
              </svg>
            </i>
            <small>Na gestão</small>
            <h3>Prioridade com dados à vista</h3>
            <p>Criticidade, severidade dos chamados e histórico ficam juntos para apoiar a decisão de prioridade.</p>
          </div>
        </div>
        <p className="obs" style={{ marginTop: '36px', maxWidth: '70ch' }}>O VERON apoia o cumprimento das normas, mas não substitui o responsável técnico nem a avaliação regulatória da instituição.</p>
      </div>
    </section>
  )
}
