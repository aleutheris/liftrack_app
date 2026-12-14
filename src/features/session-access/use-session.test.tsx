import { act, renderHook } from '@testing-library/react'
import { vi } from 'vitest'
import { EngineError, type EngineClient } from '../../engine-client'
import type { TokenStore } from './token-store'
import { useSession } from './use-session'

function memoryStore(initial: string | null = null): TokenStore & { value: string | null } {
  const store = {
    value: initial,
    read: () => store.value,
    write: (t: string) => { store.value = t },
    clear: () => { store.value = null },
  }
  return store
}

function client(overrides: Partial<EngineClient>): EngineClient {
  return { signIn: vi.fn(), signOut: vi.fn(async () => true), ...overrides } as unknown as EngineClient
}

const refused = (code: string) => new EngineError({ kind: 'refused', code, message: '' })

describe('the session', () => {
  it('starts signed in when the phone holds a token', () => {
    const { result } = renderHook(() => useSession(client({}), memoryStore('kept')))
    expect(result.current.token).toBe('kept')
  })

  it('signs in, keeps the token and reports no problem', async () => {
    const store = memoryStore()
    const engine = client({ signIn: vi.fn(async () => ({ token: 'new', username: 'demo' })) })
    const { result } = renderHook(() => useSession(engine, store))
    expect(result.current.token).toBeNull()
    await act(async () => expect(await result.current.signIn('demo', 'demo')).toBeNull())
    expect(result.current.token).toBe('new')
    expect(store.value).toBe('new')
  })

  it.each([
    [refused('BAD_CREDENTIALS'), { kind: 'wrong' }],
    [new EngineError({ kind: 'unreachable', detail: 'TypeError' }), { kind: 'unreachable' }],
    [refused('UNKNOWN'), { kind: 'other', code: 'UNKNOWN' }],
  ])('turns a failed sign-in into a problem the lifter can act on', async (error, problem) => {
    const { result } = renderHook(() => useSession(client({ signIn: vi.fn(async () => { throw error }) }), memoryStore()))
    await act(async () => expect(await result.current.signIn('demo', 'x')).toEqual(problem))
    expect(result.current.token).toBeNull()
  })

  it('lets a programming error through rather than calling it a sign-in problem', async () => {
    const { result } = renderHook(() => useSession(client({ signIn: vi.fn(async () => { throw new TypeError('bug') }) }), memoryStore()))
    await expect(result.current.signIn('demo', 'demo')).rejects.toThrow('bug')
  })

  it('signs out on the engine and forgets the token', async () => {
    const store = memoryStore('kept')
    const engine = client({})
    const { result } = renderHook(() => useSession(engine, store))
    await act(() => result.current.signOut())
    expect(engine.signOut).toHaveBeenCalledWith('kept')
    expect(result.current.token).toBeNull()
    expect(store.value).toBeNull()
  })

  it('forgets the token even when the engine cannot be told', async () => {
    const engine = client({ signOut: vi.fn(async () => { throw new EngineError({ kind: 'unreachable', detail: 'x' }) }) })
    const { result } = renderHook(() => useSession(engine, memoryStore('kept')))
    await act(() => result.current.signOut())
    expect(result.current.token).toBeNull()
  })

  it('signing out with no token asks nothing of the engine', async () => {
    const engine = client({})
    const { result } = renderHook(() => useSession(engine, memoryStore()))
    await act(() => result.current.signOut())
    expect(engine.signOut).not.toHaveBeenCalled()
  })

  it('forgets a token the engine no longer accepts', () => {
    const store = memoryStore('stale')
    const { result } = renderHook(() => useSession(client({}), store))
    act(() => result.current.forget())
    expect(result.current.token).toBeNull()
    expect(store.value).toBeNull()
  })
})
