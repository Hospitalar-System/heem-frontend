# Desempenho da landing (Story 48.10)

Medição em build de produção (`vite preview`), Chromium com celular 390 x 844, rede simulada de 1,6 Mbps com 150 ms de latência (4G lento) e CPU 4 vezes mais lenta, tema escuro, mediana de 5 execuções.

| | Antes (develop d077c3d) | Depois (Epic 48) |
| --- | --- | --- |
| LCP | 3,9 s | 4,2 s |
| CLS | 0,002 | 0,001 a 0,004 |
| Transferido na carga inicial | 172 KB | 174 KB |

## O que está em ordem

- Imagens abaixo da dobra com `loading="lazy"`, `decoding="async"` e largura e altura fixas (teste em `NaPratica.test.tsx`); as capturas do painel web são WebP de 14 a 27 KB.
- Fontes self-hosted em subconjunto latino (`@fontsource/*/latin-*`), sem terceiros.
- Sem deslocamento de layout visível (CLS abaixo de 0,01).

## O que não chegou a 2,5 s

O LCP continua acima da meta de 2,5 s nesta rede simulada, antes e depois do Epic 48. A linha do tempo mostra por quê:

1. O código de entrada do aplicativo (`index-*.js`, 820 KB, 250 KB comprimido) só termina de chegar em torno de 1,7 s e é compartilhado com o painel inteiro.
2. Só depois o roteador pede o trecho da landing (`LandingPage-*.js`, 21 KB comprimido), seus ícones e o CSS, e as fontes.
3. Com a CPU lenta, a primeira pintura do hero só acontece depois disso.

Testado e descartado, sem ganho medido: pré-carregar as fontes Inter 400 e 700 no `index.html` e encurtar a animação de entrada do título. O acréscimo de 0,3 s do Epic 48 vem do trecho da landing, maior com as novas seções.

## Próximo passo sugerido (fora do escopo da landing)

Tirar a landing da entrada do aplicativo: uma entrada própria (ou divisão de pacotes por rota pública) para que a primeira visita à `/` não baixe o painel. É a única alavanca que mexe nos itens 1 e 2.

## Story 48.11: landing fora da entrada do aplicativo

Mesmo método (build de produção, celular 390 x 844, 1,6 Mbps com 150 ms de latência, CPU 4 vezes mais lenta, mediana de 5 execuções), antes e depois da mudança, sobre a mesma base (develop com o Epic 48).

| Rota `/` | Antes | Depois |
| --- | --- | --- |
| LCP | 4,2 s | 3,7 s |
| FCP | 2,1 s | 1,6 s |
| Código de entrada (comprimido) | 244 KB | 157 KB |
| Transferido até 3,5 s | 461 KB | 424 KB |
| CLS | 0,002 | 0,002 |
| Requisições até 3,5 s | 22 | 33 (11 a mais, depois da primeira pintura) |

O LCP continua acima de 2,5 s; não há promessa de meta aqui. O ganho vem de três cortes na entrada:

1. Os dados de exemplo do modo demonstração (`demo-api` e afins, 150 KB) viraram um chunk carregado só quando o modo demonstração está ligado; em produção não baixam.
2. A página de login (zod e react-hook-form) virou lazy.
3. O formulário "Agendar demonstração" (mesmas bibliotecas) virou lazy e é baixado no tempo ocioso depois da primeira tela, junto com a tela de login. Essas são as 11 requisições a mais: acontecem depois da primeira pintura, para o clique seguinte do visitante não esperar.

O que sobra na entrada é o essencial: react-dom, roteador, axios (restauração da sessão), react-query e sonner. Reduzir mais exigiria uma entrada separada para as rotas públicas, o que tira react-query, axios e sonner da landing, mas duplica a inicialização do app; fica como opção se o ganho acima não bastar.
