# Epic 31: dashboard em destaque (guia para o Leo)

Este guia é para quem vai assumir o Epic 31 e fazer a revisão geral do frontend. O texto canônico da story está em `docs/epics.md` do heem-backend (Epic 31, Story 31.1). Este arquivo traz o contexto, o que já existe e o que falta ligar.

## Por que

Na validação do sistema, o scrum master da Procempa elogiou as métricas e pediu três coisas: destacar e reorganizar o dashboard, usar gráficos e percentuais, e usar cores que destaquem sem ser escandalosas. A página inicial é a vitrine do HEEM. A pergunta que guia o trabalho, nas palavras do Pedro: "se eu tiver que apresentar numa TV, o dashboard serve?"

## Regras

- **Nenhuma informação muda ou some.** A mudança é de forma, de ordem e de destaque. Os números continuam saindo das mesmas leituras, com o escopo de hospital (AD-4), e um teste compara os valores exibidos com essas leituras.
- **Quem apresenta é o administrador logado.** Os indicadores por técnico aparecem normalmente.
- **Não há "modo TV" separado.** O conteúdo principal cabe em 16:9 (1920×1080) sem rolagem, e o restante fica logo abaixo. Um botão "Tela cheia" esconde a navegação e usa a Fullscreen API.
- **Cores:** paleta atual, em tons dessaturados, com contraste conferido no claro e no escuro. A cor nunca carrega a informação sozinha: sempre vem junto de ícone e texto.
- **Revisão visual da Gislene antes do merge:** capturas claro e escuro, em 1920, 1440 e 390 px, no modo demo.

## O que o dashboard tem hoje

`src/features/dashboard/pages/DashboardPage.tsx`, com dados de `GET /dashboard` e `GET /indicadores`:

- `DashboardKpis`: equipamentos ativos, OT em aberto, chamados abertos e disponibilidade, só como número.
- `DashboardTimeIndicators`: MTTA, MTTR e MTBF, como número.
- `DashboardAttention`: chamados por severidade, SLAs vencidos, preventivas atrasadas e documentos vencendo.
- `WorkOrdersChart`: o único gráfico (OTs por status).
- `RecentTicketsTable`: tabela de chamados recentes.

Os indicadores novos dos Epics 22 a 30 hoje aparecem só na página de Relatórios (`ReportsPage`, `ReportIndicatorCards`, `ReportQualityAnalysis`, `ReportPartReplacements`, `ReportTopEquipment`).

## Proposta de layout

1. **Primeira faixa: indicadores principais em destaque.**
   - Disponibilidade como medidor em percentual.
   - Equipamentos ativos, OTs abertas e chamados abertos, com a proporção do que está vencido ou em atenção.
2. **Tempos:** MTTA, MTTR e MTBF com forma visual além do número (barra contra a meta, por exemplo).
3. **Atenção:** cards em cor suave, com ícone e texto, para:
   - SLAs vencidos;
   - preventivas atrasadas;
   - documentos vencendo;
   - equipamentos reincidentes;
   - estoque abaixo do mínimo e lotes vencendo.
4. **Gráficos e percentuais:** os indicadores da tabela abaixo.

## Indicadores que entram na página inicial

| Indicador | De onde vem |
|---|---|
| OTs por status | `GET /dashboard` (já existe) |
| Chamados por severidade | `GET /dashboard` (já existe) |
| Preventivas concluídas, não realizadas e atrasadas | `GET /indicadores` → `preventiva` (23.7) |
| Qualidade da análise | leitura da 23.4 (Relatórios → Qualidade da análise) |
| Avaliação média do solicitante | 23.5 |
| Produtividade por técnico | 23.3 (só administrador) |
| Trocas de peça por equipamento | 25.2 |
| Chamados resolvidos com e sem OT, % sem OT, assinaturas pendentes | `GET /indicadores` → `resolvidosSemOtPct` e `assinaturasPendentes` (29.2) |
| Tempo em pausa por motivo | `GET /indicadores` → `esperaPorMotivo` (29.3) |
| Chamados abertos a partir de preventiva Não apto | `GET /indicadores` → `chamadosDePreventiva` (29.6) |
| Equipamentos reincidentes | `GET /relatorios/reincidentes` (23.8) |
| Estoque: abaixo do mínimo, lotes vencendo, consumo, retiradas pendentes, divergência e valor parado | `GET /estoque/alertas` e a leitura de indicadores da 30.8 |
| Orçamentos e custos | Épico K (Epics 28 e 32), quando entrar no `dev` |
| Aderência ao calendário das preventivas | Epic 27, quando entrar no `dev` |

Cada indicador entra quando o épico dele estiver no `dev`. Confira os campos no OpenAPI do staging (`/v3/api-docs`) antes de ligar.

## Consertos que vão junto

- **Cores com opacidade "/NN" no Tailwind.** Os tokens são `var(--token)`, sem canal de opacidade. Por isso classes como `border-danger/40` e `bg-primary/10` não geram CSS. O âmbar ganhou a classe `aviso-alerta`, com `color-mix`. O conserto geral é definir os tokens com `<alpha-value>` (ou com `color-mix`) e trocar os usos. Está anotado em `docs/kb/armadilhas.md` do heem-backend.
- **Tabelas no celular.** O `DataTable` ganhou a prop `mobileCard`, que vira cards abaixo de `sm`. Vale usar em toda lista larga do dashboard.

## Revisão geral do frontend

Sugestão de roteiro para a revisão:

- consistência dos tokens de cor e dos estados vazio, carregando e erro;
- telas em 390 px sem rolagem horizontal;
- textos e plurais;
- acessibilidade (rótulos, foco, contraste);
- código morto e duplicado entre `ReportsPage` e dashboard, que o redesign pode unificar.
