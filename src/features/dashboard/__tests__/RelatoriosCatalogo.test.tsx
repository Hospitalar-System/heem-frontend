import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/axios'
import { clearAuthSession, setAuthSession } from '@/features/auth/session'
import { EXPORT_CONTENTS } from '../api/reports'
import { CATALOGO } from '../components/reports-catalog'
import { RelatorioPage } from '../pages/RelatorioPage'
import { RelatoriosPage } from '../pages/RelatoriosPage'

vi.mock('@/lib/axios', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@/components/layout/AdminPageShell', () => ({ AdminPageShell: ({ children }: PropsWithChildren) => <main>{children}</main> }))

const abrir = (url: string) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/reports/relatorios" element={<RelatoriosPage />} />
        <Route path="/reports/relatorios/:tipo" element={<RelatorioPage />} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>,
)

const filtro = (nome: string) => screen.queryByRole(nome.startsWith('Data') ? 'button' : 'combobox', { name: nome })

describe('Catálogo de relatórios (Story 39.2)', () => {
  beforeEach(() => {
    clearAuthSession()
    setAuthSession('token', { id: 'u', name: 'Ana', roles: ['admin_cliente'], tenantId: 't' })
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] } as never)
  })

  it('tem exatamente um cartão para cada tipo de exportação, para um tipo novo não ficar sem cartão', () => {
    const tipos = CATALOGO.flatMap((g) => g.cartoes).flatMap((c) => (c.conteudo ? [c.conteudo] : []))
    expect([...tipos].sort()).toEqual([...EXPORT_CONTENTS].sort())
  })

  it('agrupa por tema e leva os documentos de um item só para a lista', () => {
    abrir('/reports/relatorios')
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Chamados e OTs', 'Equipamentos', 'Estoque e compras', 'Custos e contratos', 'Equipe e indicadores'])
    expect(screen.getByRole('link', { name: /Comprovante do chamado/ })).toHaveAttribute('href', '/tickets')
    expect(screen.getByRole('link', { name: /Laudo da OT/ })).toHaveAttribute('href', '/work-orders')
    expect(screen.getByRole('link', { name: /Dossiê do equipamento/ })).toHaveAttribute('href', '/assets')
  })

  it.each([
    ['chamados', ['Data inicial', 'Hospital', 'Setor'], []],
    ['posicao_parque', ['Hospital', 'Setor', 'Data de referência'], ['Data inicial']],
    ['produtividade', ['Data inicial', 'Hospital', 'Técnico'], ['Setor']],
    ['campanha', ['Hospital', 'Campanha'], ['Data inicial', 'Setor']],
  ])('a página de %s mostra só os filtros que o relatório usa', (tipo, presentes, ausentes) => {
    abrir(`/reports/relatorios/${tipo}`)
    for (const nome of presentes) expect(filtro(nome)).toBeInTheDocument()
    for (const nome of ausentes) expect(filtro(nome)).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Conteúdo da exportação' })).not.toBeInTheDocument()
    for (const nome of ['Exportar Excel', 'Exportar CSV', 'Exportar PDF']) expect(screen.getByRole('button', { name: nome })).toBeInTheDocument()
  })

  it('tipo desconhecido volta ao catálogo', () => {
    abrir('/reports/relatorios/inexistente')
    expect(screen.getByRole('heading', { name: 'Equipe e indicadores' })).toBeInTheDocument()
  })
})
