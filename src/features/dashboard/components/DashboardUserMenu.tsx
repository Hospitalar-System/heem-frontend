import { Bell, Camera, LogOut } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { logout } from '@/features/auth/api/logout'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import type { UserRole } from '@/features/auth/types'
import { ProfilePhotoModal, UserAvatar } from '@/features/auth/components/ProfilePhotoModal'

const roleLabels: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin_cliente: 'Admin do Cliente',
  tecnico: 'Técnico',
  interno_hospital: 'Interno do Hospital',
}

export function DashboardUserMenu() {
  const navigate = useNavigate()
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const [open, setOpen] = useState(false)
  const [foto, setFoto] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const user = auth.user
  const name = user?.name?.trim() || user?.email?.trim() || 'Usuário'
  const email = user?.email?.trim()
  const role = user?.roles.map((item) => roleLabels[item]).find(Boolean) ?? 'Usuário'

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function handleLogout() {
    void logout()
    setOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Conta de ${name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        className="grid size-9 place-items-center rounded-full bg-primary text-xs font-semibold text-bg-brand outline-none ring-offset-2 ring-offset-bg transition-shadow hover:ring-2 hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-primary"
      >
        <UserAvatar name={name} fotoUrl={user?.fotoUrl} size={36} />
      </button>

      {open && (
        <section
          id={menuId}
          role="dialog"
          aria-label="Conta do usuário"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-surface text-text-primary shadow-xl"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-semibold">{name}</p>
            {email && <p className="truncate text-xs text-text-muted">{email}</p>}
            <p className="mt-1 text-xs text-text-secondary">{role}</p>
          </div>
          <div className="p-1.5">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-text-primary outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Bell aria-hidden="true" size={16} />
              <span>Notificações</span>
            </Link>
            <button
              type="button"
              onClick={() => { setOpen(false); setFoto(true) }}
              className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-text-primary outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Camera aria-hidden="true" size={16} />
              <span>Foto de perfil</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-danger outline-none hover:bg-surface-hi focus-visible:ring-2 focus-visible:ring-primary"
            >
              <LogOut aria-hidden="true" size={16} />
              <span>Sair da conta</span>
            </button>
          </div>
        </section>
      )}
      {foto && <ProfilePhotoModal onClose={() => setFoto(false)} />}
    </div>
  )
}

