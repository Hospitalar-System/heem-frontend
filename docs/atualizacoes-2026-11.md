# Atualizações desde o último deploy na Vercel (até 2026-11-28)

Este resumo é para o Leo se situar antes de assumir a landing, a revisão do frontend e o dashboard. O último deploy do web na Vercel foi o #156. Tudo abaixo já está no `develop`, mas ainda não foi publicado.

## Como o trabalho está organizado

- **Pessoas.** O Zé da Manga faz o backend. O Gilney faz as telas, no web e no app. A Gislene revisa o visual. O Geraldo coordena, faz os merges e publica o app. O Pedro testa cada bloco no fim.
- **Um PR por épico.** Os testes completos e a revisão da Gislene acontecem no fim do épico, numa rodada só. O que ela aponta volta num PR de ajustes.
- **Portão do web:** lint, `tsc -b`, `vitest --maxWorkers=2` e `build`.
- **Staging:** o backend roda no Render, que dorme depois de 15 minutos parado e leva cerca de 3 minutos para acordar. Um robô no cron-job.org chama `/actuator/health` a cada 10 minutos para manter o backend acordado.
- **Dados de demonstração:** o cliente "Hospital Demonstracao" foi populado com o prefixo `DEMO-`: 8 equipamentos, chamados de todos os tipos, preventivas, estoque completo e um equipamento Obsoleto. O script de limpeza está em `backend/perf/seed`, no heem-backend.
- **Rodar o web local contra o staging:** porta 5173 (o CORS libera só essa). Variáveis:
  - `VITE_API_BASE_URL=https://heem-backend.onrender.com/api/v1`
  - `VITE_AUTH_PROVIDER=supabase`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY` (a chave pública, a mesma do `eas.json` do app)

## O que entrou no web (PRs no develop)

| PR | O quê |
|---|---|
| #156 | Tipo do chamado e peça trocada (Epic 25) |
| #157 | Tela Finalizar com assinatura e comprovante do chamado (Epic 22) |
| #158 | Evidências de gestão: finalidade da OT, baixa estruturada, origem do intervalo da preventiva |
| #159 | Origem obrigatória do estado "Em manutenção" (23.1) |
| #160 | Janela da qualidade da análise em Configurações (23.2) |
| #161 | Relatórios de produtividade e do parque numa data, e a qualidade da análise (23.3, 23.4, 24.3 e 24.4) |
| #162 | Correção de um teste intermitente (CategoriesPage) |
| #163 | Transferir equipamento com tipo do motivo (remanejamento, empréstimo ou devolução) e aba Movimentações (24.1, 24.2 e 24.5) |
| #164 | Rótulo "Pausado" no chamado |
| #165 | Visita não realizada (23.7), avaliação do solicitante (23.5) e indicadores de resolvidos com e sem OT (29.2) |
| #166 | Estado Obsoleto com laudo obrigatório (23.6) e selo de reincidência com regra configurável (23.8) |
| #167 | Chamados pausados e linha do tempo (29.5), chamado sugerido na preventiva Não apto (29.6) e espera por motivo (29.3); Configurações virou "Regras do cliente" |
| #168 | Ajustes da Gislene no bloco dos Epics 23 e 29 |
| #169 | Estoque completo (Epic 30): itens, locais, entradas, transferências, retiradas e devoluções, baixa, alertas, contagem e relatório |
| #170 | Ajustes da Gislene no estoque |
| #171 | Mostrar e ocultar senha (componente `PasswordInput`) |
| #172 | Etiqueta como linha no card de dados (a aba Etiquetas saiu) e "Trocada por" nas peças |

## Componentes e padrões novos para reaproveitar

- **`DataTable`** ganhou a prop `mobileCard`: abaixo de `sm`, a tabela vira cards empilhados.
- **`PasswordInput`:** ícone de olho com `aria-label`; a senha volta a ficar oculta ao enviar o formulário.
- **`aviso-alerta`:** classe para o âmbar com opacidade, feita com `color-mix`.
- **Opacidade "/NN" no Tailwind:** classes como `danger/NN` e `primary/NN` ainda não geram CSS. Ver a seção de consertos no guia do dashboard.

## O que entrou no backend e no app (para contexto)

- **Backend:** Epics 22 a 25, 23 completo, 24, Evidências, 29 (chamado com fluxo próprio), 26.1 (sinais por equipamento) e 30 (estoque). Migrations até a V95.
- **App:** as mesmas telas, entregues por OTA no canal preview. As variáveis de ambiente ficam no ambiente "preview" do EAS.

## O que vem a seguir na fila

1. Epic 33: central de notificações. O sininho do web ganha uso real, com os avisos do sistema.
2. Épico K: custos, com orçamento externo e de peça, aquisição e depreciação, lançamentos, nota fiscal de entrada e indicadores de custo.
3. Epic 27: calendário das preventivas.
4. Epic 31: dashboard, agora com o Leo.
5. Epic 26: previsão de falhas, no fim da fila, quando o histórico da HW chegar.
