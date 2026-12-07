import type { UserRole } from '@/features/auth/types'

export type SettingsGroupId = 'cadastros' | 'regras' | 'empresa'

export interface SettingsSection {
  label: string
  to: string
  group: SettingsGroupId
  /** Mesma regra de papel que a guarda da rota já aplicava antes da reorganização. */
  canAccess: (roles: readonly UserRole[]) => boolean
  /**
   * Story 37.5: o item só aparece quando a funcionalidade existe. Fornecedores (37.1) e Contratos de manutenção (38.1)
   * entram ligando esta flag junto com a rota; hoje as duas telas não existem.
   */
  disponivel: boolean
}

export const settingsGroups: { id: SettingsGroupId; label: string }[] = [
  { id: 'cadastros', label: 'Cadastros' },
  { id: 'regras', label: 'Regras do cliente' },
  { id: 'empresa', label: 'Empresa e acesso' },
]

const isTenantAdmin = (roles: readonly UserRole[]) => roles.includes('admin_cliente')
const isTenantOrPlatformAdmin = (roles: readonly UserRole[]) => roles.includes('admin_cliente') || roles.includes('super_admin')

/** Registro de itens de Configurações: a ordem aqui é a ordem na navegação lateral. */
export const settingsSections: SettingsSection[] = [
  { label: 'Fornecedores', to: '/settings/cadastros/fornecedores', group: 'cadastros', canAccess: isTenantAdmin, disponivel: true },
  { label: 'Contratos de manutenção', to: '/settings/cadastros/contratos', group: 'cadastros', canAccess: isTenantAdmin, disponivel: false },
  { label: 'Categorias', to: '/settings/cadastros/categorias', group: 'cadastros', canAccess: isTenantAdmin, disponivel: true },
  { label: 'Importação em lote', to: '/settings/cadastros/importacoes', group: 'cadastros', canAccess: isTenantAdmin, disponivel: true },
  { label: 'Política de SLA', to: '/settings/regras/sla', group: 'regras', canAccess: isTenantAdmin, disponivel: true },
  { label: 'Qualidade da análise e avisos', to: '/settings/regras/qualidade-da-analise', group: 'regras', canAccess: isTenantAdmin, disponivel: true },
  { label: 'Vida útil por marca e modelo', to: '/settings/regras/vida-util', group: 'regras', canAccess: isTenantAdmin, disponivel: true },
  // Edição só do admin; técnico e interno leem pela URL direta (sem item de menu).
  { label: 'Perfil da empresa', to: '/settings/empresa/perfil', group: 'empresa', canAccess: isTenantAdmin, disponivel: true },
  { label: 'Usuários e papéis', to: '/settings/empresa/usuarios', group: 'empresa', canAccess: isTenantOrPlatformAdmin, disponivel: true },
]

export function getSettingsSections(roles: readonly UserRole[]) {
  return settingsSections.filter((section) => section.disponivel && section.canAccess(roles))
}

/** Itens permitidos agrupados na ordem das seções; seção sem item não aparece. */
export function getSettingsGroups(roles: readonly UserRole[]) {
  const allowed = getSettingsSections(roles)
  return settingsGroups
    .map((group) => ({ ...group, items: allowed.filter((section) => section.group === group.id) }))
    .filter((group) => group.items.length > 0)
}

export function canSeeSettings(roles: readonly UserRole[]) {
  return getSettingsSections(roles).length > 0
}
