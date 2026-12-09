import { Lock, QrCode, ShieldCheck, WifiOff, type LucideIcon } from 'lucide-react'

export interface Prova {
  icone: LucideIcon
  titulo: string
  texto: string
}

/** Story 48.2: só provas verdadeiras; nenhum número de capacidade e nenhum logo de cliente. */
export const provas: Prova[] = [
  { icone: WifiOff, titulo: 'Funciona offline', texto: 'em campo, sem sinal' },
  { icone: QrCode, titulo: 'QR code', texto: 'em cada equipamento' },
  { icone: Lock, titulo: 'Dados separados', texto: 'por cliente' },
  { icone: ShieldCheck, titulo: 'Pensado para a LGPD', texto: 'desde o início' },
]
