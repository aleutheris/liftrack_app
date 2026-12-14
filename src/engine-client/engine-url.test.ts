import { describe, expect, it } from 'vitest'
import { checkEngineUrl, contentSecurityPolicy } from './engine-url'

describe('the engine address the build accepts', () => {
  it.each(['https://engine.liftrack.eu/api', 'http://localhost:5675/api', 'http://127.0.0.1:5675/api'])(
    'accepts %s',
    (url) => expect(checkEngineUrl(url)).toBe(url),
  )

  it.each([
    ['http://engine.liftrack.eu/api', 'must start with https://'],
    ['http://nucubuntunl:5675/api', 'must start with https://'],
    ['ftp://engine.liftrack.eu', 'must start with https://'],
    ['engine.liftrack.eu/api', 'is not an address'],
    ['', 'is not set'],
    [undefined, 'is not set'],
  ])('refuses %s', (url, message) => {
    expect(() => checkEngineUrl(url)).toThrow(message)
  })
})

describe('the content security policy', () => {
  const policy = contentSecurityPolicy('https://engine.liftrack.eu/api')
  const directives = new Map(policy.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1).join(' ')]))

  it("lets the page talk to the engine's origin and nothing else", () => {
    expect(directives.get('connect-src')).toBe('https://engine.liftrack.eu')
  })

  it('runs scripts and styles from the site only, so inline handlers and eval are refused', () => {
    expect(directives.get('script-src')).toBe("'self'")
    expect(directives.get('style-src')).toBe("'self'")
    expect(policy).not.toMatch(/unsafe-(inline|eval)/)
  })

  it('takes a local engine with its port', () => {
    expect(contentSecurityPolicy('http://localhost:5675/api')).toContain('connect-src http://localhost:5675;')
  })
})
