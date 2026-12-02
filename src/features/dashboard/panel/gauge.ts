/** Faixas do medidor (disponibilidade): meta 95%; entre 85% e 95% atenção; abaixo de 85% crítico. */
export const GAUGE_OK = 95
export const GAUGE_WARNING = 85

export function gaugeStatus(percent: number | null): { label: string; color: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } {
  if (percent === null) return { label: 'Sem dado', color: 'var(--text-muted)', tone: 'neutral' }
  if (percent >= GAUGE_OK) return { label: 'Dentro da meta', color: 'var(--primary)', tone: 'success' }
  if (percent >= GAUGE_WARNING) return { label: 'Atenção', color: 'var(--warning)', tone: 'warning' }
  return { label: 'Crítico', color: 'var(--danger)', tone: 'danger' }
}
