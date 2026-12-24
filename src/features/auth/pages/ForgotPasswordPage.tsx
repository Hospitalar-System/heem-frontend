import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { authConfig } from '@/lib/auth-config'
import { isDemoMode } from '@/lib/demo-mode'
import { getAuthProvider } from '../api/auth-provider'
import { AuthShell } from '../components/AuthShell'
import { TurnstileWidget } from '../components/TurnstileWidget'
import { buttonClass, FormField, inputClass } from '../components/AuthFormParts'
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas/password.schema'

const backLinkClass = 'vo'

function errorText(error: unknown) {
  return error instanceof Error && error.message ? error.message : 'Não foi possível concluir a solicitação. Tente novamente.'
}

export function ForgotPasswordPage() {
  const provider = getAuthProvider()
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const captchaOn = Boolean(authConfig.turnstileSiteKey)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaReset, setCaptchaReset] = useState(0)
  const form = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async ({ email }) => {
    if (captchaOn && !captchaToken) return
    setError(null)
    try {
      await (captchaOn ? provider.requestPasswordReset(email, { captchaToken: captchaToken ?? undefined }) : provider.requestPasswordReset(email))
      // Resposta sempre genérica: nunca revela se o e-mail está cadastrado.
      setSent(true)
    } catch (caught) {
      setError(errorText(caught))
    } finally {
      // Token de uso único: um desafio novo para a próxima tentativa.
      if (captchaOn) { setCaptchaToken(null); setCaptchaReset((count) => count + 1) }
    }
  })

  const available = provider.supportsPasswordReset && !isDemoMode

  return (
    <AuthShell pagina="senha" titleId="forgot-title" title="Esqueci minha senha" subtitle={available && !sent ? 'Informe o e-mail da sua conta para receber o link de redefinição' : undefined}>
      {!available ? (
        <div>
          <p className="aviso">A redefinição de senha por e-mail não está disponível neste ambiente. Procure o administrador da sua conta.</p>
          <Link to="/login" className={backLinkClass}>Voltar ao login</Link>
        </div>
      ) : sent ? (
        <div>
          <p role="status" className="aviso ok">
            Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.
          </p>
          <Link to="/login" className={backLinkClass}>Voltar ao login</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
          <FormField id="forgot-email" label="E-mail" error={errors.email?.message}>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              autoFocus
              disabled={isSubmitting}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'forgot-email-error' : undefined}
              className={inputClass}
              {...form.register('email')}
            />
          </FormField>
          {captchaOn && <TurnstileWidget onToken={setCaptchaToken} resetSignal={captchaReset} />}
          <div role="alert">
            {error && <p className="er alerta">{error}</p>}
          </div>
          <button type="submit" disabled={isSubmitting || (captchaOn && !captchaToken)} className={buttonClass}>
            {isSubmitting ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : null}
            {isSubmitting ? 'Enviando…' : 'Enviar link'}
          </button>
          <Link to="/login" className={backLinkClass}>Voltar ao login</Link>
        </form>
      )}
    </AuthShell>
  )
}
