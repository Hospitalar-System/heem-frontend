/** Data AAAA-MM-DD ou ISO em dd/mm/aaaa; vazio vira "—". */
export function formatDateBr(value?: string | null) {
  if (!value) return '—'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(date)
}

/** 12.345.678/0001-95 */
export const formatCnpj = (value?: string | null) => (value && /^\d{14}$/.test(value) ? value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : value ?? '—')
