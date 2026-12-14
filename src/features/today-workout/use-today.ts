import { useCallback, useEffect, useRef, useState } from 'react'
import type { EngineClient, SetEntry, Today, TreeGroup, Workout } from '../../engine-client'
import { describeFailure, isSignInLost } from './engine-failure'

export type TodayState =
  | { readonly status: 'loading' }
  | { readonly status: 'failed'; readonly message: string }
  | { readonly status: 'ready'; readonly today: Today }

type Ready = Extract<TodayState, { readonly status: 'ready' }>

export interface TodayActions {
  readonly state: TodayState
  readonly generating: boolean
  /** Why the last Generate failed, or null. */
  readonly generateProblem: string | null
  generate(filter: string): Promise<void>
  /** Resolves to null once stored, or to what the lifter should read. */
  save(slot: number, entries: SetEntry[]): Promise<string | null>
  /** The swap tree, fetched once; or what the lifter should read. */
  loadTree(): Promise<readonly TreeGroup[] | string>
  /** Resolves to null once swapped, or to what the lifter should read. */
  swap(slot: number, exercise: string): Promise<string | null>
  retry(): void
}

export const SIGN_IN_TO_SAVE = 'Sign in again, then Save: what you typed is still here.'
export const SIGN_IN_TO_SWAP = 'Sign in again, then Swap.'

/**
 * Takes one slot from the engine's answer to a save. Two saves can answer out of order, so an answer
 * changes only its own slot and never undoes another one.
 */
export function withSlot(current: Workout, answer: Workout, slot: number): Workout {
  return {
    ...current,
    locked: current.locked || answer.locked,
    exercises: current.exercises.map((row) => (row.slot === slot ? answer.exercises[slot - 1] ?? row : row)),
  }
}

/**
 * Today's page from the engine: what is stored for the phone's date, and Generate. A lost sign-in
 * calls `onSignInLost` and keeps what is on screen; with no token nothing is asked of the engine.
 */
export function useToday(client: EngineClient, token: string | null, date: string, onSignInLost: () => void): TodayActions {
  const [state, setState] = useState<TodayState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [generateProblem, setGenerateProblem] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let current = true
    client.today(token, date).then(
      (today) => { if (current) setState({ status: 'ready', today }) },
      (error: unknown) => {
        if (!current) return
        if (isSignInLost(error)) onSignInLost()
        else setState({ status: 'failed', message: describeFailure(error, date) })
      },
    )
    return () => { current = false }
  }, [client, token, date, attempt, onSignInLost])

  const generate = useCallback(async (filter: string) => {
    if (!token) return
    setGenerating(true)
    setGenerateProblem(null)
    try {
      const workout = await client.generate(token, date, filter)
      // Generate is offered only on a page that has loaded, so the page is ready here.
      setState((previous) => ({ status: 'ready', today: { ...(previous as Ready).today, workout } }))
    } catch (error) {
      if (isSignInLost(error)) onSignInLost()
      else setGenerateProblem(describeFailure(error, date))
    } finally {
      setGenerating(false)
    }
  }, [client, token, date, onSignInLost])

  /** Runs one change to a slot and puts the engine's answer for that slot on the page. */
  const change = useCallback(async (slot: number, signInAgain: string, call: (token: string) => Promise<Workout>) => {
    if (!token) return signInAgain
    try {
      const answer = await call(token)
      // Save and Swap are offered only on an exercise of a loaded workout.
      setState((previous) => {
        const today = (previous as Ready).today
        return { status: 'ready', today: { ...today, workout: withSlot(today.workout!, answer, slot) } }
      })
      return null
    } catch (error) {
      if (!isSignInLost(error)) return describeFailure(error, date)
      onSignInLost()
      return signInAgain
    }
  }, [token, date, onSignInLost])

  const save = useCallback((slot: number, entries: SetEntry[]) =>
    change(slot, SIGN_IN_TO_SAVE, (t) => client.save(t, date, slot, entries)), [change, client, date])

  const swap = useCallback((slot: number, exercise: string) =>
    change(slot, SIGN_IN_TO_SWAP, (t) => client.swap(t, date, slot, exercise)), [change, client, date])

  // The tree changes only with a deploy of the settings, so one fetch serves the whole visit.
  const tree = useRef<readonly TreeGroup[] | null>(null)
  const loadTree = useCallback(async () => {
    if (tree.current) return tree.current
    if (!token) return SIGN_IN_TO_SWAP
    try {
      tree.current = await client.swapTree(token)
      return tree.current
    } catch (error) {
      if (!isSignInLost(error)) return describeFailure(error, date)
      onSignInLost()
      return SIGN_IN_TO_SWAP
    }
  }, [client, token, date, onSignInLost])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { state, generating, generateProblem, generate, save, loadTree, swap, retry }
}
