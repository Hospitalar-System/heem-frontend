import { forwardRef, useEffect, useRef, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export const PASSWORD_TOGGLE_LABELS = { show: 'Mostrar senha', hide: 'Ocultar senha' } as const

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

/**
 * Campo de senha com o botão de mostrar e ocultar (Eye/EyeOff) dentro do campo, à direita. Volta a ficar oculta ao
 * enviar o formulário. O mesmo padrão vale no app.
 */
export const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput({ className = '', disabled, ...rest }, forwardedRef) {
  const [visible, setVisible] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  // Ao enviar o formulário, a senha volta a ficar oculta.
  useEffect(() => {
    const form = inputRef.current?.form
    if (!form) return
    const hide = () => setVisible(false)
    form.addEventListener('submit', hide)
    return () => form.removeEventListener('submit', hide)
  }, [])

  const setRefs = (node: HTMLInputElement | null) => {
    inputRef.current = node
    if (typeof forwardedRef === 'function') forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  }

  const Icon = visible ? EyeOff : Eye
  return (
    <div className="relative">
      <input {...rest} ref={setRefs} disabled={disabled} type={visible ? 'text' : 'password'} className={`${className} pr-11`} />
      <button
        type="button"
        aria-label={visible ? PASSWORD_TOGGLE_LABELS.hide : PASSWORD_TOGGLE_LABELS.show}
        aria-pressed={visible}
        aria-controls={rest.id}
        disabled={disabled}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-text-muted outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
      >
        <Icon aria-hidden="true" size={18} />
      </button>
    </div>
  )
})
