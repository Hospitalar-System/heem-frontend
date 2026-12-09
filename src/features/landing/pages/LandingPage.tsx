import { lazy, Suspense, useEffect, useState } from 'react'
import { ChamadaFinal } from '../components/ChamadaFinal'
import { DoChamadoAoCusto } from '../components/DoChamadoAoCusto'
import { HeroProduto } from '../components/HeroProduto'
import { LandingLayout } from '../components/LandingLayout'
import { NaPratica } from '../components/NaPratica'
import { Normas } from '../components/Normas'
import { ParaQuem } from '../components/ParaQuem'
import { PerguntasFrequentes } from '../components/PerguntasFrequentes'
import { Recursos } from '../components/Recursos'
import { DESCRICAO_SEO, NOME_PRODUTO, TAGLINE } from '../brand'
import type { Agendar, SecaoOrigem } from '../content/origem'
import type { Interesse } from '../content/vitrine'
import { useDocumentHead } from '../useDocumentHead'

interface LandingPageProps {
  /** Substitui o comportamento padrão (abrir o formulário "Agendar demonstração"); usado em testes. */
  onAgendar?: Agendar
}

// O formulário (zod e react-hook-form) só é baixado depois da primeira tela, no tempo ocioso, ou ao abrir o pedido.
const carregarDialogo = () => import('../components/DialogoAgendar')
const DialogoAgendar = lazy(() => carregarDialogo().then((module) => ({ default: module.DialogoAgendar })))

export function LandingPage({ onAgendar }: LandingPageProps) {
  const [dialogo, setDialogo] = useState<{ interesse?: Interesse; secao?: SecaoOrigem } | null>(null)
  useDocumentHead({ title: `${NOME_PRODUTO} | ${TAGLINE}`, description: DESCRICAO_SEO, path: '/' })
  useEffect(() => {
    const ocioso = window.requestIdleCallback ?? ((chamada: () => void) => window.setTimeout(chamada, 2000))
    // Também deixa pronta a tela de login, o próximo passo de quem já é cliente.
    ocioso(() => {
      void carregarDialogo()
      void import('@/features/auth/pages/LoginPage')
    })
  }, [])

  const agendar: Agendar = onAgendar ?? ((interesse, secao) => setDialogo({ interesse, secao }))

  return (
    <LandingLayout onAgendar={agendar}>
      <div id="topo" />
      <HeroProduto onAgendar={agendar} />
      <DoChamadoAoCusto />
      <NaPratica />
      <ParaQuem />
      <Recursos />
      <Normas />
      <PerguntasFrequentes />
      <ChamadaFinal onAgendar={agendar} />
      {dialogo && <Suspense fallback={null}><DialogoAgendar interesse={dialogo.interesse} secao={dialogo.secao} onFechar={() => setDialogo(null)} /></Suspense>}
    </LandingLayout>
  )
}
