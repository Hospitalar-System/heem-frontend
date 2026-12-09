import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/theme-provider'
import { buscar, normalizar } from '../content/busca'
import { HeroProduto } from '../components/HeroProduto'

function montar(onAgendar = vi.fn()) {
  render(<ThemeProvider><MemoryRouter><HeroProduto onAgendar={onAgendar} /></MemoryRouter></ThemeProvider>)
  return { onAgendar, campo: screen.getByRole('combobox', { name: 'Buscar na página' }) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('busca local', () => {
  it('ignora acento e caixa', () => {
    expect(normalizar('  PEÇA ')).toBe('peca')
    expect(buscar('PECAS').map((d) => d.id)).toEqual(buscar('peças').map((d) => d.id))
    expect(buscar('peças').length).toBeGreaterThan(0)
  })

  it('devolve no máximo 3 sugestões e nada para consulta curta ou desconhecida', () => {
    expect(buscar('estoque').length).toBeLessThanOrEqual(3)
    expect(buscar('e')).toEqual([])
    expect(buscar('xyzzy')).toEqual([])
  })

  it('não promete o que não existe', () => {
    const nomes = buscar('predição').concat(buscar('calibração'), buscar('tecnovigilância'))
    expect(nomes).toEqual([])
  })
})

describe('caixa de pergunta digitável (Story 48.3)', () => {
  it('vazia: Enter mantém o comportamento de agendar com o interesse do chip', async () => {
    const user = userEvent.setup()
    const { onAgendar, campo } = montar()
    await user.click(campo)
    await user.keyboard('{Enter}')
    expect(onAgendar).toHaveBeenCalledWith('chamado', 'caixa-de-pergunta')
  })

  it('digitar mostra a lista com até 3 sugestões e o lugar de cada uma', async () => {
    const user = userEvent.setup()
    const { campo } = montar()
    await user.type(campo, 'estoque')
    expect(campo).toHaveAttribute('aria-expanded', 'true')
    const opcoes = screen.getAllByRole('option')
    expect(opcoes.length).toBeGreaterThan(0)
    expect(opcoes.length).toBeLessThanOrEqual(3)
    expect(opcoes[0]).toHaveTextContent('Na prática')
  })

  it('setas movem a opção ativa, Enter confirma e Esc fecha', async () => {
    const user = userEvent.setup()
    const { campo } = montar()
    await user.type(campo, 'estoque')
    await user.keyboard('{ArrowDown}')
    const opcoes = screen.getAllByRole('option')
    expect(opcoes[0]).toHaveAttribute('aria-selected', 'true')
    expect(campo).toHaveAttribute('aria-activedescendant', opcoes[0].id)
    await user.keyboard('{Escape}')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(campo).toHaveValue('estoque')
  })

  it('escolher um painel do hero troca o chip ativo e anuncia o destino', async () => {
    const user = userEvent.setup()
    const { campo } = montar()
    await user.type(campo, 'atrasada')
    await user.click(screen.getAllByRole('option').find((o) => o.textContent?.includes('No painel do hero')) as HTMLElement)
    expect(screen.getByRole('tab', { name: 'Ver ordens atrasadas' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Levando você para Ver ordens atrasadas.')
    expect(campo).toHaveValue('')
  })

  it('escolher um card da pilha rola até ele e dá contorno temporário', async () => {
    const rolar = vi.fn()
    Element.prototype.scrollIntoView = rolar
    const alvo = document.createElement('div')
    alvo.id = 'pratica-estoque'
    document.body.appendChild(alvo)
    const user = userEvent.setup()
    const { campo } = montar()
    await user.type(campo, 'estoque')
    await user.click(screen.getAllByRole('option').find((o) => o.textContent?.includes('Na prática')) as HTMLElement)
    expect(rolar).toHaveBeenCalled()
    expect(alvo).toHaveAttribute('data-destaque', 'true')
    alvo.remove()
  })

  it('sem resultado: avisa, repete a frase de privacidade e leva ao formulário', async () => {
    const user = userEvent.setup()
    const { onAgendar, campo } = montar()
    await user.type(campo, 'xyzzy')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('alert')).toHaveTextContent('Não encontrei isso por aqui.')
    expect(screen.getByText('O que você digitou não é enviado. Só vai o que você escrever no formulário e enviar.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Falar com a gente' }))
    expect(onAgendar).toHaveBeenCalledWith(undefined, 'caixa-de-pergunta')
  })

  it('nada digitado vai para a rede nem para o armazenamento', async () => {
    const fetchEspiao = vi.fn()
    vi.stubGlobal('fetch', fetchEspiao)
    const user = userEvent.setup()
    const { campo } = montar()
    const antes = JSON.stringify({ ...window.localStorage })
    await user.type(campo, 'estoque{Enter}')
    expect(fetchEspiao).not.toHaveBeenCalled()
    expect(JSON.stringify({ ...window.localStorage })).toBe(antes)
    expect(document.cookie).toBe('')
    vi.unstubAllGlobals()
  })
})
