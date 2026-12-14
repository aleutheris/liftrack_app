import { useCallback, useState } from 'react'
import { EngineError, type EngineClient } from '../../engine-client'
import type { TokenStore } from './token-store'

/** Why a sign-in did not work: each says something different to the lifter (REQ-OR-260002). */
export type SignInProblem =
  | { readonly kind: 'wrong' }
  | { readonly kind: 'unreachable' }
  | { readonly kind: 'other'; readonly code: string }

export interface Session {
  /** The token, or null when the lifter must sign in. */
  readonly token: string | null
  /** Resolves to null once signed in, or to the problem that stopped it. */
  signIn(username: string, password: string): Promise<SignInProblem | null>
  /** Ends the token on the engine and forgets it here; forgotten even when the engine is out of reach. */
  signOut(): Promise<void>
  /** Forgets a token the engine no longer accepts (`UNAUTHENTICATED`), so sign-in is asked again. */
  forget(): void
}

export function useSession(client: EngineClient, store: TokenStore): Session {
  const [token, setToken] = useState<string | null>(() => store.read())

  const signIn = useCallback(async (username: string, password: string) => {
    try {
      const session = await client.signIn(username, password)
      store.write(session.token)
      setToken(session.token)
      return null
    } catch (error) {
      return problemOf(error)
    }
  }, [client, store])

  const forget = useCallback(() => {
    store.clear()
    setToken(null)
  }, [store])

  const signOut = useCallback(async () => {
    if (token) await client.signOut(token).catch(() => undefined)
    forget()
  }, [client, token, forget])

  return { token, signIn, signOut, forget }
}

function problemOf(error: unknown): SignInProblem {
  if (!(error instanceof EngineError)) throw error
  if (error.failure.kind === 'unreachable') return { kind: 'unreachable' }
  return error.failure.code === 'BAD_CREDENTIALS' ? { kind: 'wrong' } : { kind: 'other', code: error.failure.code }
}
