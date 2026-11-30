import { useRef, useState, useSyncExternalStore } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/axios'
import { Modal } from '@/components/ui/Modal'
import { photoAcceptAttr, prepareSquareImage } from '@/lib/image-resize'
import { getPhotoErrorMessage, uploadPreparedPhoto, type PhotoUploadUrls } from '@/lib/photo-upload'
import { getAuthState, patchAuthUser, subscribeAuthState } from '../session'

/** Avatar do usuário: a foto de perfil (opcional) ou as iniciais. */
export function UserAvatar({ name, fotoUrl, size = 36, className = '' }: { name: string; fotoUrl?: string | null; size?: number; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  if (fotoUrl && !falhou) {
    return <img src={fotoUrl} alt="" width={size} height={size} onError={() => setFalhou(true)} className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size }} />
  }
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-bg-brand ${className}`} style={{ width: size, height: size }}>{iniciais(name)}</span>
}

function iniciais(value: string) {
  const words = value.trim().split('@')[0].split(/[\s._-]+/).filter(Boolean)
  if (words.length > 1) return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase()
  return (words[0] ?? 'U').slice(0, 2).toLocaleUpperCase()
}

/**
 * Foto de perfil (opcional, LGPD): escolher, recortar em quadrado e comprimir no navegador, enviar e confirmar
 * (PUT /me/foto); "Remover" volta para as iniciais (DELETE /me/foto).
 */
export function ProfilePhotoModal({ onClose }: { onClose: () => void }) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const user = auth.user
  const name = user?.name?.trim() || user?.email?.trim() || 'Usuário'
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState('')

  async function enviar(file: File) {
    setErro('')
    setBusy(true)
    try {
      const foto = await prepareSquareImage(file)
      const chaves = await uploadPreparedPhoto(async (body) => (await apiClient.post<PhotoUploadUrls>('/me/foto/upload-url', body)).data, foto)
      const { data } = await apiClient.put<{ fotoUrl: string | null }>('/me/foto', chaves)
      patchAuthUser({ fotoUrl: data.fotoUrl ?? null })
      toast.success('Foto de perfil atualizada.')
      onClose()
    } catch (error) {
      setErro(getPhotoErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function remover() {
    setErro('')
    setBusy(true)
    try {
      await apiClient.delete('/me/foto')
      patchAuthUser({ fotoUrl: null })
      toast.success('Foto removida. Voltamos para as iniciais.')
      onClose()
    } catch {
      setErro('Não foi possível remover a foto. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return <Modal title="Foto de perfil" description="Opcional. A foto aparece no seu avatar e no histórico do que você fez. Ela é recortada em quadrado e reduzida antes do envio." onClose={onClose} busy={busy}>
    <div className="flex flex-col items-center gap-4">
      <UserAvatar name={name} fotoUrl={user?.fotoUrl} size={96} className="text-2xl" />
      <input ref={input} type="file" accept={photoAcceptAttr} className="sr-only" aria-label="Escolher foto de perfil" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void enviar(file) }} />
      {erro ? <p role="alert" className="w-full rounded-md border border-danger/40 p-3 text-xs text-danger">{erro}</p> : null}
      <div className="flex w-full flex-wrap justify-end gap-2 border-t border-border pt-4">
        {user?.fotoUrl ? <button type="button" disabled={busy} onClick={() => void remover()} className="mr-auto inline-flex h-9 items-center gap-1.5 px-2 text-xs font-semibold text-danger hover:underline disabled:opacity-50"><Trash2 size={14} aria-hidden="true" />Remover foto</button> : null}
        <button type="button" disabled={busy} onClick={onClose} className="h-9 rounded-md border border-border px-3 text-xs text-text-primary">Cancelar</button>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-bg-brand disabled:opacity-50"><Camera size={14} aria-hidden="true" />{busy ? 'Enviando…' : user?.fotoUrl ? 'Trocar foto' : 'Escolher foto'}</button>
      </div>
    </div>
  </Modal>
}
