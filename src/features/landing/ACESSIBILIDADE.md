# Acessibilidade da landing (v5)

- Link "Pular para o conteúdo" no início; `main#conteudo`.
- Cada seção tem `aria-labelledby` apontando para o próprio título; um único `h1` por página.
- Abas (conformidade, perfis, recursos) são `radio` + `label`, operáveis por teclado sem JavaScript.
- Perguntas frequentes em `<details name="faq">`, com marcação `FAQPage` gerada de `content/faq.ts` (teste garante que não divergem).
- Contato é um `<dialog>` nativo (`showModal`: foco contido, Esc fecha, fundo inerte), com foco no primeiro campo e retorno ao botão de origem. Esc e botão Fechar ficam bloqueados durante o envio.
- Selects e checkbox do formulário são componentes próprios com ARIA (`combobox`/`listbox`, checkbox do sistema); o telefone usa máscara visual.
- Contraste: `__tests__/Contraste.test.ts` lê as superfícies do CSS e exige 4,5:1 (o texto secundário da superfície verde escura foi clareado de #D9EEE5 para #F0F9F5 para chegar a 4,58:1).
- Movimento reduzido respeitado (ver ANIMACOES.md).
