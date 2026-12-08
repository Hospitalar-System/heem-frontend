/** Período inicial das telas de relatórios: o mês corrente, no formato do DatePicker (AAAA-MM-DD). */
export function periodoDoMes(now = new Date()) {
  const dia = (data: Date) => data.toISOString().slice(0, 10)
  return {
    desde: dia(new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))),
    ate: dia(new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0))),
  }
}
