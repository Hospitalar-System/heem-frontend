import { useSyncExternalStore } from 'react'
import { getRoleLandingPath } from '@/features/auth/hooks/useLogin'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'

/** Destino do botão "Entrar": painel do papel quando há sessão; senão (ou papel desconhecido) /login. */
export function useDestinoDeEntrar() {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const painel = auth.isAuthenticated && auth.user ? getRoleLandingPath(auth.user.roles) : null
  return painel ? { to: painel, rotulo: 'Ir para o painel' } : { to: '/login', rotulo: 'Entrar' }
}
