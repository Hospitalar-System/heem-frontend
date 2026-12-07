import { StatusBadge } from '@/components/ui/StatusBadge'
import { situacaoDaRequisicao } from '../api/requisicoes'

/** Situação em texto (o tom nunca é a única informação). */
export const SituacaoRequisicaoBadge = ({ situacao }: { situacao: string }) => <StatusBadge tone={situacaoDaRequisicao(situacao).tone}>{situacaoDaRequisicao(situacao).label}</StatusBadge>
