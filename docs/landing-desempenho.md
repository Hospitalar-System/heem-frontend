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
