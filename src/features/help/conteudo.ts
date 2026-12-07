/**
 * Story 34.2: ajuda curta por tela (3 a 6 perguntas). Conteúdo estático e versionado no front; o Pedro revisa os textos.
 * Ao mudar qualquer texto, suba a VERSAO_AJUDA (aparece no rodapé do painel).
 */
export const VERSAO_AJUDA = '2026-12-10'

export type TopicoAjuda = 'chamados' | 'ots' | 'equipamento' | 'estoque' | 'relatorios' | 'configuracoes'
export type PerguntaAjuda = { pergunta: string; resposta: string }

export const AJUDA: Record<TopicoAjuda, { titulo: string; perguntas: PerguntaAjuda[] }> = {
  chamados: {
    titulo: 'Chamados',
    perguntas: [
      { pergunta: 'Como um chamado anda?', resposta: 'Ele abre como "Aberto". Quando um técnico assume e gera a OT corretiva, passa a "Em andamento". Pode ser pausado (aguardando peça, orçamento, fornecedor) e termina em "Resolvido" ou "Cancelado".' },
      { pergunta: 'O que conta no prazo (SLA)?', resposta: 'Os prazos de atendimento e de resolução são definidos na abertura, pela política do cliente ou pelo contrato de SLA do hospital. Pausas por orçamento ou fornecedor externo ficam fora do prazo de resolução.' },
      { pergunta: 'Como registro um orçamento?', resposta: 'No detalhe do chamado, em Orçamentos, use "Registrar orçamento". Serviço externo pausa o chamado até a decisão; quem decide é o responsável do hospital ou o administrador.' },
      { pergunta: 'Posso reabrir um chamado resolvido?', resposta: 'Sim, o administrador reabre informando o motivo. O histórico guarda a reabertura.' },
      { pergunta: 'E se o equipamento tem contrato de manutenção?', resposta: 'O chamado mostra "Coberto por <fornecedor>" com o contato. O administrador registra o acionamento do contrato (data, protocolo do fornecedor e observação) e acompanha o histórico. Serviço externo coberto pelo contrato não gera custo de orçamento.' },
      { pergunta: 'Onde vejo tudo o que aconteceu?', resposta: 'A linha do tempo do chamado mostra abertura, início, pausas, retomadas, peças e resolução, com quem fez e quando.' },
    ],
  },
  ots: {
    titulo: 'Ordens de trabalho',
    perguntas: [
      { pergunta: 'Qual a diferença entre preventiva e corretiva?', resposta: 'A preventiva vem da rotina ou da campanha programada. A corretiva nasce de um chamado, quando o técnico assume o atendimento.' },
      { pergunta: 'Quem executa a OT?', resposta: 'O técnico responsável, pelo app, inclusive sem conexão. O administrador pode reatribuir o técnico no detalhe da OT.' },
      { pergunta: 'O que é "Não realizada"?', resposta: 'É a visita preventiva encerrada sem execução (por exemplo, equipamento em uso). O estado do equipamento não muda e a próxima visita segue a recorrência.' },
      { pergunta: 'A OT mostra "Coberto por". O que faço?', resposta: 'O equipamento tem contrato terceirizado vigente: use o contato do fornecedor e, sendo administrador, registre o acionamento do contrato na própria OT.' },
      { pergunta: 'Como gero o laudo?', resposta: 'Com a OT concluída, use "Gerar laudo da OT" no detalhe. Sem a assinatura do técnico, o laudo sai com as linhas para assinatura manual.' },
    ],
  },
  equipamento: {
    titulo: 'Equipamentos',
    perguntas: [
      { pergunta: 'Como transfiro um equipamento?', resposta: 'Na ficha, use "Transferir", escolha o setor de destino e o tipo do motivo. No empréstimo, informe a devolução prevista; depois dela, o equipamento aparece como em atraso.' },
      { pergunta: 'O que significam os estados?', resposta: 'Apto, Não apto, Em manutenção, Desativado, Inativo e Descartado. O estado muda pelas OTs e pelo controle de estado da ficha, sempre com histórico.' },
      { pergunta: 'Onde ficam os documentos?', resposta: 'Na aba Documentos da ficha, com a validade. A lista de equipamentos filtra os documentos vencidos ou vencendo.' },
      { pergunta: 'O que é o selo de reincidente?', resposta: 'O equipamento teve chamados de falha demais num período curto, pela regra configurada pelo cliente.' },
      { pergunta: 'Onde vejo os custos?', resposta: 'O administrador vê a aba Custos da ficha: aquisição, depreciação e os lançamentos de manutenção.' },
      { pergunta: 'O que significa "Coberto por"?', resposta: 'O equipamento tem um contrato de manutenção terceirizado vigente com aquele fornecedor, até a data indicada. O administrador define a cobertura no contrato e filtra a lista por com contrato, sem contrato ou contrato vencendo.' },
    ],
  },
  estoque: {
    titulo: 'Estoque',
    perguntas: [
      { pergunta: 'Como dou entrada em peças?', resposta: 'O administrador registra a entrada no item ou, com a nota fiscal, pela nota (Custos > Notas fiscais), que leva o valor da compra. Item que nunca entrou com valor aparece como "sem custo" e fica fora do valor em estoque, nunca como zero.' },
      { pergunta: 'Qual a diferença entre retirada e baixa?', resposta: 'Na retirada, o técnico leva o item e devolve depois. A baixa consome o item numa OT, e o custo entra no equipamento.' },
      { pergunta: 'O que é uma contagem?', resposta: 'É a conferência física de um local. As diferenças viram ajustes depois da aprovação, com histórico.' },
      { pergunta: 'Como peço a compra do que falta?', resposta: 'Na aba Requisições. Em um item abaixo do mínimo (nos Itens ou nos Alertas), use Pedir compra: a quantidade vem sugerida (mínimo menos saldo) e você ajusta. A requisição nasce em rascunho; enviada, o administrador aprova ou cancela com motivo. O técnico vê só as suas, sem valores.' },
      { pergunta: 'Como comparo preços e confiro o que chegou?', resposta: 'O administrador abre a requisição aguardando aprovação e usa Iniciar cotação. Em cada cotação ele registra o fornecedor, o valor de cada item, o prazo, a validade e o PDF da proposta. A tabela comparativa marca o menor preço e o menor prazo. Ao aprovar, escolha a vencedora: se não for a mais barata, a justificativa é obrigatória e fica no histórico. Depois da aprovação os valores não mudam; só dá para anexar arquivos. Para conferir o que chegou: em Custos, na nota fiscal, ao dar entrada no estoque escolha a requisição que a nota atende. A conferência mostra o pedido, o que veio nesta nota e a diferença; a requisição fica parcialmente atendida até chegar tudo.' },
      { pergunta: 'Onde vejo o que está acabando ou parado?', resposta: 'Na Visão geral: itens abaixo do mínimo, lotes vencendo e itens parados (com saldo e sem movimentação há 90 dias, prazo do cliente). Em Alertas, o detalhe do que está acabando ou vencendo.' },
    ],
  },
  relatorios: {
    titulo: 'Relatórios',
    perguntas: [
      { pergunta: 'Que período os indicadores usam?', resposta: 'O período dos filtros Desde e Até. Hospital e setor restringem o escopo; o backlog é sempre o retrato de agora.' },
      { pergunta: 'Como exporto um relatório?', resposta: 'Escolha o conteúdo e o formato (PDF, Excel ou CSV). O arquivo é gerado no servidor e baixa sozinho quando fica pronto.' },
      { pergunta: 'Onde vejo os contratos de manutenção vencendo?', resposta: 'No painel do administrador, no cartão Contratos de manutenção: vigentes, vencendo em 30 dias, equipamentos sem cobertura e custo anual. O relatório Contratos de manutenção também sai em PDF, Excel ou CSV, filtrável por hospital e situação.' },
      { pergunta: 'Por que um indicador aparece com traço?', resposta: 'Não há dado suficiente no período (por exemplo, MTBF com menos de dois chamados).' },
    ],
  },
  configuracoes: {
    titulo: 'Configurações',
    perguntas: [
      { pergunta: 'Onde mudo os prazos de SLA?', resposta: 'Em Política de SLA, para o cliente todo. Para um hospital com contrato próprio, cadastre o contrato na ficha do hospital, aba Contrato de SLA.' },
      { pergunta: 'Como convido um técnico?', resposta: 'Em Usuários, cadastre a pessoa com o papel de técnico e vincule os hospitais que ela atende.' },
      { pergunta: 'O que são as categorias e a importação em lote?', resposta: 'As categorias agrupam os equipamentos e trazem o checklist padrão da preventiva. Em Importações, a planilha modelo cadastra dados em lote, e o sistema valida antes de gravar.' },
      { pergunta: 'Como defino a vida útil por marca e modelo?', resposta: 'Em Regras do cliente, abra Vida útil por marca e modelo. Cadastre a vida útil por marca e modelo, por marca e categoria ou por categoria, uma a uma ou por planilha. A depreciação usa a mais específica: a informada no equipamento, depois marca e modelo, marca e categoria, categoria e, por fim, 10 anos.' },
      { pergunta: 'Onde cadastro os fornecedores?', resposta: 'Em Fornecedores, na seção Cadastros. O CNPJ é conferido e não repete no cliente. Nos orçamentos e na aquisição do equipamento, o campo sugere os cadastrados enquanto você digita e permite criar um novo ali mesmo.' },
      { pergunta: 'Onde cadastro os contratos de manutenção?', resposta: 'Em Contratos de manutenção, na seção Cadastros. O contrato terceirizado liga um fornecedor a um hospital, com vigência, valor (só informativo), aviso antes do fim e o PDF. O contrato de SLA continua na ficha do hospital e aparece aqui como prestação de serviço. Encerrar não apaga nada.' },
    ],
  },
}
