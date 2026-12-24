import { Link } from 'react-router-dom'
import { faq, respostaEmTexto } from '../content/faq'

const marcacao = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((item) => ({
    '@type': 'Question',
    name: item.pergunta,
    acceptedAnswer: { '@type': 'Answer', text: respostaEmTexto(item) },
  })),
})

export function PerguntasFrequentes() {
  return (
    <section className="sec P" id="faq" aria-labelledby="faq-titulo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: marcacao }} />
      <div className="in">
        <p className="rot">Perguntas frequentes</p>
        <h2 data-r id="faq-titulo">O que costumam perguntar antes de começar.</h2>
        <div className="perg">
          <details name="faq" id="f-0" open>
            <summary>Onde ficam os dados e quem pode vê-los?<i className="mais"></i></summary>
            <div>
              <p>Os dados de cada cliente ficam isolados dos demais: um hospital ou prestadora só enxerga o que é seu, e dentro da conta cada usuário vê apenas o que o seu perfil permite. Informamos a região de hospedagem por escrito antes da contratação.</p>
            </div>
          </details>
          <details name="faq" id="f-1">
            <summary>O VERON está de acordo com a LGPD?<i className="mais"></i></summary>
            <div>
              <p>O VERON foi construído com os princípios da LGPD em mente:</p>
              <ul>
                <li><b>Separação por cliente:</b> cada cliente tem seus dados isolados.</li>
                <li><b>Registro das ações:</b> as ações no sistema ficam registradas e podem ser rastreadas.</li>
                <li><b>Minimização:</b> coletamos apenas os dados necessários para a operação.</li>
                <li><b>Encarregado:</b> o contato está na <Link to="/privacidade">Política de Privacidade</Link>.</li>
              </ul>
            </div>
          </details>
          <details name="faq" id="f-2">
            <summary>Funciona sem internet?<i className="mais"></i></summary>
            <div>
              <p><b>App do técnico, para Android e iOS: sim.</b> O técnico registra o atendimento no próprio aparelho, e os dados sincronizam quando a conexão volta. Isso cobre porões, subsolos e áreas hospitalares com sinal fraco.</p>
              <p><b>Painel web:</b> precisa de conexão com a internet.</p>
            </div>
          </details>
          <details name="faq" id="f-3">
            <summary>Como entram os equipamentos que já temos?<i className="mais"></i></summary>
            <div>
              <p>Você escolhe o caminho que combina com o seu parque:</p>
              <ul>
                <li><b>Cadastro manual:</b> equipamento a equipamento.</li>
                <li><b>Importação em lote por planilha:</b> para trazer o parque inteiro de uma vez.</li>
                <li><b>Etiqueta com QR code:</b> para identificar o equipamento e abrir o histórico dele na hora.</li>
              </ul>
            </div>
          </details>
          <details name="faq" id="f-4">
            <summary>Como é a implantação e quanto tempo leva?<i className="mais"></i></summary>
            <div>
              <p>A implantação do VERON tem quatro etapas:</p>
              <ol>
                <li><b>Levantamento:</b> entendemos o seu parque, seus perfis de usuário e seus fluxos atuais.</li>
                <li><b>Carga inicial:</b> cadastramos ou importamos os equipamentos e usuários.</li>
                <li><b>Treinamento:</b> sessão online de 2 a 3 horas por perfil, administrador e técnicos, com material de apoio.</li>
                <li><b>Acompanhamento:</b> 30 dias após o início, por e-mail e WhatsApp em horário comercial.</li>
              </ol>
              <p>O prazo total depende do tamanho do parque e da qualidade dos dados de origem; em geral, de alguns dias a poucas semanas.</p>
            </div>
          </details>
        </div>
      </div>
    </section>
  )
}
