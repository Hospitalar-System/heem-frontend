import { useId, type InputHTMLAttributes } from 'react'
import { formatMoneyInput, parseBRL } from '@/lib/money'

type MoneyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'inputMode'> & {
  /** Texto do campo (o que a pessoa vê): "1.250,50". */
  value: string
  onValueChange: (value: string) => void
}

/**
 * Campo de valor em reais reutilizável: aceita vírgula ou ponto como decimal (e o outro como milhar), deixa digitar só
 * número e separadores, e ao sair do campo formata em pt-BR com 2 casas ("1250.5" vira "1.250,50"). Converta com
 * `parseBRL(value)` ao enviar.
 */
export function MoneyInput({ value, onValueChange, onBlur, className = '', placeholder = '0,00', 'aria-invalid': ariaInvalid, ...rest }: MoneyInputProps) {
  const id = useId()
  const parsed = parseBRL(value)
  const invalid = ariaInvalid ?? (value.trim() !== '' && parsed === null ? true : undefined)
  return <input
    id={rest.id ?? id}
    {...rest}
    type="text"
    inputMode="decimal"
    autoComplete="off"
    placeholder={placeholder}
    value={value}
    aria-invalid={invalid}
    className={className}
    // só dígitos, vírgula, ponto e o "R$" que a pessoa colar
    onChange={(event) => onValueChange(event.target.value.replace(/[^\d.,R$\s]/g, ''))}
    onBlur={(event) => {
      if (parsed !== null) onValueChange(formatMoneyInput(parsed))
      onBlur?.(event)
    }}
  />
}
