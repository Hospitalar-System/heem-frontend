import { metaDaRota } from '../content/seo'
import { LandingLayout } from '../components/LandingLayout'
import { SobreEquipe } from '../components/sobre/SobreEquipe'
import { SobreFim } from '../components/sobre/SobreFim'
import { SobreProduto } from '../components/sobre/SobreProduto'
import { SobreProposito } from '../components/sobre/SobreProposito'
import { SobreTopo } from '../components/sobre/SobreTopo'
import { useDocumentHead } from '../useDocumentHead'

export function SobreNosPage() {
  useDocumentHead(metaDaRota('/sobre'))
  return (
    <LandingLayout pagina="sobre">
      <SobreTopo />
      <SobreProposito />
      <SobreProduto />
      <SobreEquipe />
      <SobreFim />
    </LandingLayout>
  )
}
