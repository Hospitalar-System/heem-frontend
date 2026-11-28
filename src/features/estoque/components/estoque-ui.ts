import { useSyncExternalStore } from 'react'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'

/** Só o Admin do Cliente cadastra e dá entrada; o técnico consulta e transfere no seu escopo. */
export function useEhAdminEstoque() {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  return auth.user?.roles.includes('admin_cliente') ?? false
}

export const inputClass = 'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
export const secondaryButton = 'h-9 rounded-md border border-border px-3 text-xs font-medium text-text-primary hover:bg-surface disabled:opacity-50'
export const primaryButton = 'h-9 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50'
