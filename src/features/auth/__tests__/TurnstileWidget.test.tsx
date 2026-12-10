import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const config = vi.hoisted(() => ({ authConfig: { turnstileSiteKey: '' } }))
vi.mock('@/lib/auth-config', () => config)

import { TurnstileWidget } from '../components/TurnstileWidget'

afterEach(() => {
  config.authConfig.turnstileSiteKey = ''
})

describe('TurnstileWidget', () => {
  it('sem chave não renderiza nada e não carrega script de terceiros', () => {
    const append = vi.spyOn(document.head, 'appendChild')
    const { container } = render(<TurnstileWidget onToken={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
    expect(append).not.toHaveBeenCalled()
    append.mockRestore()
  })

  it('com chave carrega o script do Cloudflare e mostra o contêiner', () => {
    config.authConfig.turnstileSiteKey = '0x4AAAAAAA-public'
    const append = vi.spyOn(document.head, 'appendChild')
    render(<TurnstileWidget onToken={vi.fn()} />)
    expect(screen.getByTestId('turnstile')).toBeInTheDocument()
    const added = append.mock.calls.map(([node]) => node as HTMLScriptElement).find((node) => node.tagName === 'SCRIPT')
    expect(added?.src).toMatch(/^https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js/)
    append.mockRestore()
  })
})
