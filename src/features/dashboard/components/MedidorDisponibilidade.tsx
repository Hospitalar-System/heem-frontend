import { faixaDe } from './faixas-disponibilidade'

const MARCOS = [0, 25, 50, 75, 100]
const RAIO = 57
const CENTRO = { x: 65, y: 64 }
const ARCO = `M ${CENTRO.x - RAIO} ${CENTRO.y} A ${RAIO} ${RAIO} 0 0 1 ${CENTRO.x + RAIO} ${CENTRO.y}`

/** Ponto do semicírculo: 0% à esquerda, 100% à direita. */
function ponto(percentual: number, raio = RAIO) {
  const angulo = (percentual / 100) * Math.PI
  return { x: CENTRO.x - raio * Math.cos(angulo), y: CENTRO.y - raio * Math.sin(angulo) }
}

/** Medidor em semicírculo com o percentual no centro; a cor do arco e do marcador segue a faixa. */
export function MedidorDisponibilidade({ percentual, texto }: { percentual: number; texto: string }) {
  const p = Math.min(100, Math.max(0, percentual))
  const { cor, estado } = faixaDe(p)
  const rotulo = `Disponibilidade ${texto}: ${estado}`
  const botao = ponto(p)

  return <>
    {/* a palavra ocupa o lugar do valor nos outros cartões, ao lado do medidor */}
    <span aria-hidden="true" className="mt-2 text-[15px] font-semibold leading-6" style={{ color: `color-mix(in srgb, ${cor} 65%, var(--text-primary))` }}>{estado}</span>
    <div role="img" aria-label={rotulo} title={rotulo} data-testid="medidor-disponibilidade" data-estado={estado} className="absolute bottom-[42px] right-3 h-[71px] w-[130px] xl:bottom-[46px]">
    <svg aria-hidden="true" viewBox="0 0 130 71" className="size-full overflow-visible">
      <defs>
        <linearGradient id="medidor-disponibilidade-cor" gradientUnits="userSpaceOnUse" x1={CENTRO.x - RAIO} y1="0" x2={CENTRO.x + RAIO} y2="0">
          <stop offset="0%" style={{ stopColor: `color-mix(in srgb, ${cor} 55%, var(--surface))` }} />
          <stop offset="100%" style={{ stopColor: cor }} />
        </linearGradient>
      </defs>
      <path d={ARCO} fill="none" stroke="var(--surface-hi)" strokeWidth={10} strokeLinecap="round" />
      {p > 0 ? <path d={ARCO} fill="none" stroke="url(#medidor-disponibilidade-cor)" strokeWidth={10} strokeLinecap="round" pathLength={100} strokeDasharray={`${p} 200`} /> : null}
      {MARCOS.map((marco) => {
        const de = ponto(marco, RAIO - 8)
        const ate = ponto(marco, RAIO - 12)
        return <line key={marco} data-marco={marco} x1={de.x} y1={de.y} x2={ate.x} y2={ate.y} stroke="var(--text-muted)" strokeWidth={1.5} strokeLinecap="round" />
      })}
      <circle cx={botao.x} cy={botao.y} r={6.5} fill="#fff" stroke={cor} strokeWidth={3} />
    </svg>
    <span className="absolute inset-x-0 bottom-0 text-center text-[26px] font-semibold leading-7 tracking-tight text-text-primary">{texto}</span>
    </div>
  </>
}
