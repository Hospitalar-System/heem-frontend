/**
 * Rótulos das ações de auditoria que a linha do tempo recebe (campo `acao` do histórico). Código desconhecido ou com
 * grafia diferente (ex.: "REGISTRAR_PEÇA") vira texto legível, nunca SNAKE_CASE na tela.
 */
const ROTULOS: Record<string, string> = {
  ABRIR_CHAMADO: 'Chamado aberto',
  TRANSICIONAR_CHAMADO: 'Status atualizado',
  GERAR_OT_CORRETIVA: 'OT corretiva gerada',
  GERAR_OT_PREVENTIVA: 'OT preventiva gerada',
  DEFINIR_TIPO_CHAMADO: 'Tipo do chamado alterado',
  REGISTRAR_PECA: 'Peça registrada',
  ATRIBUIR_RESPONSAVEL_CHAMADO: 'Responsável atribuído',
  AVALIAR_CHAMADO: 'Chamado avaliado',
  REGISTRAR_ASSINATURA: 'Assinatura registrada',
  ASSINAR_PELO_CHAMADO: 'Assinado pelo chamado',
  TRANSFERIR_EQUIPAMENTO: 'Equipamento transferido',
  ALTERAR_ESTADO_EQUIPAMENTO: 'Estado do equipamento alterado',
  REGISTRAR_MEDICAO: 'Medição registrada',
  EDITAR_OT: 'OT editada',
  TRANSICIONAR_OT: 'Status da OT atualizado',
  OT_NAO_REALIZADA: 'Visita não realizada',
  ANEXAR_FOTO_OT: 'Foto anexada à OT',
  REMOVER_FOTO_OT: 'Foto removida da OT',
  BAIXAR_ESTOQUE: 'Baixa de estoque',
  RETIRAR_ESTOQUE: 'Retirada de estoque',
  DEVOLVER_ESTOQUE: 'Devolução de estoque',
  ENTRADA_ESTOQUE: 'Entrada de estoque',
  EDITAR_EQUIPAMENTO: 'Equipamento editado',
  ANEXAR_DOCUMENTO: 'Documento anexado',
  EXCLUIR_DOCUMENTO: 'Documento excluído',
}

/** Chave canônica: sem acento, maiúscula, separadores viram "_" ("registrar peça" e "REGISTRAR_PEÇA" = REGISTRAR_PECA). */
const normalizar = (acao: string) => acao.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')

/** "REGISTRAR_PEÇA" -> "Registrar peça": minúscula, "_" vira espaço, primeira letra maiúscula. */
export function humanizarAcao(acao: string) {
  const texto = acao.trim().replace(/[_\s]+/g, ' ').toLocaleLowerCase('pt-BR')
  return texto ? texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1) : 'Ação registrada'
}

/** Texto em português da ação; `extras` (rótulos da tela) vale antes do padrão. Desconhecida: humanizada. */
export function labelAcaoAuditoria(acao: string | null | undefined, extras: Record<string, string> = {}) {
  if (!acao) return 'Ação registrada'
  const chave = normalizar(acao)
  return extras[acao] ?? extras[chave] ?? ROTULOS[chave] ?? humanizarAcao(acao)
}
