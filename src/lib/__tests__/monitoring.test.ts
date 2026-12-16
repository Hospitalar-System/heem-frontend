import { describe, expect, it } from 'vitest'
import { limparEvento, limparTexto } from '@/lib/monitoring'

describe('limpeza do que vai para o Sentry', () => {
  it('tira e-mail, token e query string', () => {
    const texto = limparTexto('falha de maria@hospital.org em https://s3/foto.jpg?X-Amz-Signature=abc com eyJaaa.bbb.ccc')
    expect(texto).toBe('falha de [email] em https://s3/foto.jpg com [token]')
  })

  it('remove requisição, usuário, extras, breadcrumbs e dados de spans', () => {
    const evento = limparEvento({
      request: { url: 'https://app/assets?q=maria', headers: { Referer: 'x' } },
      user: { email: 'maria@hospital.org' },
      extra: { corpo: 'maria' },
      breadcrumbs: [{ message: 'maria' }],
      exception: { values: [{ value: 'erro de maria@hospital.org' }] },
      spans: [{ description: 'GET /api/v1/equipamentos?q=maria', data: { url: '?q=maria' } }],
    })

    expect(JSON.stringify(evento)).not.toContain('maria')
    expect(evento.spans[0].description).toBe('GET /api/v1/equipamentos')
  })
})
