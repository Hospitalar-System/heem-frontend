// Página inicial pronta no HTML: aplica o tema salvo antes do primeiro desenho (sem script inline, por causa da CSP).
// Mesma regra do ThemeProvider: sem escolha salva, escuro. `data-pre` é removido quando o React assume.
/* global window, document, localStorage */
;(function () {
  var modo
  try {
    modo = localStorage.getItem('heem-theme-mode')
  } catch {
    modo = null
  }
  if (modo !== 'light' && modo !== 'auto') modo = 'dark'
  var raiz = document.documentElement
  raiz.classList.add(modo)
  if (modo === 'dark' || (modo === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    raiz.setAttribute('data-pre', 'escuro')
  }
})()
