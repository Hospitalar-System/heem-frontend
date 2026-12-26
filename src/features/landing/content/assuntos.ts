/**
 * Páginas de assunto para busca. Fonte única do texto: usada pela página (AssuntoPage), pelas metas e dados
 * estruturados (seo.ts) e pelo build (scripts/prerender.mjs), então não pode importar React.
 *
 * Regras de conteúdo: só afirmar o que o produto faz hoje; o VERON não é certificado por nenhuma norma; sem clientes,
 * números ou preços inventados; sobre a RDC 509/2021, só o que está no texto oficial citado em `fontes`.
 */
export interface SecaoDeAssunto {
  id: string
  titulo: string
  paragrafos: string[]
  itens?: string[]
  /** Parágrafos depois da lista. */
  fecho?: string[]
}

export interface Assunto {
  path: string
  /** Rótulo curto (rodapé, "Leia também" e trilha). */
  nome: string
  title: string
  description: string
  h1: string
  resumo: string
  secoes: SecaoDeAssunto[]
  perguntas: { pergunta: string; resposta: string }[]
  fontes?: { texto: string; url: string }[]
}

export const assuntos: Assunto[] = [
  {
    path: '/gestao-de-equipamentos-hospitalares',
    nome: 'Gestão de equipamentos hospitalares',
    title: 'Gestão de equipamentos hospitalares | VERON',
    description: 'Como organizar o parque de equipamentos de um hospital: inventário, ficha, localização, criticidade, contratos e custos, e onde o VERON ajuda.',
    h1: 'Gestão de equipamentos hospitalares',
    resumo: 'Saber o que existe, onde está, em que estado e quanto custa. É disso que dependem a manutenção, o orçamento e a resposta a uma vistoria.',
    secoes: [
      {
        id: 'inventario',
        titulo: 'O inventário vem primeiro',
        paragrafos: [
          'Sem uma lista confiável, a equipe descobre o equipamento quando ele quebra. O ponto de partida é um registro por unidade física, e não por modelo: dois monitores iguais têm históricos diferentes.',
          'Em cada registro, o mínimo útil costuma ser:',
        ],
        itens: [
          'identificação: tipo, fabricante, modelo e número de série;',
          'localização: hospital e setor onde o equipamento está;',
          'classificação: criticidade para o atendimento, classe de risco e tipo de proteção elétrica;',
          'situação: em uso, parado, em manutenção, emprestado ou desativado;',
          'documentos e histórico de chamados e manutenções.',
        ],
        fecho: ['No VERON, o parque pode ser cadastrado equipamento a equipamento ou importado de uma planilha Excel ou CSV. Se o hospital já usa etiquetas, o código lido no aplicativo é vinculado ao equipamento e abre a ficha dele.'],
      },
      {
        id: 'movimentacao',
        titulo: 'Onde está cada equipamento',
        paragrafos: [
          'Equipamentos mudam de sala, são emprestados entre setores e saem para conserto externo. Quando a mudança não é registrada, o inventário envelhece em poucas semanas.',
          'O VERON guarda as movimentações na ficha, de modo que o histórico mostra por onde o equipamento passou, e não só onde ele está agora.',
        ],
      },
      {
        id: 'prioridade',
        titulo: 'Nem tudo tem a mesma urgência',
        paragrafos: [
          'Um ventilador pulmonar parado e uma maca com o freio gasto não podem disputar a fila em pé de igualdade. Definir criticidade no cadastro permite decidir antes, com calma, o que será atendido primeiro.',
          'Nos chamados, o VERON usa quatro níveis de severidade, permite pausar o atendimento com registro e considera o prazo do contrato de manutenção quando há um.',
        ],
      },
      {
        id: 'custos',
        titulo: 'Contratos, peças e custo de vida',
        paragrafos: [
          'O custo de um equipamento não termina na compra. Contrato de manutenção, orçamentos externos e peças trocadas mostram quando consertar deixou de compensar.',
          'No VERON, os contratos têm cobertura por equipamento, setor ou categoria e aviso de vencimento; o estoque registra entradas, retiradas e alerta de mínimo; e cada equipamento acumula seus lançamentos de custo, com depreciação ao longo da vida útil.',
        ],
      },
    ],
    perguntas: [
      {
        pergunta: 'Por onde começar quando o hospital só tem planilhas?',
        resposta: 'Revise a planilha antes de importar: uma linha por unidade física, nomes de setor padronizados e número de série preenchido. Corrigir isso antes custa menos do que corrigir depois de importado.',
      },
      {
        pergunta: 'O VERON imprime etiquetas para os equipamentos?',
        resposta: 'Não. O sistema lê a etiqueta que o hospital já usa e a vincula ao equipamento.',
      },
    ],
  },
  {
    path: '/manutencao-preventiva-hospitalar',
    nome: 'Manutenção preventiva hospitalar',
    title: 'Manutenção preventiva hospitalar | VERON',
    description: 'Como montar um plano de manutenção preventiva para equipamentos hospitalares: periodicidade, checklist, agenda, registro e indicadores.',
    h1: 'Manutenção preventiva hospitalar',
    resumo: 'Preventiva é o trabalho feito antes da falha. Funciona quando tem data, responsável, roteiro e registro do que foi medido.',
    secoes: [
      {
        id: 'corretiva',
        titulo: 'Preventiva e corretiva',
        paragrafos: [
          'A corretiva começa com um problema: alguém abre um chamado, o equipamento para e a equipe corre. A preventiva é planejada: inspeção, limpeza técnica, ajustes, troca de itens de desgaste e medições, numa data escolhida por quem conhece a rotina do setor.',
          'As duas convivem. Um bom plano não elimina a corretiva, mas reduz a surpresa e mostra quais equipamentos continuam falhando mesmo com a preventiva em dia.',
        ],
      },
      {
        id: 'periodicidade',
        titulo: 'Como definir a periodicidade',
        paragrafos: ['Não existe um intervalo único que sirva para tudo. O plano costuma considerar:'],
        itens: [
          'a recomendação do fabricante no manual;',
          'o risco da falha para o paciente e a criticidade para o serviço;',
          'o histórico de chamados daquele equipamento;',
          'a intensidade de uso e o ambiente em que ele opera.',
        ],
        fecho: ['A escolha é do responsável técnico pelo plano, e deve ser revista quando o histórico mostrar que o intervalo está longo ou curto demais.'],
      },
      {
        id: 'plano',
        titulo: 'Do plano à ordem de trabalho',
        paragrafos: [
          'No VERON, o administrador cadastra o plano preventivo de um equipamento com a periodicidade, o técnico padrão e o checklist. Na data prevista, o sistema gera a ordem de trabalho. Para revisar um conjunto de equipamentos de uma vez, há as campanhas, acompanhadas numa agenda.',
          'O checklist pode ter itens numéricos com limite de conformidade, sim/não, seleção e texto. Ao registrar a medição, o valor é comparado ao limite, e o parecer técnico fica na própria ordem.',
        ],
      },
      {
        id: 'campo',
        titulo: 'Executar sem depender de sinal',
        paragrafos: [
          'Subsolos, salas blindadas e alas antigas costumam ter sinal fraco. O aplicativo do técnico registra o atendimento no próprio aparelho e sincroniza quando a conexão volta. A finalização pode receber assinatura.',
        ],
      },
      {
        id: 'indicadores',
        titulo: 'O que acompanhar',
        paragrafos: ['Poucos números, olhados com regularidade, já orientam decisões:'],
        itens: [
          'preventivas atrasadas e percentual feito no prazo;',
          'disponibilidade dos equipamentos;',
          'tempo médio entre falhas (MTBF) e tempo de reparo;',
          'proporção entre ordens preventivas e corretivas.',
        ],
        fecho: ['O VERON calcula indicadores por hospital e setor e exporta em PDF, CSV e Excel.'],
      },
    ],
    perguntas: [
      {
        pergunta: 'O sistema define sozinho de quanto em quanto tempo fazer a preventiva?',
        resposta: 'Não. A periodicidade é informada pela equipe no plano; o sistema cuida de gerar a ordem na data e de mostrar o que está atrasado.',
      },
      {
        pergunta: 'Preventiva inclui calibração?',
        resposta: 'São atividades diferentes. A preventiva cuida do estado do equipamento; a calibração compara a medição dele com um padrão de referência, com certificado próprio. O VERON registra valores medidos em checklist, mas não é um sistema de metrologia e não emite certificado de calibração.',
      },
    ],
  },
  {
    path: '/software-de-engenharia-clinica',
    nome: 'Software de engenharia clínica',
    title: 'Software de engenharia clínica: o que avaliar | VERON',
    description: 'O que perguntar antes de escolher um software de engenharia clínica, e como o VERON responde: inventário, chamados, preventivas, estoque, custos e dados.',
    h1: 'Software de engenharia clínica',
    resumo: 'Antes de comparar telas, vale escrever o que a sua rotina exige. Abaixo, as perguntas que fazem diferença e como o VERON responde a cada uma.',
    secoes: [
      {
        id: 'quem-usa',
        titulo: 'Quem vai usar, e em que situação?',
        paragrafos: [
          'Quem abre o chamado está no meio de outro trabalho; quem atende está em pé, ao lado do equipamento; quem coordena precisa do conjunto. Um sistema que serve só a um deles vira planilha paralela para os outros.',
          'O VERON tem perfis separados para administrador, técnico e equipe do hospital, com painel web e aplicativo para o campo. Atende tanto o hospital com equipe própria quanto a prestadora que cuida de vários hospitais.',
        ],
      },
      {
        id: 'fluxo',
        titulo: 'O chamado chega até o fim?',
        paragrafos: [
          'Pergunte o que acontece depois de abrir o chamado: quem é avisado, como vira ordem de serviço, onde ficam as peças usadas e quem confirma que o equipamento voltou.',
          'No VERON, o chamado gera a ordem corretiva, a ordem registra checklist, peças e assinatura, e o resultado fica na ficha do equipamento.',
        ],
      },
      {
        id: 'compras',
        titulo: 'Peças, compras e contratos entram na conta?',
        paragrafos: [
          'Boa parte do atraso em manutenção está na espera por peça ou por aprovação. Vale verificar se o sistema acompanha o pedido ou só a manutenção.',
          'O VERON inclui estoque de peças, requisição, cotações com comparativo, nota fiscal, orçamento com decisão registrada e contratos com aviso de vencimento.',
        ],
      },
      {
        id: 'entrada',
        titulo: 'Como os dados atuais entram?',
        paragrafos: [
          'Um sistema vazio não ajuda ninguém. Confirme se há importação em lote e quem faz a carga. No VERON, o parque entra por planilha Excel ou CSV, ou por cadastro manual, e a implantação começa por um levantamento dos equipamentos e perfis.',
        ],
      },
      {
        id: 'dados',
        titulo: 'Onde ficam os dados e o que fica registrado?',
        paragrafos: [
          'Peça por escrito a região de hospedagem, a separação entre clientes e o que é registrado sobre cada ação. Sistema de manutenção não precisa de dado de paciente, e o ideal é que ele não entre.',
          'No VERON, os dados de cada cliente ficam separados, o acesso é por perfil e as ações ficam registradas. O chamado traz um lembrete para não informar dados de paciente.',
        ],
      },
      {
        id: 'limites',
        titulo: 'O que o software não faz',
        paragrafos: [
          'Nenhum sistema torna um hospital conforme por si. O VERON não é certificado por nenhuma norma e não substitui o responsável técnico; ele organiza e guarda os registros que apoiam o trabalho dele.',
        ],
      },
    ],
    perguntas: [
      {
        pergunta: 'Qual a diferença entre um software de engenharia clínica e um CMMS genérico?',
        resposta: 'Um CMMS genérico organiza ativos e ordens de serviço de qualquer indústria. Em engenharia clínica pesam informações como classe de risco, criticidade assistencial, setor hospitalar e o registro das medições de cada equipamento.',
      },
      {
        pergunta: 'O aplicativo funciona sem internet?',
        resposta: 'O aplicativo do técnico registra o atendimento no aparelho e sincroniza quando a rede volta. O painel web precisa de conexão.',
      },
    ],
  },
  {
    path: '/rdc-509',
    nome: 'RDC 509/2021',
    title: 'RDC 509/2021: gerenciamento de tecnologias em saúde | VERON',
    description: 'Resumo da RDC 509/2021 da Anvisa, artigo por artigo nos pontos que afetam a engenharia clínica: plano, responsável, registros, rastreabilidade e prazos.',
    h1: 'RDC 509/2021: o que ela pede',
    resumo: 'A resolução da Anvisa que dispõe sobre o gerenciamento de tecnologias em saúde nos estabelecimentos de saúde. Este é um resumo para orientação; vale o texto oficial.',
    secoes: [
      {
        id: 'alcance',
        titulo: 'A que se aplica',
        paragrafos: [
          'A RDC 509, de 27 de maio de 2021, está em vigor desde 1º de julho de 2021 e revogou a RDC 2/2010 e a RDC 20/2012 (arts. 21 e 22).',
          'Ela alcança produtos para saúde, incluindo equipamentos, além de produtos de higiene e cosméticos, medicamentos e saneantes usados em serviços hospitalares, ambulatoriais, domiciliares e de apoio diagnóstico e terapêutico. Os equipamentos gerais ficam fora, assim como drogarias e farmácias que não sejam privativas de unidade hospitalar ou equivalente (art. 2º).',
        ],
      },
      {
        id: 'plano',
        titulo: 'Plano de Gerenciamento e responsável',
        paragrafos: ['O estabelecimento deve padronizar critérios para cada etapa do gerenciamento (art. 4º) e elaborar e implantar um Plano de Gerenciamento (art. 5º):'],
        itens: [
          'o plano pode ser único ou um para cada tecnologia, e deve ficar disponível para a autoridade sanitária;',
          'cada plano tem um profissional de nível superior responsável, com registro ativo no conselho de classe, quando couber (art. 7º);',
          'esse responsável acompanha a execução e promove a avaliação anual da efetividade do plano (art. 7º).',
        ],
      },
      {
        id: 'registros',
        titulo: 'Registros, rastreabilidade e guarda',
        paragrafos: [
          'A execução das atividades de cada etapa deve ser registrada de forma sistemática (art. 8º), e o estabelecimento precisa de mecanismos que permitam rastrear as tecnologias (art. 15).',
          'A documentação é arquivada conforme a Lei 8.159/1991 ou, na falta de prazo nela, por no mínimo 5 anos para efeito de vigilância sanitária (art. 16).',
        ],
      },
      {
        id: 'outros',
        titulo: 'Terceirização, educação continuada e risco',
        paragrafos: ['Outros pontos que costumam envolver a engenharia clínica:'],
        itens: [
          'etapas podem ser terceirizadas, por contrato formal, sem que o estabelecimento deixe de responder perante a autoridade sanitária (art. 6º);',
          'os profissionais envolvidos têm programa de educação continuada, com registro de realização e participação (art. 11);',
          'há monitorização e gerenciamento de risco para reduzir eventos adversos (art. 18), e eventos adversos e queixas técnicas são notificados ao sistema de vigilância (art. 19);',
          'o descumprimento é infração sanitária (art. 20).',
        ],
        fecho: ['O texto da RDC 509 não fixa periodicidade de manutenção nem de calibração. Esses critérios ficam no plano do estabelecimento, junto com as demais normas aplicáveis.'],
      },
      {
        id: 'veron',
        titulo: 'Onde o VERON apoia',
        paragrafos: ['O VERON não é certificado por nenhuma norma e não elabora o plano pela instituição. Ele ajuda a manter parte dos registros que o plano descreve:'],
        itens: [
          'uma ficha por equipamento, com localização, movimentações, documentos e histórico;',
          'ordens de trabalho com quem fez, quando e o que foi medido;',
          'planos preventivos com geração da ordem na data e visão do que está atrasado;',
          'exportação de relatórios em PDF, CSV e Excel.',
        ],
        fecho: ['A conformidade continua sendo responsabilidade do estabelecimento e do responsável técnico.'],
      },
    ],
    perguntas: [
      {
        pergunta: 'A RDC 509 exige um software?',
        resposta: 'Não. Ela exige plano, responsável, registros e rastreabilidade, sem determinar a ferramenta. Um sistema facilita manter e encontrar os registros.',
      },
      {
        pergunta: 'Por quanto tempo guardar os registros?',
        resposta: 'O art. 16 remete à Lei 8.159/1991 e, na falta de prazo nela, estabelece no mínimo 5 anos para efeito de ações de vigilância sanitária.',
      },
      {
        pergunta: 'Posso terceirizar a manutenção dos equipamentos?',
        resposta: 'A RDC permite terceirizar a execução de etapas do gerenciamento quando não houver impedimento legal, sempre por contrato formal, e o estabelecimento continua responsável perante a autoridade sanitária (art. 6º).',
      },
    ],
    fontes: [
      { texto: 'Anvisa (AnvisaLegis): RDC nº 509, de 27/05/2021', url: 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=RDC&numeroAto=00000509&seqAto=000&valorAno=2021&orgao=RDC/DC/ANVISA/MS&cod_menu=1696&cod_modulo=134&pesquisa=true' },
      { texto: 'Ministério da Saúde (Saúde Legis): RDC nº 509 em PDF', url: 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2020/rdc0509_27_05_2021.pdf' },
    ],
  },
]

export function assuntoDaRota(path: string): Assunto | undefined {
  const limpo = path.length > 1 ? path.replace(/\/+$/, '') : path
  return assuntos.find((a) => a.path === limpo)
}
