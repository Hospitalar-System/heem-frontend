/**
 * Depois de um redeploy, uma aba aberta pede chunks com hash antigo e o Vite dispara `vite:preloadError`
 * ("Failed to fetch dynamically imported module"). Recarregamos a página uma vez para buscar o index novo.
 * O guarda em sessionStorage evita loop quando o erro é outro (rede, chunk realmente ausente): só recarrega
 * se a última recarga por este motivo foi há mais de `windowMs`.
 */
export const PRELOAD_RELOAD_KEY = 'veron:preload-reload-at'

export function reloadOnceOnPreloadError(
  event: { preventDefault: () => void },
  options: { storage?: Pick<Storage, 'getItem' | 'setItem'>; reload?: () => void; now?: () => number; windowMs?: number } = {},
): boolean {
  const { storage = window.sessionStorage, reload = () => window.location.reload(), now = Date.now, windowMs = 30_000 } = options
  let last = 0
  try { last = Number(storage.getItem(PRELOAD_RELOAD_KEY)) || 0 } catch { /* storage indisponível: trata como primeira vez */ }
  if (last && now() - last < windowMs) return false
  try { storage.setItem(PRELOAD_RELOAD_KEY, String(now())) } catch { return false }
  event.preventDefault()
  reload()
  return true
}
