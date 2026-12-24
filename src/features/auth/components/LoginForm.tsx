import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { authConfig } from '@/lib/auth-config'
import { isDemoMode } from '@/lib/demo-mode'
import { AuthError, getAuthProvider } from '../api/auth-provider'
import { AccessBlockedError, getLoginErrorMessage, useLogin } from '../hooks/useLogin'
import { useLoginBackoff } from '../hooks/useLoginBackoff'
import { loginSchema, type LoginFormInput, type LoginFormValues } from '../schemas/login.schema'
import { AccessBlockedScreen } from './AccessBlockedScreen'
import { TurnstileWidget } from './TurnstileWidget'
import { buttonClass, FormField, inputClass, textButtonClass } from './AuthFormParts'
import { Checkbox } from '@/components/ui/Checkbox'
import { PasswordInput } from '@/components/ui/PasswordInput'

export function LoginForm() {
  const mutation = useLogin()
  const form = useForm<LoginFormInput, unknown, LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })
  const { errors } = form.formState
  const pending = mutation.isPending
  const backoff = useLoginBackoff()
  // CAPTCHA só com a chave configurada e fora do modo demonstração; sem ela o login segue como sempre.
  const captchaOn = Boolean(authConfig.turnstileSiteKey) && !isDemoMode
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaReset, setCaptchaReset] = useState(0)
  const { isWaking, cancel } = mutation
  const canResetPassword = getAuthProvider().supportsPasswordReset

  // Voltar da espera (cancelar) devolve o foco ao campo de senha, já limpo.
  const handleCancel = () => {
    cancel()
    setTimeout(() => form.setFocus('password'), 0)
  }

  if (mutation.error instanceof AccessBlockedError) {
    return <AccessBlockedScreen reason={mutation.error.reason} onBack={() => mutation.reset()} />
  }

  const errorMessage = mutation.isError ? getLoginErrorMessage(mutation.error) : null
  const isTimeout = mutation.isError && mutation.error instanceof AuthError && mutation.error.kind === 'timeout'
  const retryAfterTimeout = () => { mutation.reset(); setTimeout(() => form.setFocus('password'), 0) }
  const errorRegion = (
    <div role="alert">
      {errorMessage && <p className="er alerta">{errorMessage}</p>}
      {isTimeout && !isDemoMode && <button type="button" onClick={retryAfterTimeout} className={textButtonClass}>Tentar de novo (o e-mail foi mantido; digite a senha)</button>}
    </div>
  )
  const submitLabel = pending ? 'Conectando…' : isDemoMode ? 'Entrar na demonstração' : 'Entrar'
  const submitIcon = pending ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : null

  if (isDemoMode) {
    return (
      <div className="demo">
        <p className="aviso">
          Modo demonstração: entre como <b>Admin do Cliente</b>. Os dados são locais e não serão enviados ao servidor.
        </p>
        {errorRegion}
        <button type="button" onClick={() => mutation.mutate(undefined)} disabled={pending} className={buttonClass}>
          {submitIcon}
          {submitLabel}
        </button>
      </div>
    )
  }

  const onSubmit = form.handleSubmit((values) => {
    if (backoff.blocked || (captchaOn && !captchaToken)) return
    mutation.mutate({ ...values, captchaToken: captchaToken ?? undefined }, {
      onSuccess: () => backoff.reset(),
      onError: (error) => { if (error instanceof AuthError && error.kind === 'invalid_credentials') backoff.registerFailure() },
      // A senha nunca fica no formulário depois do envio, com sucesso ou erro.
      onSettled: () => {
        form.resetField('password', { defaultValue: '' })
        // O token do CAPTCHA é de uso único: pede um desafio novo a cada tentativa.
        if (captchaOn) { setCaptchaToken(null); setCaptchaReset((count) => count + 1) }
      },
    })
    // Já limpa agora: o valor foi capturado pelo envio e não precisa ficar no formulário durante a espera.
    form.resetField('password', { defaultValue: '' })
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={pending}>
      <FormField id="login-email" label="E-mail" error={errors.email?.message}>
        <input
          id="login-email"
          type="email"
          autoComplete="username"
          autoFocus
          disabled={pending}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
          className={inputClass}
          {...form.register('email')}
        />
      </FormField>
      <FormField id="login-password" label="Senha" error={errors.password?.message}>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          disabled={pending}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
          className={inputClass}
          {...form.register('password')}
        />
      </FormField>
      <Checkbox label="Lembrar de mim" disabled={pending} containerClassName="ck" {...form.register('rememberMe')} />
      {errorRegion}
      {captchaOn && <TurnstileWidget onToken={setCaptchaToken} resetSignal={captchaReset} />}
      <div role="status" aria-live="polite">
        {backoff.blocked && (
          <p data-testid="login-backoff" className="aviso">
            Muitas tentativas incorretas. Aguarde {backoff.remainingSeconds} s para tentar de novo.
          </p>
        )}
        {pending && isWaking && (
          <div className="aviso">
            <div aria-hidden="true" className="barra"><div className="animate-pulse" /></div>
          <p>
            O servidor está acordando, isso pode levar até 2 ou 3 minutos na primeira entrada do dia. Aguarde…
          </p>
          </div>
        )}
      </div>
      <button type="submit" disabled={pending || backoff.blocked || (captchaOn && !captchaToken)} className={buttonClass}>
        {submitIcon}
        {backoff.blocked && !pending ? `Aguarde ${backoff.remainingSeconds} s` : submitLabel}
      </button>
      {pending && isWaking && (
        <button type="button" onClick={handleCancel} className={textButtonClass}>
          Cancelar
        </button>
      )}
      {canResetPassword && (
        <Link to="/esqueci-senha" className="vo">Esqueci minha senha</Link>
      )}
    </form>
  )
}
