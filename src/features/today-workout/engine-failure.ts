import { EngineError } from '../../engine-client'

/**
 * What the lifter reads when a call to the engine fails, with a short code to report it by
 * (REQ-OR-260002). `UNAUTHENTICATED` never gets here: it asks for sign-in instead.
 */
export function describeFailure(error: unknown, date: string): string {
  if (!(error instanceof EngineError)) throw error
  const { failure } = error
  if (failure.kind === 'unreachable') return "Couldn't reach the engine. Check the connection and try again. (UNREACHABLE)"
  if (failure.code === 'BAD_DATE') return `The engine refused today's date, ${date}. Check the phone's date. (BAD_DATE)`
  return `The engine refused: ${failure.message} (${failure.code})`
}

export function isSignInLost(error: unknown): boolean {
  return error instanceof EngineError && error.code === 'UNAUTHENTICATED'
}
