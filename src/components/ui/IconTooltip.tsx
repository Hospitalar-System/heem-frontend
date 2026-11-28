import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/**
 * Ícone com explicação (padrão pedido pelo Pedro): o texto aparece no hover, no foco do teclado e no toque, e é também
 * o nome acessível. A cor nunca carrega a informação sozinha: o texto diz tudo.
 */
export function IconTooltip({ label, children, className = '', align = 'center' }: { label: string; children: ReactNode; className?: string; align?: 'center' | 'end' }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const ref = useRef<HTMLSpanElement>(null)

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
    {open ? <span id={id} role="tooltip" className={`pointer-events-none absolute bottom-[calc(100%+6px)] z-50 w-max max-w-[16rem] whitespace-normal rounded-md border border-border bg-surface px-2.5 py-1.5 text-left text-[11px] font-medium leading-4 text-text-primary shadow-lg ${align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>{label}</span> : null}
  </span>
}
