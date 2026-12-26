import type { AnchorHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import { useLanding } from '../contexto'

/**
 * Link da landing. Âncora de seção (`#recursos`): na página inicial é um <a> comum (a rolagem suave é do navegador);
 * nas outras páginas leva à página inicial já na seção (`/#recursos`). Endereço completo (https://) abre como está.
 */
export function Ancora({ href, ...resto }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { base } = useLanding()
  if (!href.startsWith('#') || base === '') return <a href={href} {...resto} />
  return <Link to={`${base}${href}`} {...resto} />
}
