import { useState } from 'react'
import { ChamadaFinal } from '../components/ChamadaFinal'
import { DialogoAgendar } from '../components/DialogoAgendar'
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

export function LandingPage({ onAgendar }: LandingPageProps) {
  const [dialogo, setDialogo] = useState<{ interesse?: Interesse; secao?: SecaoOrigem } | null>(null)
  useDocumentHead({ title: `${NOME_PRODUTO} | ${TAGLINE}`, description: DESCRICAO_SEO, path: '/' })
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
      {dialogo && <DialogoAgendar interesse={dialogo.interesse} secao={dialogo.secao} onFechar={() => setDialogo(null)} />}
    </LandingLayout>
  )
}
