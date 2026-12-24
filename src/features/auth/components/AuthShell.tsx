import type { ReactNode } from 'react'
import { LandingLayout } from '@/features/landing/components/LandingLayout'
import { Simbolo } from '@/features/landing/components/Simbolo'
import { useNoIndex } from '@/features/landing/useDocumentHead'

/**
 * Layout das telas públicas de autenticação, no visual do protótipo v5: painel de marca à esquerda e o conteúdo à direita,
 * dentro da moldura da landing (topo e linha que se traça até o botão principal). `pagina` escolhe o percurso da linha.
 */
export function AuthShell({ titleId, title, subtitle, pagina = 'entrar', children }: { titleId: string; title: string; subtitle?: string; pagina?: 'entrar' | 'senha'; children: ReactNode }) {
  useNoIndex()
  return (
    <LandingLayout pagina={pagina} semRodape>
      <section className="sec G ace" id={pagina === 'entrar' ? 'en-sec' : 'es-sec'} aria-labelledby={titleId}>
        <div className="esq G">
          <div className="agua"><Simbolo style={{ height: '900px', width: '749.7px', display: 'block' }} /></div>
          <div className="in">
            <h1>Gestão de manutenção de equipamentos hospitalares</h1>
            <p className="lead" style={{ marginTop: '26px' }}>Engenharia clínica sob controle: checklists, ordens de trabalho e chamados de emergência em uma só plataforma.</p>
          </div>
        </div>
        <div className="dir P">
          <h2 id={titleId}>{title}</h2>
          {subtitle && <p className="lead" style={{ marginTop: '14px' }}>{subtitle}</p>}
          {children}
        </div>
      </section>
    </LandingLayout>
  )
}
