import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { rotasDoGrupo, type GrupoNavegacao, type ItemNavegacao } from '../content/navegacao'

/** Item atual: só rotas próprias (a página aberta); âncoras não têm "atual". */
export function useItemAtual() {
  const { pathname } = useLocation()
  return useCallback((item: ItemNavegacao) => Boolean(item.rota) && item.rota === pathname, [pathname])
}

export function grupoTemAtual(grupo: GrupoNavegacao, pathname: string) {
  return rotasDoGrupo[grupo.id].includes(pathname)
}

