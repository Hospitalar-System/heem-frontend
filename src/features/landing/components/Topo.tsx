import { useEffect, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '@/app/use-theme'
import { useTemaEscuro } from '@/app/use-resolved-theme'
import { useDestinoDeEntrar } from '../hooks/useDestinoDeEntrar'
import { useHidratado } from '../hooks/useHidratado'
import { LINKS_DE_ASSUNTO } from '../content/assuntos-links'
import { Ancora } from './Ancora'
import { Simbolo } from './Simbolo'
import type { Agendar } from '../content/origem'

type MenuAberto = 'm1' | 'm2' | null

export function Topo({ onAgendar }: { onAgendar: Agendar }) {
  const { setMode } = useTheme()
  const temaEscuro = useTemaEscuro()
  const hidratado = useHidratado()
  // No HTML do build o tema salvo é desconhecido: quem pinta antes do React é o atributo data-pre (public/tema.js).
  const escuro = hidratado && temaEscuro
  // Depois que o interruptor reflete o tema, o CSS volta a depender só dele.
  useEffect(() => {
    if (hidratado) document.documentElement.removeAttribute('data-pre')
  }, [hidratado])
  const entrar = useDestinoDeEntrar()
  const [aberto, setAberto] = useState<MenuAberto>(null)
  const [esquerda, setEsquerda] = useState(0)
  const [gaveta, setGaveta] = useState(false)

  // Fecha o menu ao clicar fora do topo ou em um item, e com Esc (o da gaveta também).
  useEffect(() => {
    const aoClicar = (e: Event) => {
      const alvo = e.target as Element
      if (!alvo.closest('.nav') || alvo.closest('.mega a')) setAberto(null)
    }
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(null)
        setGaveta(false)
      }
    }
    document.addEventListener('click', aoClicar)
    window.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('click', aoClicar)
      window.removeEventListener('keydown', aoTeclar)
    }
  }, [])

  // As cores trocam com durações e atrasos diferentes (fundo da seção, cartões, abas); sem isso o fim da troca "pisca".
  // Durante a troca as transições de cor ficam desligadas (a do ícone sol/lua continua) e voltam logo depois.
  const trocarTema = (campo: HTMLInputElement, escuroAgora: boolean) => {
    const raiz = campo.closest('.lpv5')
    raiz?.classList.add('troca')
    setMode(escuroAgora ? 'dark' : 'light')
    window.setTimeout(() => raiz?.classList.remove('troca'), 150)
  }
  const alternar = (id: Exclude<MenuAberto, null>) => (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    // Abre sob o botão, sem passar da borda direita da janela.
    const largura = document.getElementById(id)?.offsetWidth ?? 0
    setEsquerda(Math.max(8, Math.min(rect.left - 26, document.documentElement.clientWidth - largura - 16)))
    setAberto((atual) => (atual === id ? null : id))
  }
  const agendar = (secao: 'menu') => () => {
    setGaveta(false)
    onAgendar(undefined, secao)
  }

  return (
    <header className="nav G">
      <div className="dn">
        <Ancora className="marca" href="#hero"><Simbolo define style={{ height: '38px', width: '31.7px', display: 'block' }} />VERON</Ancora>
        <button className="lk so" type="button" aria-expanded={aberto === 'm1'} aria-controls="m1" onClick={alternar('m1')}>Plataforma<svg className="se" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
        <Ancora className="lk so" href="#para-quem">Para quem</Ancora>
        <button className="lk so" type="button" aria-expanded={aberto === 'm2'} aria-controls="m2" onClick={alternar('m2')}>Sobre o VERON<svg className="se" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
        <div className="fim">
          <label className="tm">
            <input className="sr" type="checkbox" id="tema" role="switch" aria-label="Modo escuro" checked={escuro} onChange={(e) => trocarTema(e.currentTarget, e.target.checked)} />
            <svg className="astro" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <mask id="lua">
                <rect width="24" height="24" fill="#fff" />
                <circle className="corte" cx="25" cy="-1" r="4.5" fill="#000" />
              </mask>
              <circle className="disco" cx="12" cy="12" r="5" fill="currentColor" mask="url(#lua)" />
              <g className="raios" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
              </g>
            </svg>
          </label>
          <Link className="lk so pn" to={entrar.to}>{entrar.rotulo}</Link>
          <button className="bt so" type="button" onClick={agendar('menu')}>Agendar demonstração</button>
          <label className="mb">
            <input className="sr" type="checkbox" id="menu" aria-label="Abrir o menu" checked={gaveta} onChange={(e) => setGaveta(e.target.checked)} />
            <i></i>
          </label>
        </div>
      </div>
      <div className={`mega I${aberto === 'm1' ? ' on' : ''}`} id="m1" style={{ left: esquerda, gridTemplateColumns: '1fr 1fr', gridAutoFlow: 'column', gridTemplateRows: 'repeat(4,auto)' }}>
        <Ancora href="#do-chamado-ao-custo">
          <b>Visão geral</b>
          <span>Do chamado ao custo, em um fluxo</span>
        </Ancora>
        <Ancora href="#na-pratica">
          <b>Na prática</b>
          <span>As telas do VERON, uma a uma</span>
        </Ancora>
        <Ancora href="#recursos">
          <b>Recursos</b>
          <span>O que o VERON faz no dia a dia</span>
        </Ancora>
        <Ancora href="#conformidade">
          <b>Conformidade</b>
          <span>Apoia o seu processo e as normas</span>
        </Ancora>
        <Ancora href="#operacao">
          <b>Operação</b>
          <span>Chamados, OTs e preventivas</span>
        </Ancora>
        <Ancora href="#estoque">
          <b>Estoque e compras</b>
          <span>Peças, lotes e requisições</span>
        </Ancora>
        <Ancora href="#contratos">
          <b>Contratos e custos</b>
          <span>Cobertura, vencimento e custo</span>
        </Ancora>
        <Ancora href="#gestao">
          <b>Gestão</b>
          <span>Indicadores e relatórios</span>
        </Ancora>
      </div>
      <div className={`mega I${aberto === 'm2' ? ' on' : ''}`} id="m2" style={{ left: esquerda, gridTemplateColumns: 'auto auto', gridAutoFlow: 'column', gridTemplateRows: 'repeat(4,auto)' }}>
        <Link to="/sobre">
          <b>Sobre nós</b>
          <span>Quem faz o VERON</span>
        </Link>
        <Ancora href="#contato">
          <b>Contato</b>
          <span>Agende uma demonstração</span>
        </Ancora>
        <Ancora href="#faq">
          <b>Perguntas frequentes</b>
          <span>Dúvidas comuns, respondidas</span>
        </Ancora>
        <Link to="/privacidade">
          <b>Privacidade e termos</b>
          <span>Como tratamos os dados</span>
        </Link>
        {LINKS_DE_ASSUNTO.map((a) => (
          <Link key={a.path} to={a.path}>
            <b>{a.nome}</b>
            <span>{a.curto}</span>
          </Link>
        ))}
      </div>
      <div className="gaveta" id="gaveta" onClick={(e) => { if ((e.target as Element).closest('a')) setGaveta(false) }}>
        <Ancora href="#do-chamado-ao-custo">Visão geral</Ancora>
        <Ancora href="#na-pratica">Na prática</Ancora>
        <Ancora href="#para-quem">Para quem</Ancora>
        <Ancora href="#recursos">Recursos</Ancora>
        <Ancora href="#conformidade">Conformidade</Ancora>
        <Ancora href="#faq">Perguntas</Ancora>
        <Link to="/sobre">Sobre nós</Link>
        <div className="gv-as">
          {LINKS_DE_ASSUNTO.map((a) => <Link key={a.path} to={a.path}>{a.nome}</Link>)}
        </div>
        <button className="bt" type="button" onClick={agendar('menu')}>Agendar demonstração</button>
        <Link className="bt b2" to={entrar.to}>{entrar.rotulo}</Link>
      </div>
    </header>
  )
}
