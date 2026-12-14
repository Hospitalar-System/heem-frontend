import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { limparFotos } from '@/lib/photo-cache'
import { getAuthState, subscribeAuthState } from '../session'

export function AuthSessionCacheCleanup() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const unsubscribe = subscribeAuthState(() => {
      if (getAuthState().isAuthenticated) return
      queryClient.clear()
      void limparFotos()
    })
    return () => { unsubscribe() }
  }, [queryClient])

  return null
}
