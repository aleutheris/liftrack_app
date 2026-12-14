import { describe, expect, it, vi } from 'vitest'
import { createEngineClient, localDate, QUERIES } from './engine-client'
import { EngineError } from './request'

const URL_ = 'https://engine.example/api'

function answering(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))
}

function sent(fetcher: ReturnType<typeof answering>) {
  const [url, init] = fetcher.mock.calls[0]!
  return { url, headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) }
}

async function failure(promise: Promise<unknown>): Promise<EngineError> {
  const error = await promise.then(() => null, (e: unknown) => e)
  expect(error).toBeInstanceOf(EngineError)
  return error as EngineError
}

describe('the engine client', () => {
  it('signs in without a token and returns the session', async () => {
    const fetcher = answering({ data: { signIn: { token: 't', username: 'demo' } } })
    const session = await createEngineClient(URL_, fetcher).signIn('demo', 'demo')
    expect(session).toEqual({ token: 't', username: 'demo' })
    const request = sent(fetcher)
    expect(request.url).toBe(URL_)
    expect(request.headers.Authorization).toBeUndefined()
    expect(request.body).toEqual({ query: QUERIES.signIn, variables: { username: 'demo', password: 'demo' } })
  })

  it.each([
    ['signOut', (c: ReturnType<typeof createEngineClient>) => c.signOut('tok'), {}],
    ['today', (c: ReturnType<typeof createEngineClient>) => c.today('tok', '2026-12-14'), { date: '2026-12-14' }],
    ['swapTree', (c: ReturnType<typeof createEngineClient>) => c.swapTree('tok'), {}],
    ['generate', (c: ReturnType<typeof createEngineClient>) => c.generate('tok', '2026-12-14', 'legs'),
      { date: '2026-12-14', filter: 'legs' }],
    ['swap', (c: ReturnType<typeof createEngineClient>) => c.swap('tok', '2026-12-14', 3, 'plank'),
      { date: '2026-12-14', slot: 3, exercise: 'plank' }],
    ['save', (c: ReturnType<typeof createEngineClient>) => c.save('tok', '2026-12-14', 2, [{ reps: 6, weight: 60 }]),
      { date: '2026-12-14', slot: 2, entries: [{ reps: 6, weight: 60 }] }],
  ] as const)('%s sends its query, its variables and the token', async (field, call, variables) => {
    const fetcher = answering({ data: { [field]: 'the answer' } })
    expect(await call(createEngineClient(URL_, fetcher))).toBe('the answer')
    const request = sent(fetcher)
    expect(request.headers.Authorization).toBe('Bearer tok')
    expect(request.body).toEqual({ query: QUERIES[field], variables })
  })

  it('turns a refusal into its contract code', async () => {
    const fetcher = answering({ data: null, errors: [{ message: 'sign in first', extensions: { code: 'UNAUTHENTICATED' } }] })
    const error = await failure(createEngineClient(URL_, fetcher).today('old', '2026-12-14'))
    expect(error.code).toBe('UNAUTHENTICATED')
    expect(error.failure).toEqual({ kind: 'refused', code: 'UNAUTHENTICATED', message: 'sign in first' })
    expect(error.message).toBe('UNAUTHENTICATED: sign in first')
  })

  it('names an error without a code UNKNOWN, so it can still be reported', async () => {
    const error = await failure(createEngineClient(URL_, answering({ errors: [{}] })).swapTree('t'))
    expect(error.failure).toEqual({ kind: 'refused', code: 'UNKNOWN', message: '' })
  })

  it('treats a network failure as unreachable, with no code', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => { throw new TypeError('Failed to fetch') })
    const error = await failure(createEngineClient(URL_, fetcher).swapTree('t'))
    expect(error.code).toBeNull()
    expect(error.failure).toEqual({ kind: 'unreachable', detail: 'TypeError' })
    expect(error.message).toBe('engine unreachable: TypeError')
  })

  it('treats something thrown that is not an error as a network error', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => { throw 'odd' })
    expect((await failure(createEngineClient(URL_, fetcher).swapTree('t'))).failure).toEqual(
      { kind: 'unreachable', detail: 'network error' })
  })

  it('gives up on a request after the timeout', async () => {
    const fetcher = vi.fn<typeof fetch>((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
    }))
    const error = await failure(createEngineClient(URL_, fetcher, 20).swapTree('t'))
    expect(error.failure).toEqual({ kind: 'unreachable', detail: 'TimeoutError' })
  })

  it('treats an answer that is not GraphQL as unreachable', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response('<html>Bad gateway</html>', { status: 502 }))
    expect((await failure(createEngineClient(URL_, fetcher).swapTree('t'))).failure).toEqual(
      { kind: 'unreachable', detail: 'HTTP 502 without a GraphQL answer' })
  })

  it('treats an answer with no data as unreachable', async () => {
    expect((await failure(createEngineClient(URL_, answering({ data: {} })).swapTree('t'))).failure.kind).toBe('unreachable')
    expect((await failure(createEngineClient(URL_, answering({})).swapTree('t'))).failure.kind).toBe('unreachable')
  })

  it('uses the browser fetch when none is given', async () => {
    const browserFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"data":{"signOut":true}}'))
    expect(await createEngineClient(URL_).signOut('t')).toBe(true)
    browserFetch.mockRestore()
  })
})

describe('the phone date', () => {
  it('is the local calendar date, padded', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDate(new Date(2026, 11, 14, 0, 1))).toBe('2026-12-14')
  })
})
