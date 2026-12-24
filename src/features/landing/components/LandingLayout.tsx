import { useMemo, useRef, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { useMotor } from '../hooks/useMotor'
import { ContextoLandingCtx } from '../contexto'
import type { Agendar, SecaoOrigem } from '../content/origem'
import type { Interesse } from '../content/vitrine'
import type { Pagina } from '../motor/motor'
import { DialogoAgendar } from './DialogoAgendar'
import { Rodape } from './Rodape'
import { Topo } from './Topo'
import '../landing-v5.css'
import '../landing-acesso.css'

interface LandingLayoutProps {
  pagina: Pagina
  /** Substitui o comportamento padrão (abrir o formulário "Agendar demonstração"); usado em testes. */
  onAgendar?: Agendar
  /** Telas de acesso não têm rodapé (como no protótipo). */
  semRodape?: boolean
}

/**
 * Moldura de todas as páginas públicas (inicial, Sobre nós, Privacidade, Termos): topo, conteúdo com a linha que se
 * traça, rodapé e o diálogo de contato. O visual é o do protótipo VERON_novo_site_v5, isolado em `.lpv5`.
 */
export function LandingLayout({ pagina, onAgendar, semRodape, children }: PropsWithChildren<LandingLayoutProps>) {
  const raiz = useRef<HTMLDivElement>(null)
  const motor = useMotor(raiz, pagina)
  const [dialogo, setDialogo] = useState<{ interesse?: Interesse; secao?: SecaoOrigem } | null>(null)
  const agendar = useMemo<Agendar>(() => onAgendar ?? ((interesse, secao) => setDialogo({ interesse, secao })), [onAgendar])

  return (
    <ContextoLandingCtx.Provider value={{ base: pagina === 'inicio' ? '' : '/', agendar, motor }}>
      <div ref={raiz} className="lpv5 js" data-pagina={pagina}>
        <a href="#conteudo" className="sr pular">Ir para o conteúdo</a>
        <Topo onAgendar={agendar} />
        <main className="pg" id="conteudo" tabIndex={-1}>
          <svg className="linha" aria-hidden="true" />
          {children}
        </main>
        {!semRodape && <Rodape />}
        {dialogo && <DialogoAgendar interesse={dialogo.interesse} secao={dialogo.secao} onFechar={() => setDialogo(null)} />}
      </div>
    </ContextoLandingCtx.Provider>
  )
}
