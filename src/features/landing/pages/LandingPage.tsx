import { ChamadaFinal } from '../components/ChamadaFinal'
import { DoChamadoAoCusto } from '../components/DoChamadoAoCusto'
import { HeroProduto } from '../components/HeroProduto'
import { LandingLayout } from '../components/LandingLayout'
import { NaPratica } from '../components/NaPratica'
import { Normas } from '../components/Normas'
import { ParaQuem } from '../components/ParaQuem'
import { PerguntasFrequentes } from '../components/PerguntasFrequentes'
import { Recursos } from '../components/Recursos'
import { SituacoesDoDia } from '../components/SituacoesDoDia'
import { DESCRICAO_SEO, NOME_PRODUTO, TAGLINE } from '../brand'
import type { Agendar } from '../content/origem'
import { useLanding } from '../contexto'
import { useDocumentHead } from '../useDocumentHead'

interface LandingPageProps {
  /** Substitui o comportamento padrão (abrir o formulário "Agendar demonstração"); usado em testes. */
  onAgendar?: Agendar
}

function Secoes() {
  const { agendar } = useLanding()
  return (
    <>
      <HeroProduto onAgendar={agendar} />
      <SituacoesDoDia onAgendar={agendar} />
      <DoChamadoAoCusto />
      <NaPratica />
      <ParaQuem />
      <Recursos />
      <Normas />
      <PerguntasFrequentes />
      <ChamadaFinal onAgendar={agendar} />
    </>
  )
}

export function LandingPage({ onAgendar }: LandingPageProps) {
  useDocumentHead({ title: `${NOME_PRODUTO} | ${TAGLINE}`, description: DESCRICAO_SEO, path: '/' })
  return (
    <LandingLayout pagina="inicio" onAgendar={onAgendar}>
      <Secoes />
    </LandingLayout>
  )
}
