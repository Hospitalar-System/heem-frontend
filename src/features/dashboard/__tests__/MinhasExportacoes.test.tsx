import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { ListaDeExportacoes } from '../components/ListaDeExportacoes'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn() } }))

const item = { id: 'e-1', conteudo: 'indicadores', formato: 'pdf', tema: 'estoque_compras', status: 'concluido', solicitadoEm: '2026-12-08T12:00:00Z', urlDownload: 'https://storage.test/a.pdf' }
const responder = (itens: object[]) => vi.mocked(apiClient.get).mockResolvedValue({ data: itens, headers: { 'x-total-count': String(itens.length) } } as never)
const Providers = ({ url, children }: PropsWithChildren<{ url: string }>) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[url]}>{children}</MemoryRouter></QueryClientProvider>

describe('Minhas exportações (Story 39.2)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lista o relatório com o tema, a situação e o link para baixar', async () => {
    responder([item, { id: 'e-2', conteudo: 'laudo_ot', formato: 'pdf', status: 'falhou', solicitadoEm: '2026-12-07T12:00:00Z', urlDownload: null }])
    render(<ListaDeExportacoes />, { wrapper: ({ children }) => <Providers url="/x">{children}</Providers> })
    expect(await screen.findByRole('link', { name: 'Baixar Indicadores · Estoque e compras em PDF' })).toHaveAttribute('href', 'https://storage.test/a.pdf')
    expect(screen.getByText('Laudo da OT')).toBeInTheDocument()
    expect(screen.getByText('Falhou')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Baixar Laudo/ })).not.toBeInTheDocument()
  })

  it('pede a página 0 do servidor na primeira tela e a 1 na segunda, filtrando o tipo', async () => {
    responder([item])
    const view = render(<ListaDeExportacoes conteudo="indicadores" />, { wrapper: ({ children }) => <Providers url="/x">{children}</Providers> })
    await screen.findByRole('link', { name: /Baixar/ })
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/exportacoes', { params: { conteudo: 'indicadores', pagina: 0, tamanho: 25 } })
    view.unmount()
    render(<ListaDeExportacoes />, { wrapper: ({ children }) => <Providers url="/x?pagina=2">{children}</Providers> })
    await screen.findByRole('link', { name: /Baixar/ })
    expect(apiClient.get).toHaveBeenCalledWith('/relatorios/exportacoes', { params: { pagina: 1, tamanho: 25 } })
  })
})
