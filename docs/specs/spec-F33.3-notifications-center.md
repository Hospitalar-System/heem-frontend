# F33.3 — Central de notificações

## Objetivo

Permitir que o usuário autenticado consulte suas notificações em uma página própria, acessível pelo menu da conta e pelo sino do painel.

## Contrato disponível

- `GET /api/v1/notificacoes?pagina={pagina}&tamanho={tamanho}` retorna notificações do usuário autenticado, ordenadas da mais recente para a mais antiga.
- `GET /api/v1/notificacoes/contagem` informa a quantidade de notificações não lidas.
- `POST /api/v1/notificacoes/{id}/lida` marca uma notificação como lida.
- `POST /api/v1/notificacoes/lidas` marca todas como lidas.
- Não há contrato disponível para apagar notificações ou marcá-las novamente como não lidas; a interface não apresenta essas ações.

## Comportamento

- Rota autenticada `/notifications`, acessível pelo item “Notificações” no menu do usuário.
- Exibir lista em ordem recente, título, texto, tipo, data e estado lido/não lido.
- Filtros por Todas, Não lidas, Lidas e tipo; filtros de estado e tipo são refletidos na query string.
- Ações disponíveis: marcar uma notificação não lida como lida, abrir o alvo suportado pelo roteamento web e marcar todas como lidas.
- Carregar notificações anteriores sob demanda, mantendo os filtros aplicados aos itens já carregados.
- Estados acessíveis de loading, erro com retry, lista vazia e lista sem resultados para o filtro.
- Tema e cores seguem os tokens semânticos do Design System HEMM.

## Referência visual

O exemplo Startahub orienta a composição dos filtros e das linhas. A central HEMM usa seus próprios tokens, rotas, tipos de notificação e operações REST disponíveis.
