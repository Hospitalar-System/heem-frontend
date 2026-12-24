import type { ReactNode } from 'react'

// O visual dos campos vem do CSS da tela de acesso (landing-acesso.css); aqui ficam só os ganchos de classe.
export const inputClass = ''
export const buttonClass = 'bt alvo'
export const textButtonClass = 'vo'

// Rótulo e mensagem de erro ficam fora do <label> para o nome acessível do campo continuar só "E-mail"/"Senha".
export function FormField({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="cp">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="er">{error}</p>}
    </div>
  )
}
