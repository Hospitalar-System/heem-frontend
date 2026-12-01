import { CircleHelp, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EMAIL_CONTATO } from '@/features/landing/brand'
import { AJUDA, VERSAO_AJUDA, type TopicoAjuda } from './conteudo'

/**
 * Story 34.2: botão "Ajuda" que abre um painel lateral com as perguntas da tela e o contato de suporte no rodapé.
 * Fecha com Esc, com o X ou clicando fora; o foco volta ao botão.
 */
export function HelpButton({ topico }: { topico: TopicoAjuda }) {
  const [aberto, setAberto] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  return <>
    <button ref={botao} type="button" onClick={() => setAberto(true)} aria-label="Ajuda desta tela" aria-haspopup="dialog" className="grid size-9 place-items-center rounded-md text-text-secondary outline-none hover:bg-surface-hi hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary"><CircleHelp aria-hidden="true" size={18} /></button>
    {aberto ? <HelpPanel topico={topico} onClose={() => { setAberto(false); requestAnimationFrame(() => botao.current?.focus()) }} /> : null}
  </>
}

function HelpPanel({ topico, onClose }: { topico: TopicoAjuda; onClose: () => void }) {
  const conteudo = AJUDA[topico]
  const titleId = useId()
  const painel = useRef<HTMLElement>(null)
  useEffect(() => {
    painel.current?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(<div className="fixed inset-0 z-50 flex justify-end">
    <button type="button" aria-label="Fechar ajuda" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-black/40" />
    <section ref={painel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="relative flex h-full w-full max-w-sm flex-col border-l border-border bg-surface shadow-xl outline-none">
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div><p className="text-[11px] text-text-muted">Ajuda</p><h2 id={titleId} className="text-sm font-semibold text-text-primary">{conteudo.titulo}</h2></div>
        <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-md text-text-secondary hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><X aria-hidden="true" size={16} /></button>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
        {conteudo.perguntas.map((item, index) => <details key={item.pergunta} open={index === 0} className="group rounded-md border border-border bg-bg px-3 py-2">
          <summary className="cursor-pointer list-none text-xs font-semibold text-text-primary marker:hidden">{item.pergunta}</summary>
          <p className="mt-2 text-xs leading-5 text-text-secondary">{item.resposta}</p>
        </details>)}
      </div>
      <footer className="border-t border-border px-5 py-3 text-[11px] text-text-muted">
        {EMAIL_CONTATO ? <p>Ainda com dúvida? Escreva para <a href={`mailto:${EMAIL_CONTATO}`} className="font-medium text-primary hover:underline">{EMAIL_CONTATO}</a>.</p> : <p>Ainda com dúvida? Fale com o administrador do seu cliente ou com o suporte pelo canal combinado no contrato.</p>}
        <p className="mt-1">Versão da ajuda: {VERSAO_AJUDA}</p>
      </footer>
    </section>
  </div>, document.body)
}
