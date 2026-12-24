import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NOME_PRODUTO } from '../brand'
import type { Interesse } from '../content/vitrine'
import type { SecaoOrigem } from '../content/origem'
import { interesseParaBackend } from '../schemas/lead-schema'
import { FormularioLead } from './FormularioLead'

interface DialogoAgendarProps {
  interesse?: Interesse
  /** Seção da página de onde o formulário foi aberto; segue no envio do lead. */
  secao?: SecaoOrigem
  onFechar: () => void
}

/**
 * Diálogo "Quero conhecer o <produto>", no <dialog> nativo (foco preso, Esc e fundo escurecido do navegador).
 * Montado só quando aberto: ao fechar, tudo (campos e mensagens) é descartado.
 */
export function DialogoAgendar({ interesse, secao, onFechar }: DialogoAgendarProps) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [concluido, setConcluido] = useState(false)
  const sucesso = useRef<HTMLDivElement>(null)
  const bloqueado = useRef(false)
  bloqueado.current = enviando

  useEffect(() => {
    if (concluido) sucesso.current?.focus()
  }, [concluido])

  useEffect(() => {
    const el = dialogo.current
    if (!el) return undefined
    const origem = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (typeof el.showModal === 'function') el.showModal()
    else el.setAttribute('open', '')
    el.querySelector<HTMLElement>('input, select')?.focus()
    return () => {
      // Só ao desmontar de verdade (o elemento já saiu do DOM): no ciclo duplo do modo estrito, fechar e devolver o foco
      // tiraria o foco do primeiro campo e mostraria "Informe seu nome completo" logo ao abrir. Sair do DOM já fecha o modal.
      if (!el.isConnected) origem?.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dlg-agendar-titulo"
      aria-describedby="dlg-agendar-lede"
      // Esc fecha; durante o envio, não.
      onCancel={(e) => {
        e.preventDefault()
        if (!bloqueado.current) onFechar()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !bloqueado.current) onFechar()
      }}
    >
      <button type="button" className="fx" aria-label="Fechar" disabled={enviando} onClick={onFechar}>
        <X width={24} height={24} strokeWidth={2.4} aria-hidden="true" />
      </button>
      {concluido ? (
        <div className="pr" ref={sucesso} tabIndex={-1}>
          <h3>Cadastro recebido</h3>
          <p role="status">Obrigado! Em breve entraremos em contato pelo e-mail informado.</p>
          <button type="button" className="bt" onClick={onFechar}>Voltar à página</button>
        </div>
      ) : (
        <div className="fm">
          <h3 id="dlg-agendar-titulo">Quero conhecer o {NOME_PRODUTO}</h3>
          <p id="dlg-agendar-lede">Deixe seus dados e entramos em contato para mostrar o sistema na prática.</p>
          <FormularioLead secaoOrigem={secao} interesseInicial={interesse ? interesseParaBackend[interesse] : undefined} onConcluido={() => setConcluido(true)} onEnviando={setEnviando} />
        </div>
      )}
    </dialog>
  )
}
