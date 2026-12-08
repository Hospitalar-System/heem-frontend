import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const MARGEM = 8

/**
 * Ícone com explicação (padrão pedido pelo Pedro): o texto aparece no hover, no foco do teclado e no toque, e é também
 * o nome acessível. A cor nunca carrega a informação sozinha: o texto diz tudo.
 */
export function IconTooltip({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const ref = useRef<HTMLSpanElement>(null)
  const dica = useRef<HTMLSpanElement>(null)

  // A dica vai para o body, em posição fixa: tabela ou cartão com overflow não a cortam, e perto da borda ela abre para dentro da tela.
  useLayoutEffect(() => {
    if (!open || !ref.current || !dica.current) return
    const alvo = ref.current.getBoundingClientRect()
    const { offsetWidth: largura, offsetHeight: altura } = dica.current
    const maximo = document.documentElement.clientWidth - largura - MARGEM
    const acima = alvo.top - altura - 6
    dica.current.style.left = `${Math.max(MARGEM, Math.min(alvo.left + alvo.width / 2 - largura / 2, maximo))}px`
    dica.current.style.top = `${acima >= MARGEM ? acima : alvo.bottom + 6}px`
  }, [open, label])

  // Rolar deixaria a dica fora do lugar.
  useEffect(() => {
    if (!open) return
    const fechar = () => setOpen(false)
    window.addEventListener('scroll', fechar, true)
    window.addEventListener('resize', fechar)
    return () => { window.removeEventListener('scroll', fechar, true); window.removeEventListener('resize', fechar) }
  }, [open])

  // No toque, fecha ao tocar fora.
  useEffect(() => {
    if (!open) return
    const fechar = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', fechar)
    return () => document.removeEventListener('pointerdown', fechar)
  }, [open])

  return <span ref={ref} className={`relative inline-flex ${className}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button
      type="button"
      aria-label={label}
      aria-describedby={open ? id : undefined}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={(event) => { event.stopPropagation(); setOpen(true) }}
      onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false) }}
      className="inline-grid min-h-6 min-w-6 place-items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </button>
    {open ? createPortal(<span ref={dica} id={id} role="tooltip" className="pointer-events-none fixed left-0 top-0 z-[100] w-max max-w-[min(16rem,calc(100vw-16px))] whitespace-normal rounded-md border border-border bg-surface px-2.5 py-1.5 text-left text-[11px] font-medium leading-4 text-text-primary shadow-lg">{label}</span>, document.body) : null}
  </span>
}
