# Landing page: sugestões para mostrar o que o HEEM faz hoje

A landing (`src/features/landing`) ainda mostra o sistema de antes do MVP. Hoje ela tem seis cards em `content/textos.ts`: ficha do equipamento, app offline, checklists, chamados com severidade, indicadores e LGPD. As imagens em `assets/` também são do app antigo.

Desde então, o sistema ganhou assinatura, produtividade, rastreio do parque, chamado com fluxo próprio e estoque. Estas são sugestões para o Leo, que está atualizando a landing agora junto com a revisão do frontend e o dashboard. A decisão final dos textos é do Pedro e do Leo.

## Regra de ouro

A landing só mostra o que está em produção. Ela **não** anuncia:

- previsão de falhas e IA (Epic 26, ainda em planejamento);
- calibração;
- custos e nota fiscal (Épico K) antes de entrarem no `dev`;
- a meta de 50 usuários simultâneos, que ainda não foi medida.

Quando a previsão de falhas entrar, o texto é "risco de falha", nunca garantia, e só depois do parecer jurídico sobre a RDC 657/2022.

## 1. Cards de recursos

A proposta é passar de seis para nove cards, mantendo o título "Tudo o que a rotina precisa. Nada além disso."

| Card | O que dizer | Origem | Situação |
|---|---|---|---|
| Chamado com fluxo próprio | Inicia, pausa e resolve pelo chamado, com ou sem OT; o SLA para de contar enquanto espera peça, orçamento ou fornecedor. | Epic 29 | pronto |
| Assinatura na finalização | O técnico assina ao concluir a OT, ao resolver o chamado e ao fechar a campanha, e a assinatura sai no PDF. | Epic 22 | pronto |
| Rastreio do parque | Transferências e empréstimos com motivo, posição do parque em qualquer data, laudo de obsolescência. | Epic 24 e 23.6 | pronto |
| Estoque de peças e insumos | Onde está cada item, saldo por local, retirada e devolução, baixa pela OT, alerta de mínimo e de vencimento, contagem de inventário. | Epic 30 | pronto |
| Produtividade e qualidade da equipe | Produção por técnico e por finalidade, avaliação do solicitante, visitas não realizadas, qualidade da análise. | Epic 23 | pronto |
| Equipamento reincidente em destaque | O equipamento que volta a falhar aparece sozinho, por regra que o cliente configura. | 23.8 | pronto |
| App que funciona offline | Mantém o card atual e acrescenta: ação principal sempre à mão, baixa de peça e encerramento de visita mesmo sem rede. | atual + 29.4 e 30 | pronto |
| Indicadores e relatórios | Mantém o card atual e acrescenta os indicadores novos e os relatórios em PDF, Excel e CSV. | atual + 21 a 30 | pronto |
| Dados separados por cliente | Mantém o card atual. | atual | pronto |

Os cards atuais "Ficha completa do equipamento", "Checklists sob medida" e "Chamados com severidade" podem virar frases dentro dos cards novos, para não passar de nove.

**Texto que fica errado depois do Epic 29:** "OT corretiva com um toque". Hoje o chamado tem fluxo próprio, e a OT só nasce quando há manutenção corretiva.

## 2. Imagens

- Trocar as telas de `assets/` pelas telas novas do app e do web, sempre no modo demo, nunca com dado real.
- Telas que mais vendem:
  - o chamado com a ação principal no rodapé;
  - o dashboard novo (Epic 31), quando ficar pronto;
  - o estoque com o saldo por local;
  - o PDF de uma OT assinada.
- No celular, mostrar a mesma tela em claro e escuro só se couber sem poluir.

## 3. "Para quem" (perfis)

| Perfil | Hoje | Sugestão |
|---|---|---|
| Administrador | Estrutura hospitais, setores, equipamentos, usuários e checklists. Acompanha os indicadores. | Acrescentar: acompanha a produtividade da equipe, o estoque e o parque em qualquer data. |
| Técnico | Recebe a fila de OTs, executa checklists e registra medições em campo, inclusive offline. | Acrescentar: atende pelo chamado, retira e baixa peças, e assina no próprio celular. |
| Equipe do hospital | Abre chamados quando algo falha e acompanha o andamento sem precisar ligar. | Acrescentar: avalia o atendimento. |

## 4. Diferenciais (sem citar concorrente)

Na comparação de mercado, os pontos mais fracos da concorrência foram um app pesado para o técnico e indicadores pobres. Dá para destacar, sem citar nome:

- um app leve para o técnico, com uma ação principal por tela;
- indicadores que viram decisão (reincidência, qualidade da análise, espera por motivo);
- tudo rastreado: quem fez, quando e por quê, em toda mudança de estado, de setor e de estoque.

## 5. Prova e confiança

- Uma faixa com os números reais do sistema, só quando houver cliente com autorização para citar.
- "Em linha com a LGPD" continua; os textos legais seguem pendentes de revisão jurídica (`legais/PENDENCIAS.md`).

## 6. Ordem de execução sugerida

1. O Pedro e o Leo aprovam os textos acima.
2. Atualizar `content/textos.ts` e `content/vitrine.ts`.
3. Gerar as imagens novas no modo demo.
4. A Gislene revisa as capturas: claro e escuro, em 1440 e 390 px.
5. Publicar na Vercel junto com o restante do develop.
