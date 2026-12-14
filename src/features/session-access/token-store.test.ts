import { browserTokenStore, TOKEN_KEY } from './token-store'

describe('the token store', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the token in localStorage across stores, as across reloads', () => {
    browserTokenStore(localStorage).write('abc')
    expect(localStorage.getItem(TOKEN_KEY)).toBe('abc')
    expect(browserTokenStore(localStorage).read()).toBe('abc')
  })

  it('forgets the token', () => {
    const store = browserTokenStore(localStorage)
    store.write('abc')
    store.clear()
    expect(store.read()).toBeNull()
  })

  it('reads nothing and fails nothing when the browser refuses storage', () => {
    const refusing = {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('SecurityError') },
    }
    const store = browserTokenStore(refusing)
    expect(store.read()).toBeNull()
    expect(() => { store.write('abc'); store.clear() }).not.toThrow()
  })
})
