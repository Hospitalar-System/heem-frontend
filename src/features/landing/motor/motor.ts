/**
 * Motor de animação da landing (porta do protótipo VERON_novo_site_v5, quase literal para não perder a animação).
 * Trabalha direto no DOM que o React já montou: ele só lê posições e troca classes/estilos que o React não controla
 * (`vis`, `on`, a letra de cor do topo, o traço da linha, o deslocamento do varal). Os hooks em ../hooks o ligam ao ciclo
 * de vida dos componentes.
 */

export type Pagina = 'inicio' | 'sobre' | 'privacidade' | 'termos' | 'assunto' | 'entrar' | 'senha'

type Ponto = [number, number]
interface Segmento {
  e: SVGPathElement
  id: string
  len: number
  y0: number
  am: Ponto[]
  pts: DOMPoint[]
  nos: [Element, number][]
}

const NS = 'http://www.w3.org/2000/svg'

export interface Motor {
  /** Recalcula medidas e a linha (após trocar aba, abrir pergunta ou redimensionar). */
  refaz: () => void
  /** Posiciona o varal de recursos de modo que o card com este id fique visível. */
  mostrarNoVaral: (alvo: HTMLElement) => void
  destruir: () => void
}

export interface OpcoesMotor {
  raiz: HTMLElement
  pagina: Pagina
  /** prefers-reduced-motion: sem animação, linha toda traçada. */
  calmo: boolean
}

function curva(p: Ponto[], r: number) {
  let d = `M${p[0][0]} ${p[0][1]}`
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]]
    const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
    const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
    const k = Math.min(r, i === 1 ? l1 : l1 / 2, i === p.length - 2 ? l2 : l2 / 2)
    d += `L${b[0] + ((a[0] - b[0]) / l1) * k} ${b[1] + ((a[1] - b[1]) / l1) * k}Q${b[0]} ${b[1]} ${b[0] + ((c[0] - b[0]) / l2) * k} ${b[1] + ((c[1] - b[1]) / l2) * k}`
  }
  const f = p[p.length - 1]
  return d + `L${f[0]} ${f[1]}`
}

export function iniciarMotor({ raiz, pagina, calmo }: OpcoesMotor): Motor {
  const doc = document.documentElement
  const $ = <T extends Element = HTMLElement>(s: string, de: ParentNode = raiz) => de.querySelector<T>(s)
  const $$ = <T extends Element = HTMLElement>(s: string, de: ParentNode = raiz) => Array.from(de.querySelectorAll<T>(s))
  const main = $('main.pg')
  if (!main) return { refaz() {}, mostrarNoVaral() {}, destruir() {} }
  const svg = $<SVGSVGElement>('.linha', main)
  const nav = $('.nav')
  const suportaTraco = typeof SVGPathElement !== 'undefined' && 'getTotalLength' in SVGPathElement.prototype

  let segs: Segmento[] = []
  let frente = calmo ? 1e9 : 0
  let hb = 0
  let morto = false
  let raf = 0
  const limpezas: (() => void)[] = []
  const escuta = <K extends keyof WindowEventMap>(alvo: Window | Document | Element, tipo: string, fn: (e: never) => void, op?: AddEventListenerOptions) => {
    alvo.addEventListener(tipo, fn as EventListener, op)
    limpezas.push(() => alvo.removeEventListener(tipo, fn as EventListener, op))
    return undefined as unknown as K
  }

  /* ---------- a linha ---------- */
  function refaz() {
    if (!svg || !suportaTraco || morto) return
    const m = main!.getBoundingClientRect()
    const W = doc.clientWidth
    const mob = W < 900
    const inicio = $('.in', main!)
    if (!inicio) return
    const g = inicio.getBoundingClientRect()
    const gut = mob ? g.left / 2 : 44
    const L = g.left - gut
    const R = mob ? L : g.right + Math.min(44, (W - g.right) / 2)
    const caixa = (e: Element) => {
      const r = e.getBoundingClientRect()
      return { l: r.left, r: r.right, t: r.top - m.top, b: r.bottom - m.top, cx: r.left + r.width / 2, cy: r.top - m.top + r.height / 2 }
    }
    const S = (id: string) => caixa(document.getElementById(id)!)
    const furo = (e: Element): Ponto => {
      const c = caixa(e)
      return [c.l, c.cy]
    }
    const reto = (id: string): [string, Ponto[]] => {
      const c = S(id)
      return [id, [[L, c.t], [L, c.b]]]
    }
    const vai = (id: string, e: Element): [string, Ponto[]] => {
      if (mob) return reto(id)
      const c = S(id)
      const y = caixa(e).cy
      return [id, [[L, c.t], [L, y], [R, y], [R, c.b]]]
    }
    const volta = (id: string, e: Element): [string, Ponto[]] => {
      if (mob) return reto(id)
      const c = S(id)
      const y = caixa(e).cy
      return [id, [[R, c.t], [R, y], [L, y], [L, c.b]]]
    }
    const serpente = (id: string, e: Element): [string, Ponto[]] => {
      if (mob) return reto(id)
      const c = S(id)
      const y = caixa(e).cy
      const t = c.t + 44
      return [id, [[R, c.t], [R, t], [L, t], [L, y], [R, y], [R, c.b]]]
    }
    const fim = (id: string): [string, Ponto[]] => {
      const c = S(id)
      const f = furo($('.alvo', document.getElementById(id)!)!)
      return [id, [[L, c.t], [L, f[1]], [f[0] + 4, f[1]]]]
    }

    let P: [string, Ponto[]][] = []
    if (pagina === 'inicio') {
      const h = S('hero')
      const d = caixa($('.mostra')!)
      const gy = caixa($('.gar .pt')!).cy
      const np = S('na-pratica')
      hb = h.b
      P = [
        ['hero', mob ? [[d.l + 4, d.cy], [L, d.cy], [L, h.b]] : [[d.r - 4, d.cy], [R, d.cy], [R, gy], [L, gy], [L, h.b]]],
        vai('produto', $('#produto .fita')!),
        serpente('do-chamado-ao-custo', $('#do-chamado-ao-custo .pt')!),
        mob ? reto('na-pratica') : ['na-pratica', [[R, np.t], [R, np.b]]],
        volta('para-quem', $('.gente .ico')!),
        vai('recursos', $('.varal .eq')!),
        volta('conformidade', $('.chips label')!),
        reto('faq'),
        fim('contato'),
      ]
    } else if (pagina === 'sobre') {
      const h = S('sb-topo')
      hb = h.b
      P = [
        ['sb-topo', mob ? [[W, h.b - 46], [L, h.b - 46], [L, h.b]] : [[W, h.t + 130], [R - 100, h.t + 130], [R - 100, h.b - 64], [L, h.b - 64], [L, h.b]]],
        vai('sb-proposito', $('#sb-proposito .pt')!),
        serpente('sb-produto', $('#sb-produto .pt')!),
        volta('equipe', $('.eqp article')!),
        fim('sb-fim'),
      ]
    } else if (pagina === 'entrar' || pagina === 'senha') {
      const id = pagina === 'entrar' ? 'en-sec' : 'es-sec'
      const h = S(id)
      const sec = document.getElementById(id)!
      const f = furo($('.alvo', sec) ?? $('h2', sec) ?? sec)
      hb = h.b + 400
      P = [[id, mob ? [[0, h.t + 20], [f[0] - 20, h.t + 20], [f[0] - 20, f[1]], [f[0] + 4, f[1]]] : [[0, h.b - 90], [f[0] - 60, h.b - 90], [f[0] - 60, f[1]], [f[0] + 4, f[1]]]]]
    } else {
      const p = pagina === 'termos' ? 'tu' : pagina === 'assunto' ? 'as' : 'pv'
      const h = S(p + '-topo')
      const t = S(p + '-texto')
      hb = h.b
      P = [[p + '-topo', [[W, h.b - 46], [L, h.b - 46], [L, h.b]]], [p + '-texto', [[L, t.t], [L, t.b]]]]
    }

    svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`)
    P.forEach(([id, ptsBrutos], i) => {
      let s = segs[i]
      if (!s) {
        const e = document.createElementNS(NS, 'path')
        svg.append(e)
        s = segs[i] = { e, id, len: 0, y0: 0, am: [], pts: [], nos: [] }
      }
      const pts = ptsBrutos.map((q): Ponto => [q[0] - m.left, q[1]])
      s.e.setAttribute('d', curva(pts, mob ? 22 : 46))
      const n = (s.len = s.e.getTotalLength())
      const N = 140
      let v = 0
      let a = s.e.getPointAtLength(0)
      const am: Ponto[] = [[0, 0]]
      s.y0 = a.y
      s.pts = [a]
      for (let k = 1; k <= N; k++) {
        const b = s.e.getPointAtLength((n * k) / N)
        v += Math.abs(b.y - a.y) + 0.22 * Math.abs(b.x - a.x)
        am.push([v, (n * k) / N])
        s.pts.push(b)
        a = b
      }
      const alt = Math.max(60, pts[pts.length - 1][1] - s.y0)
      const q = alt / v
      s.am = am.map(([x, y]): Ponto => [x * q, y])
      s.e.style.strokeDasharray = n + ' ' + (n + 20)
      s.nos = $$('#' + id + ' .no').map((no): [Element, number] => {
        const c = caixa($('.pt', no)!)
        const x = (mob ? L : c.cx) - m.left
        let best = 1e9
        let at = 0
        s.pts.forEach((p, k) => {
          const dd = Math.hypot(p.x - x, p.y - c.cy)
          if (dd < best) {
            best = dd
            at = k
          }
        })
        return [no, (n * at) / N]
      })
    })
    pinta()
    traca()
  }

  function pinta() {
    segs.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) s.e.style.stroke = getComputedStyle(el).getPropertyValue('--cor')
    })
  }

  function traca() {
    for (const s of segs) {
      const t = calmo ? 1e9 : frente - s.y0
      let l = 0
      if (t >= s.am[s.am.length - 1][0]) l = s.len
      else if (t > 0) {
        let k = 1
        while (s.am[k][0] < t) k++
        const [a, b] = [s.am[k - 1], s.am[k]]
        l = a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0] || 1)
      }
      s.e.style.strokeDashoffset = String(s.len - l)
      s.e.style.visibility = l > 0 ? 'visible' : 'hidden'
      s.nos.forEach(([no, at]) => no.classList.toggle('on', l >= at - 2))
    }
  }

  /* ---------- o topo muda de cor com a seção ---------- */
  let secs: HTMLElement[] = []
  let cor = ''
  const listarSecoes = () => {
    secs = $$('.sec', main).concat($$('footer.sec'))
  }
  function topo() {
    if (!nav) return
    let c = 'G'
    for (const s of secs) if (s.getBoundingClientRect().top <= nav.offsetHeight / 2) c = s.className.match(/\b[GIPDK]\b/)?.[0] ?? c
    if (c !== cor) {
      nav.classList.remove(cor || 'G')
      nav.classList.add((cor = c))
    }
  }

  /* ---------- varal de recursos ---------- */
  const trilho = $('.tri_')
  const varal = $('.varal')
  let px = 0
  let arr: { x: number; p: number } | null = null
  let vx = 0
  let para = false
  let meio = 0
  let ult = 0
  if (varal && trilho) {
    escuta(varal, 'pointerenter', (e: PointerEvent) => {
      if (e.pointerType === 'mouse') para = true
    })
    escuta(varal, 'pointerleave', () => {
      para = false
    })
    escuta(varal, 'pointerdown', (e: PointerEvent) => {
      arr = { x: e.clientX, p: px }
      varal.setPointerCapture?.(e.pointerId)
      vx = 0
    })
    escuta(varal, 'pointermove', (e: PointerEvent) => {
      if (arr) {
        px = arr.p - (e.clientX - arr.x)
        vx = -(e.movementX || 0)
      }
    })
    const solta = () => {
      arr = null
    }
    escuta(varal, 'pointerup', solta)
    escuta(varal, 'pointercancel', solta)
    escuta(varal, 'keydown', (e: KeyboardEvent) => {
      const d = ({ ArrowRight: 330, ArrowLeft: -330 } as Record<string, number>)[e.key]
      if (d) {
        e.preventDefault()
        px += d
      }
    })
  }

  let yTopo = -1
  let tsTopo = 0
  function quadro(ts: number) {
    if (morto) return
    const dt = Math.min(40, ts - ult || 16)
    ult = ts
    const y = window.scrollY
    const alvo = Math.max(y - (main as HTMLElement).offsetTop + window.innerHeight * 0.74, hb)
    const f = frente + (alvo - frente) * (1 - Math.pow(0.0018, dt / 1000))
    if (Math.abs(f - frente) > 0.3) {
      frente = f
      traca()
    }
    if (!arr) {
      if (!para) px += dt * 0.045
      px += vx
      vx *= 0.94
    }
    if (meio && trilho) {
      px = ((px % meio) + meio) % meio
      trilho.style.transform = `translate3d(${-px}px,0,0)`
    }
    // A cor do topo só depende de onde cada seção está: recalcula quando a rolagem mudou (e, por segurança contra
    // mudança de layout sem rolagem, a cada meio segundo), em vez de medir todas as seções a cada quadro.
    if (y !== yTopo || ts - tsTopo > 500) {
      yTopo = y
      tsTopo = ts
      topo()
      toc()
    }
    raf = requestAnimationFrame(quadro)
  }

  /* ---------- cartões que empilham ---------- */
  function empilha() {
    const cs = $$('.carta')
    if (!cs.length || !nav) return
    const mob = window.innerWidth < 900
    const n = nav.offsetHeight
    if (!mob) {
      const x = cs.map((c) => $('.cc', c)!)
      x.forEach((e) => (e.style.minHeight = ''))
      const h = Math.max(...x.map((e) => e.offsetHeight))
      x.forEach((e) => (e.style.minHeight = h + 'px'))
    } else $$('.carta .cc').forEach((e) => (e.style.minHeight = ''))
    cs.forEach((c, i) => {
      const t = n + (mob ? 6 + i * 38 : 14 + i * 46)
      c.style.top = mob ? Math.min(t, window.innerHeight - c.offsetHeight - 10) + 'px' : ''
    })
  }

  /* ---------- o índice (documentos legais e páginas de assunto) acompanha a leitura ---------- */
  const temIndice = pagina === 'termos' || pagina === 'privacidade' || pagina === 'assunto'
  const lidas = temIndice ? $$('.lei section', main) : []
  // Item clicado no índice: fica marcado até a pessoa rolar por conta própria, mesmo que a seção, curta ou no fim da
  // página, não chegue à linha de leitura.
  let escolhida: HTMLElement | null = null
  let chegou = false
  const escolhe = (hash: string) => {
    escolhida = lidas.find((s) => '#' + s.id === hash) ?? null
    chegou = false
  }
  // Posições no documento, medidas quando o layout muda: ao rolar, o índice só faz conta, sem ler a página.
  let lugares: { topo: number; fim: number }[] = []
  let maximo = 0
  let topoFixo = 0
  let fimDoIndice = 0
  function medeIndice() {
    if (!lidas.length) return
    const y = window.scrollY
    lugares = lidas.map((s) => {
      const r = s.getBoundingClientRect()
      return { topo: r.top + y, fim: r.bottom + y }
    })
    maximo = Math.max(0, doc.scrollHeight - window.innerHeight)
    topoFixo = nav?.offsetHeight ?? 0
    fimDoIndice = ($('.ind', main!)?.getBoundingClientRect().bottom ?? 0) + y
  }
  function toc() {
    if (!lugares.length) return
    const altura = window.innerHeight
    const rolagem = window.scrollY
    // No celular o índice fica no começo da página (não acompanha a tela): fora da vista não há o que marcar, e trocar o
    // item só custaria ao processador.
    if (window.innerWidth < 900 && rolagem > fimDoIndice) return
    const sobra = Math.max(0, maximo - rolagem)
    const topos = lugares.map((l) => l.topo - rolagem)
    const base = altura * 0.4
    // As últimas seções não sobem até a linha de leitura: no trecho final ela desce, e cada uma tem a sua vez.
    const falta = Math.max(0, topos[topos.length - 1] - sobra - base + 1)
    const trecho = Math.min(falta, maximo)
    const linha = base + (trecho ? falta * Math.max(0, 1 - sobra / trecho) : falta)
    let at = lidas[0]
    lidas.forEach((s, i) => {
      if (topos[i] < linha) at = s
    })
    if (escolhida) {
      const l = lugares[lidas.indexOf(escolhida)]
      const aVista = l.fim - rolagem > topoFixo && l.topo - rolagem < altura
      if (aVista) chegou = true
      if (aVista || !chegou) at = escolhida
      else escolhida = null
    }
    $$('.ind li', main!).forEach((l) => {
      const a = $('a', l)!
      const on = a.getAttribute('href') === '#' + at.id
      if (on !== l.classList.contains('on')) {
        l.classList.toggle('on', on)
        a.toggleAttribute('aria-current', on)
      }
    })
  }
  if (lidas.length) {
    escuta(main, 'click', ((e: Event) => {
      const a = (e.target as HTMLElement).closest('.ind a')
      if (!a) return
      escolhe(a.getAttribute('href')!)
      toc()
    }) as never)
    const solta = () => {
      escolhida = null
    }
    for (const tipo of ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const) escuta(window, tipo, solta, { passive: true })
    escolhe(window.location.hash)
  }

  /* ---------- revelar ao rolar ---------- */
  let io: IntersectionObserver | null = null
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('vis')
            io!.unobserve(e.target)
          }
        }),
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' },
    )
    $$('[data-r],.carta').forEach((e) => io!.observe(e))
  } else {
    $$('[data-r],.carta').forEach((e) => e.classList.add('vis'))
  }

  /* ---------- medidas ---------- */
  function mede() {
    if (morto) return
    if (pagina === 'inicio' && trilho) {
      meio = (trilho.scrollWidth - 20 + 20) / 2
      empilha()
    }
    refaz()
    medeIndice()
    toc()
  }

  // abas e perguntas mudam a altura da página: a linha precisa ser refeita
  escuta(raiz, 'change', ((e: Event) => {
    if ((e.target as HTMLElement).closest('.abas')) setTimeout(refaz, 30)
  }) as never)
  $$('details', main).forEach((d) => escuta(d, 'toggle', refaz))

  let rt = 0
  let lw = window.innerWidth
  const aoRedimensionar = () => {
    clearTimeout(rt)
    rt = window.setTimeout(() => {
      if (window.innerWidth !== lw) {
        lw = window.innerWidth
        mede()
      } else {
        refaz()
        medeIndice()
        toc()
      }
    }, 120)
  }
  escuta(window, 'resize', aoRedimensionar)
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(aoRedimensionar)
    ro.observe(document.body)
    limpezas.push(() => ro.disconnect())
  }

  const iniciar = () => {
    if (morto) return
    listarSecoes()
    mede()
    if (calmo) {
      traca()
      topo()
      escuta(window, 'scroll', topo, { passive: true })
      escuta(window, 'scroll', toc, { passive: true })
    } else raf = requestAnimationFrame(quadro)
  }
  if (document.fonts?.ready) void document.fonts.ready.then(iniciar)
  else iniciar()

  return {
    refaz,
    mostrarNoVaral(alvo) {
      px = alvo.offsetLeft - window.innerWidth * 0.2
    },
    destruir() {
      morto = true
      cancelAnimationFrame(raf)
      clearTimeout(rt)
      io?.disconnect()
      limpezas.forEach((f) => f())
      svg?.replaceChildren()
      segs = []
    },
  }
}
