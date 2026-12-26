# Animações da landing (v5)

Tudo o que se move está em `motor/motor.ts` (porte fiel do protótipo VERON_novo_site_v5) e é ligado por `hooks/useMotor.ts`.

- **Revelar ao rolar:** elementos `[data-r]` e `.carta` ganham a classe `vis` ao entrar na tela (IntersectionObserver, limiar 0,14). Sem IntersectionObserver, tudo já nasce visível.
- **Linha do gráfico:** `svg.linha` em `main.pg` é desenhada conforme a rolagem; a cor da navegação segue a seção.
- **Cartões empilhados (`.carta`) e carrossel (`.varal`):** posição calculada no laço de animação; o carrossel arrasta e avança sozinho.
- **Movimento reduzido:** com `prefers-reduced-motion`, o motor traça a linha inteira de uma vez, não roda o laço de animação e o CSS corta transições.
- **Abas, perguntas e tema escuro** são só CSS (`radio`, `details`, `:has(#tema:checked)`).

O CSS fica em `landing-v5.css`, todo escopado em `.lpv5`.
