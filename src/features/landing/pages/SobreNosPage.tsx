import { NOME_PRODUTO } from '../brand'
import { LandingLayout } from '../components/LandingLayout'
import { SobreEquipe } from '../components/sobre/SobreEquipe'
import { SobreFim } from '../components/sobre/SobreFim'
import { SobreProduto } from '../components/sobre/SobreProduto'
import { SobreProposito } from '../components/sobre/SobreProposito'
import { SobreTopo } from '../components/sobre/SobreTopo'
import { useDocumentHead } from '../useDocumentHead'

export function SobreNosPage() {
  useDocumentHead({
      title: `Sobre nós | ${NOME_PRODUTO}`,
      description: `Conheça o ${NOME_PRODUTO}, plataforma de gestão da engenharia clínica, e os fundadores que estão construindo soluções para conectar equipamentos, chamados e manutenção hospitalar.`,
      path: '/sobre',
    })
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
