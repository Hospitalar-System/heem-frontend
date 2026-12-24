import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Checkbox } from '@/components/ui/Checkbox'
import { descreverErroLead, enviarLead } from '../api/enviarLead'
import type { SecaoOrigem } from '../content/origem'
import { NOME_PRODUTO } from '../brand'
import { leadSchema, opcoesCargo, opcoesInteresse, type LeadFormValues, type ValorInteresse } from '../schemas/lead-schema'
import { formatarTelefone } from '../schemas/telefone'
import { SelectLanding } from './SelectLanding'

interface FormularioLeadProps {
  interesseInicial?: ValorInteresse
  secaoOrigem?: SecaoOrigem
  /** Chamado quando o envio deu certo (o diálogo mostra a confirmação). */
  onConcluido: () => void
  /** Informa ao diálogo que há envio em andamento (bloqueia Esc, clique fora e o botão de fechar). */
  onEnviando?: (enviando: boolean) => void
}

function Campo({ id, rotulo, erro, children }: { id: string; rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <div className="cp">
      <label id={`${id}-rotulo`} htmlFor={id}>{rotulo}</label>
      {children}
      {erro && <span className="er" id={`${id}-erro`}>{erro}</span>}
    </div>
  )
}

export function FormularioLead({ interesseInicial, secaoOrigem, onConcluido, onEnviando }: FormularioLeadProps) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: { nome: '', email: '', organizacao: '', cargo: '', telefone: '', interesse: interesseInicial ?? '', consentimento: false, contato_alt: '' },
  })
  const [enviando, setEnviando] = useState(false)
  const [erroGeral, setErroGeral] = useState('')
  const emVoo = useRef(false)

  const aoEnviar = handleSubmit(async (valores) => {
    if (emVoo.current) return
    emVoo.current = true
    setEnviando(true)
    onEnviando?.(true)
    setErroGeral('')
    try {
      await enviarLead(valores, secaoOrigem)
      onConcluido()
    } catch (erro) {
      const { mensagem, campo } = descreverErroLead(erro)
      setErroGeral(mensagem)
      if (campo) setError(campo, { message: mensagem })
    } finally {
      emVoo.current = false
      setEnviando(false)
      onEnviando?.(false)
    }
  })

  const descrito = (campo: keyof LeadFormValues) => (errors[campo] ? `${campo}-erro` : undefined)

  return (
    <form onSubmit={aoEnviar} noValidate aria-label={`Quero conhecer o ${NOME_PRODUTO}`}>
      <Campo id="nome" rotulo="Nome completo *" erro={errors.nome?.message}>
        <input id="nome" type="text" autoComplete="name" placeholder="Maria Souza" aria-invalid={!!errors.nome} aria-describedby={descrito('nome')} aria-required="true" {...register('nome')} />
      </Campo>
      <Campo id="email" rotulo="E-mail profissional *" erro={errors.email?.message}>
        <input id="email" type="email" autoComplete="email" spellCheck={false} placeholder="maria@hospital.org.br" aria-invalid={!!errors.email} aria-describedby={descrito('email')} aria-required="true" {...register('email')} />
      </Campo>
      <div className="dd">
        <Campo id="organizacao" rotulo="Hospital ou instituição *" erro={errors.organizacao?.message}>
          <input id="organizacao" type="text" autoComplete="organization" placeholder="Hospital Santa Casa" aria-invalid={!!errors.organizacao} aria-describedby={descrito('organizacao')} aria-required="true" {...register('organizacao')} />
        </Campo>
        <Campo id="cargo" rotulo="Cargo" erro={errors.cargo?.message}>
          <Controller
            name="cargo"
            control={control}
            render={({ field }) => (
              <SelectLanding id="cargo" name={field.name} rotuloId="cargo-rotulo" opcoes={opcoesCargo.map((cargo) => ({ valor: cargo, rotulo: cargo }))} valor={field.value} onChange={field.onChange} onBlur={field.onBlur} inputRef={field.ref} invalido={!!errors.cargo} descritoPor={descrito('cargo')} />
            )}
          />
        </Campo>
        <Campo id="telefone" rotulo="Telefone (opcional)" erro={errors.telefone?.message}>
          <Controller
            name="telefone"
            control={control}
            render={({ field }) => (
              <input
                id="telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+55 (51) 90000-0000"
                aria-invalid={!!errors.telefone}
                aria-describedby={descrito('telefone')}
                name={field.name}
                ref={field.ref}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(e) => field.onChange(formatarTelefone(e.target.value))}
              />
            )}
          />
        </Campo>
        <Campo id="interesse" rotulo="O que você quer resolver?">
          <Controller
            name="interesse"
            control={control}
            render={({ field }) => (
              <SelectLanding id="interesse" name={field.name} rotuloId="interesse-rotulo" opcoes={opcoesInteresse.map((opcao) => ({ valor: opcao.valor, rotulo: opcao.rotulo }))} valor={field.value} onChange={field.onChange} onBlur={field.onBlur} inputRef={field.ref} />
            )}
          />
        </Campo>
      </div>

      <div className="ck">
        <Checkbox
          id="consentimento"
          invalid={!!errors.consentimento}
          aria-describedby={descrito('consentimento')}
          aria-required="true"
          label={
            <>
              Concordo em receber contato sobre o {NOME_PRODUTO} e que meus dados sejam usados para esse fim, conforme a LGPD.{' '}
              <Link to="/privacidade" target="_blank" rel="noopener" className="pp">Política de Privacidade</Link>
            </>
          }
          {...register('consentimento')}
        />
        {errors.consentimento && <span className="er" id="consentimento-erro">{errors.consentimento.message}</span>}
      </div>

      {/* Campo isca: invisível e fora da tabulação; humanos o deixam vazio. */}
      <div aria-hidden="true" className="isca">
        <label htmlFor="contato_alt">Não preencha este campo</label>
        <input id="contato_alt" type="text" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore {...register('contato_alt')} />
      </div>

      <div role="alert" aria-live="assertive" className={erroGeral ? 'er alerta' : 'sr'}>{erroGeral}</div>

      <button type="submit" className="bt" disabled={enviando} aria-busy={enviando}>
        {enviando ? (<><Loader2 className="girando" width={18} height={18} aria-hidden="true" />Enviando…</>) : erroGeral ? 'Tentar de novo' : 'Enviar cadastro'}
      </button>
    </form>
  )
}
