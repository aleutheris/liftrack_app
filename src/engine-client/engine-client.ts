// The one seam between the app and the engine: a typed call per field of the contract. The app
// sends the phone's local date with each call about today's workout (engine ADR-260001).

import { request, TIMEOUT_MS, type Transport } from './request'
import type { Session, SetEntry, Today, TreeGroup, Workout } from './types'

const WORKOUT = `date filter locked exercises {
  slot group muscle exercise { id name cue pictures } sets reps repsMax per weightStep light
  lastTime { date entries { reps weight } } saved { date entries { reps weight } } }`

export const QUERIES = {
  signIn: 'mutation SignIn($username: String!, $password: String!) { signIn(username: $username, password: $password) { token username } }',
  signOut: 'mutation SignOut { signOut }',
  today: `query Today($date: Date!) { today(date: $date) { date suggestedFilter filters { id name } workout { ${WORKOUT} } guide { title sections { heading items table { columns rows } } } } }`,
  swapTree: 'query SwapTree { swapTree { id name muscles { id name exercises { id name parked } } } }',
  generate: `mutation Generate($date: Date!, $filter: ID!) { generate(date: $date, filter: $filter) { ${WORKOUT} } }`,
  swap: `mutation Swap($date: Date!, $slot: Int!, $exercise: ID!) { swap(date: $date, slot: $slot, exercise: $exercise) { ${WORKOUT} } }`,
  save: `mutation Save($date: Date!, $slot: Int!, $entries: [SetEntryInput!]!) { save(date: $date, slot: $slot, entries: $entries) { ${WORKOUT} } }`,
} as const

export interface EngineClient {
  signIn(username: string, password: string): Promise<Session>
  signOut(token: string): Promise<boolean>
  today(token: string, date: string): Promise<Today>
  swapTree(token: string): Promise<readonly TreeGroup[]>
  generate(token: string, date: string, filter: string): Promise<Workout>
  swap(token: string, date: string, slot: number, exercise: string): Promise<Workout>
  save(token: string, date: string, slot: number, entries: readonly SetEntry[]): Promise<Workout>
}

export function createEngineClient(url: string, fetcher: typeof fetch = fetch, timeoutMs = TIMEOUT_MS): EngineClient {
  // Bound, so a browser's fetch is never called with another `this`.
  const transport: Transport = { url, fetch: (input, init) => fetcher(input, init), timeoutMs }
  return {
    signIn: (username, password) => request(transport, QUERIES.signIn, { username, password }, null),
    signOut: (token) => request(transport, QUERIES.signOut, {}, token),
    today: (token, date) => request(transport, QUERIES.today, { date }, token),
    swapTree: (token) => request(transport, QUERIES.swapTree, {}, token),
    generate: (token, date, filter) => request(transport, QUERIES.generate, { date, filter }, token),
    swap: (token, date, slot, exercise) => request(transport, QUERIES.swap, { date, slot, exercise }, token),
    save: (token, date, slot, entries) => request(transport, QUERIES.save, { date, slot, entries }, token),
  }
}

/** The phone's local calendar date, written YYYY-MM-DD, as the engine expects it. */
export function localDate(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
