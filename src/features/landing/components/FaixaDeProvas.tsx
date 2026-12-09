import { provas } from '../content/provas'

/** Story 48.2: faixa curta de provas verdadeiras abaixo do seletor do hero; 2x2 no celular. */
export function FaixaDeProvas() {
  return (
    <ul aria-label="O que o Veron garante" className="landing-hin mx-auto mt-10 grid max-w-[880px] grid-cols-2 gap-x-4 gap-y-5 text-left sm:grid-cols-4" style={{ animationDelay: '500ms' }}>
      {provas.map((prova) => (
        <li key={prova.titulo} className="flex items-start gap-3">
          <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)]">
            <prova.icone className="size-5" strokeWidth={1.9} />
          </span>
          <span className="min-w-0 text-[13.5px] leading-snug text-text-secondary">
            <b className="block text-[14.5px] font-semibold text-text-primary">{prova.titulo}</b>
            {prova.texto}
          </span>
        </li>
      ))}
    </ul>
  )
}
