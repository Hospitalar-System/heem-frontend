# Sidebar recolhível do painel

Este guia registra a implementação de recolhimento da navegação lateral e a transferência dos dados da conta para o cabeçalho, conforme o PR #175 (planejamento no PR #174).

## Por que

A sidebar atual ocupa 248 px permanentemente no desktop. Permitir que seja recolhida libera espaço para tabelas e painéis operacionais, sem retirar a navegação. A referência enviada mostra a sidebar em largura reduzida, ícones centralizados e tooltips com o nome dos itens.

## Regras

- **O menu continua completo.** Recolher a sidebar muda apenas a apresentação; itens, destinos e visibilidade por papel permanecem os mesmos.
- **Ícones não ficam sem contexto.** No modo recolhido, cada item exibe seu título em tooltip ao passar o mouse ou ao receber foco por teclado, além de conservar seu nome acessível.
- **Preferência persistente.** Guardar o estado recolhido/expandido em `localStorage`, para mantê-lo entre rotas e recargas. Usar somente um booleano de preferência visual, sem dados pessoais; se o armazenamento falhar, iniciar expandido e manter o controle funcional em memória.
- **Mobile permanece como está.** O drawer abre expandido, com rótulos visíveis; não terá controle de recolhimento.
- **Tokens e acessibilidade atuais.** Usar cores semânticas do sistema, manter foco visível e estado ativo; respeitar `prefers-reduced-motion`.

## O menu tem hoje

`src/features/dashboard/components/DashboardSidebar.tsx` renderiza a marca e os grupos de navegação filtrados por papel. A largura expandida é 248 px. A conta do usuário e a ação de saída ficam no menu do cabeçalho, compartilhado pelos dois shells:

- `src/features/dashboard/components/DashboardUserMenu.tsx`;
- `src/features/dashboard/pages/DashboardPage.tsx`;
- `src/components/layout/AdminPageShell.tsx`.

A sidebar aparece em dois shells:

- `src/features/dashboard/pages/DashboardPage.tsx`, que possui layout próprio;
- `src/components/layout/AdminPageShell.tsx`, compartilhado pelas demais páginas administrativas.

Os dois shells também montam o drawer móvel em telas menores. A preferência deve ser compartilhada entre eles para não voltar ao estado expandido ao navegar entre páginas.

## Proposta de comportamento

### Desktop

1. Expandida: manter os 248 px atuais.
2. Recolhida: usar cerca de 72 px, mantendo o símbolo da marca e centralizando os ícones.
3. Colocar o controle de recolher/expandir no rodapé fixo da sidebar, fora da área rolável dos itens. O controle deve nomear a ação seguinte — “Recolher menu lateral” ou “Expandir menu lateral” — e expor o estado com `aria-expanded`.
4. Ocultar visualmente os títulos dos grupos e rótulos dos links, mantendo o item ativo. A sidebar não exibe mais avatar, nome, cargo ou saída.
5. Tooltips aparecem apenas recolhida, tanto em hover quanto em foco de teclado. Usar tooltip visual acessível, ligado ao controle por `aria-describedby`; o atributo `title` sozinho não atende à referência.
6. Transicionar largura e alinhamento de forma curta, sem deslocar ou sobrepor o conteúdo. Desativar a transição de movimento se o sistema pedir movimento reduzido.
7. No cabeçalho, o avatar abre o menu da conta com nome, e-mail quando disponível, cargo e ação “Sair da conta”.

### Mobile

Manter o drawer existente expandido, com todos os rótulos visíveis e fechamento ao navegar ou acionar o botão de fechar. Não mostrar o novo controle de recolhimento no drawer.

## Implementação prevista

- Adicionar o estado e o controle em `DashboardSidebar`.
- Compartilhar e persistir a preferência, provavelmente por hook em `src/features/dashboard/hooks/`, para que Dashboard e `AdminPageShell` usem o mesmo valor.
- Ajustar a largura dos contêineres nos dois shells sem alterar o comportamento do conteúdo.
- Atualizar testes da sidebar e de seus shells para cobrir alternância, persistência, tooltips com mouse e teclado, RBAC, tema e drawer móvel.
- Atualizar a documentação responsiva de `docs/experience.md` e `docs/specs/spec-F5.1-dashboard.md`.

## Fora de escopo

- Alterar ordem, rótulos, ícones, destinos ou regras de acesso dos itens.
- Alterar o fluxo de autenticação/logout ou criar telas de perfil e atalhos ainda não disponíveis.
- Redesenhar o drawer móvel, adicionar favoritos ou criar submenus.

## Revisão antes do merge

- Conferir visualmente a sidebar expandida e recolhida em tema claro e escuro, no Dashboard e em uma página que use `AdminPageShell`.
- Conferir drawer móvel, navegação por Tab, foco, tooltip dos itens longos e persistência após navegar/recarregar.
- Rodar testes direcionados e build.

## Critérios de aceite

- [x] O controle alterna entre 248 px e 72 px em desktop, sem sobreposição e com espaço principal ajustado.
- [x] A preferência persiste entre as duas estruturas de página e após recarga.
- [x] Todos os itens recolhidos têm tooltip visível em hover e foco, sem perder nome acessível.
- [x] Item ativo e RBAC continuam corretos; dados do perfil e saída ficam no menu do cabeçalho.
- [x] O drawer móvel permanece expandido, legível e com o comportamento atual.
- [x] Tema claro/escuro usa tokens semânticos e movimento reduzido desativa a transição.
- [x] ESLint dos arquivos alterados e build de produção passaram.
