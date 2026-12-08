import { faixaDe } from './faixas-disponibilidade'

const MARCOS = [0, 25, 50, 75, 100]
const RAIO = 64
const CENTRO = { x: 78, y: 84 }
/** Rótulos legíveis nos marcos: 25, 50 e 75 por fora do arco; 100 abaixo da ponta direita. */
const ROTULOS = [
  { marco: 25, x: CENTRO.x - 59, y: CENTRO.y - 45, ancora: 'end' },
  { marco: 50, x: CENTRO.x, y: CENTRO.y - 74, ancora: 'middle' },
  { marco: 75, x: CENTRO.x + 59, y: CENTRO.y - 45, ancora: 'start' },
  { marco: 100, x: CENTRO.x + RAIO, y: CENTRO.y + 15, ancora: 'middle' },
] as const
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
  const corDaPalavra = `color-mix(in srgb, ${cor} 65%, var(--text-primary))`

  return <>
    {/* a palavra ocupa o lugar do valor nos outros cartões, ao lado do medidor */}
    <span aria-hidden="true" data-testid="estado-disponibilidade" className="mt-2 w-fit text-[15px] font-semibold leading-6 xl:max-[1439px]:hidden" style={{ color: corDaPalavra }}>{estado}</span>
    <div role="img" aria-label={rotulo} title={rotulo} data-testid="medidor-disponibilidade" data-estado={estado} className="absolute bottom-[44px] right-3 h-[91px] w-[140px] xl:bottom-[48px] xl:h-[101px] xl:w-[156px] xl:max-[1439px]:right-2 xl:max-[1439px]:h-[97px] xl:max-[1439px]:w-[150px]">
    <svg aria-hidden="true" viewBox="0 0 156 101" className="size-full overflow-visible">
      <defs>
        <linearGradient id="medidor-disponibilidade-cor" gradientUnits="userSpaceOnUse" x1={CENTRO.x - RAIO} y1="0" x2={CENTRO.x + RAIO} y2="0">
          <stop offset="0%" style={{ stopColor: `color-mix(in srgb, ${cor} 55%, var(--surface))` }} />
          <stop offset="100%" style={{ stopColor: cor }} />
        </linearGradient>
      </defs>
      <path d={ARCO} fill="none" stroke="var(--surface-hi)" strokeWidth={11} strokeLinecap="round" />
      {p > 0 ? <path d={ARCO} fill="none" stroke="url(#medidor-disponibilidade-cor)" strokeWidth={11} strokeLinecap="round" pathLength={100} strokeDasharray={`${p} 200`} /> : null}
      {MARCOS.map((marco) => {
        const de = ponto(marco, RAIO - 9)
        const ate = ponto(marco, RAIO - 13)
        return <line key={marco} data-marco={marco} x1={de.x} y1={de.y} x2={ate.x} y2={ate.y} stroke="var(--text-muted)" strokeWidth={1.5} strokeLinecap="round" />
      })}
      {ROTULOS.map(({ marco, x, y, ancora }) => <text key={marco} x={x} y={y} textAnchor={ancora} fontSize={10.5} fontWeight={500} fill="var(--text-secondary)">{marco}%</text>)}
      <circle cx={botao.x} cy={botao.y} r={7} fill="#fff" stroke={cor} strokeWidth={3} />
    </svg>
    <span className="absolute inset-x-0 bottom-[13px] text-center text-[26px] font-semibold leading-7 tracking-tight text-text-primary xl:bottom-[15px] xl:text-[28px] xl:max-[1439px]:bottom-[25px]">{texto}</span>
    {/* entre 1280 e 1439 px o cartão é estreito: a palavra vai para dentro do arco, sob o número */}
    <span aria-hidden="true" className="absolute inset-x-0 bottom-[12px] hidden text-center text-xs font-semibold leading-4 xl:max-[1439px]:block" style={{ color: corDaPalavra }}>{estado}</span>
    </div>
  </>
}
