import { beforeEach, describe, expect, it } from 'vitest'
import { enderecoDaLista, lembrarLista } from '@/lib/ultima-lista'

describe('voltar para a lista', () => {
  beforeEach(() => sessionStorage.clear())

  it('sem lista visitada leva à primeira página', () => {
    expect(enderecoDaLista('chamados')).toBe('/tickets')
  })

  it('devolve o mesmo endereço, com página e filtros, separado por lista', () => {
    lembrarLista('chamados', '/tickets', 'pagina=10000&status=aberto')
    lembrarLista('ots', '/work-orders', 'pagina=2')
    expect(enderecoDaLista('chamados')).toBe('/tickets?pagina=10000&status=aberto')
    expect(enderecoDaLista('ots')).toBe('/work-orders?pagina=2')
  })
})
