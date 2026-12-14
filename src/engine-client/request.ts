// One GraphQL request to the engine, and the two ways it can fail: the engine was not reached (or
// did not answer in time), or it answered with a refusal carrying the contract's error code.

/** How long a request may take before it counts as failed (REQ-QR-260002). */
export const TIMEOUT_MS = 10_000

export type EngineFailure =
  | { readonly kind: 'unreachable'; readonly detail: string }
  | { readonly kind: 'refused'; readonly code: string; readonly message: string }

export class EngineError extends Error {
  readonly failure: EngineFailure

  constructor(failure: EngineFailure) {
    super(failure.kind === 'refused' ? `${failure.code}: ${failure.message}` : `engine unreachable: ${failure.detail}`)
    this.name = 'EngineError'
    this.failure = failure
  }

  /** The contract's error code, or null when the engine was not reached. */
  get code(): string | null {
    return this.failure.kind === 'refused' ? this.failure.code : null
  }
}

export interface Transport {
  readonly url: string
  readonly fetch: typeof fetch
  readonly timeoutMs: number
}

interface GraphQLAnswer {
  data?: Record<string, unknown> | null
  errors?: { message?: string; extensions?: { code?: string } }[]
}

/** Posts one query and returns the value of its one top-level field. */
export async function request<T>(
  transport: Transport,
  query: string,
  variables: Record<string, unknown>,
  token: string | null,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  let response: Response
  try {
    response = await transport.fetch(transport.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(transport.timeoutMs),
    })
  } catch (error) {
    throw new EngineError({ kind: 'unreachable', detail: error instanceof Error ? error.name : 'network error' })
  }
  const answer = await readAnswer(response)
  const first = answer.errors?.[0]
  if (first) {
    throw new EngineError({ kind: 'refused', code: first.extensions?.code ?? 'UNKNOWN', message: first.message ?? '' })
  }
  const data = answer.data ?? {}
  const field = Object.keys(data)[0]
  if (field === undefined) throw new EngineError({ kind: 'unreachable', detail: 'an answer with no data' })
  return data[field] as T
}

async function readAnswer(response: Response): Promise<GraphQLAnswer> {
  try {
    return (await response.json()) as GraphQLAnswer
  } catch {
    throw new EngineError({ kind: 'unreachable', detail: `HTTP ${response.status} without a GraphQL answer` })
  }
}
