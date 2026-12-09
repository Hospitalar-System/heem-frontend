import { useCallback, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { recursos, type Recurso } from '../content/textos'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { Reveal } from './Reveal'

/** Velocidade da rolagem automática, em pixels por segundo. */
const VELOCIDADE_AUTO = 28
/** Atrito da inércia depois de soltar o arraste (por segundo). */
const ATRITO = 3.2

function CartaoRecurso({ recurso }: { recurso: Recurso }) {
  return (
    <article className="flex h-full w-[min(300px,80vw)] shrink-0 select-none flex-col gap-3 rounded-[28px] bg-surface px-8 pb-10 pt-9 transition hover:bg-[var(--surface-hi)] motion-reduce:transition-none">
      <div aria-hidden="true" className="mb-[22px] grid size-[52px] place-items-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
        <recurso.icone className="size-[26px]" strokeWidth={1.8} />
      </div>
      <h3 className="text-[22px] font-semibold leading-tight tracking-tight">{recurso.titulo}</h3>
      <p className="text-base text-text-secondary">{recurso.texto}</p>
    </article>
  )
}

/**
 * Faixa de cartões que anda devagar sozinha, em laço. O visitante arrasta (mouse ou toque),
 * usa o gesto horizontal do trackpad ou as setas do teclado para acelerar. Com movimento
 * reduzido, vira uma faixa comum com rolagem horizontal, sem animação.
 */
function CarrosselRecursos() {
  const reduzido = usePrefersReducedMotion()
  const janela = useRef<HTMLDivElement>(null)
  const faixa = useRef<HTMLUListElement>(null)
  const estado = useRef({ x: 0, velocidade: 0, arrastando: false, pausado: false, ultimoX: 0, ultimoT: 0 })

  const aplicar = useCallback(() => {
    const el = faixa.current
    if (!el) return
    const metade = el.scrollWidth / 2
    if (metade <= 0) return
    const s = estado.current
    s.x = ((s.x % metade) + metade) % metade
    el.style.transform = `translate3d(${-s.x}px,0,0)`
  }, [])

  useEffect(() => {
    if (reduzido) return
    let quadro = 0
    let atraso: ReturnType<typeof setTimeout> | undefined
    let dentro = false
    let anterior = performance.now()
    const agendar = () => {
      // Se o ambiente chamar o quadro de forma síncrona (testes), adia para não recursar sem fim.
      if (dentro) atraso = setTimeout(() => (quadro = requestAnimationFrame(passo)), 16)
      else quadro = requestAnimationFrame(passo)
    }
    const passo = (agora: number) => {
      dentro = true
      const dt = Math.min((agora - anterior) / 1000, 0.05)
      anterior = agora
      const s = estado.current
      if (!s.arrastando) {
        s.x += s.velocidade * dt
        s.velocidade -= s.velocidade * Math.min(1, ATRITO * dt)
        if (Math.abs(s.velocidade) < 1) s.velocidade = 0
        if (!s.pausado && s.velocidade === 0) s.x += VELOCIDADE_AUTO * dt
        aplicar()
      }
      agendar()
      dentro = false
    }
    quadro = requestAnimationFrame(passo)
    return () => {
      cancelAnimationFrame(quadro)
      if (atraso) clearTimeout(atraso)
    }
  }, [reduzido, aplicar])

  useEffect(() => {
    const el = janela.current
    if (!el || reduzido) return
    const aoRolar = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      estado.current.x += e.deltaX
      aplicar()
    }
    el.addEventListener('wheel', aoRolar, { passive: false })
    return () => el.removeEventListener('wheel', aoRolar)
  }, [reduzido, aplicar])

  if (reduzido) {
    return (
      <div className="mt-16 overflow-x-auto pb-4" tabIndex={0} role="group" aria-label="Recursos do Veron">
        <ul className="flex w-max gap-5 text-left">
          {recursos.map((recurso) => (
            <li key={recurso.titulo} className="flex">
              <CartaoRecurso recurso={recurso} />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  const aoPressionar = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const s = estado.current
    s.arrastando = true
    s.velocidade = 0
    s.ultimoX = e.clientX
    s.ultimoT = performance.now()
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const aoMover = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = estado.current
    if (!s.arrastando) return
    const agora = performance.now()
    const dx = s.ultimoX - e.clientX
    const dt = Math.max((agora - s.ultimoT) / 1000, 0.001)
    s.x += dx
    s.velocidade = Math.max(-2500, Math.min(2500, dx / dt))
    s.ultimoX = e.clientX
    s.ultimoT = agora
    aplicar()
  }
  const aoSoltar = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = estado.current
    if (!s.arrastando) return
    s.arrastando = false
    if (performance.now() - s.ultimoT > 80) s.velocidade = 0
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }
  const aoTeclar = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') estado.current.velocidade += 700
    else if (e.key === 'ArrowLeft') estado.current.velocidade -= 700
    else return
    e.preventDefault()
  }

  return (
    <div
      ref={janela}
      role="group"
      aria-roledescription="carrossel"
      aria-label="Recursos do Veron"
      tabIndex={0}
      onPointerDown={aoPressionar}
      onPointerMove={aoMover}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
      onKeyDown={aoTeclar}
      onFocus={() => {
        estado.current.pausado = true
      }}
      onBlur={() => {
        estado.current.pausado = false
      }}
      className="mt-16 cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]"
    >
      <ul ref={faixa} className="flex w-max gap-5 text-left will-change-transform">
        {recursos.map((recurso) => (
          <li key={recurso.titulo} className="flex">
            <CartaoRecurso recurso={recurso} />
          </li>
        ))}
        {recursos.map((recurso) => (
          <li key={`copia-${recurso.titulo}`} className="flex" aria-hidden="true">
            <CartaoRecurso recurso={recurso} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Recursos() {
  return (
    <section id="recursos" aria-labelledby="recursos-titulo" className="mx-auto w-[min(1120px,100%-32px)] py-24 text-center md:py-[120px]">
      <Reveal>
        <span className="mb-4 block text-sm font-semibold text-[var(--primary-text)]">Recursos</span>
        <h2 id="recursos-titulo" className="text-[clamp(30px,4.6vw,52px)] font-semibold leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
          Tudo o que a rotina precisa.{' '}
          <br className="max-sm:hidden" />
          Nada além disso.
        </h2>
      </Reveal>
      <CarrosselRecursos />
    </section>
  )
}
