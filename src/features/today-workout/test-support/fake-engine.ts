import { vi } from 'vitest'
import { EngineError, type EngineClient, type SetEntry, type Today, type TreeGroup, type Workout, type WorkoutExercise } from '../../../engine-client'

export const DATE = '2026-12-14'
export const FILTERS = [{ id: 'upper', name: 'Upper' }, { id: 'legs', name: 'Legs' }, { id: 'all', name: 'All' }]

export function row(slot: number, id: string, extra: Partial<WorkoutExercise> = {}): WorkoutExercise {
  return {
    slot, group: 'legs', muscle: 'quads',
    exercise: { id, name: `Exercise ${id}`, cue: `Cue for ${id}`, pictures: [`${id}-1.webp`, `${id}-2.webp`] },
    sets: 4, reps: 10, repsMax: null, per: null, weightStep: 1, light: false, lastTime: null, saved: null,
    ...extra,
  }
}

export function workoutOf(filter: string, locked = false): Workout {
  return { date: DATE, filter, locked, exercises: [1, 2, 3, 4, 5, 6].map((n) => row(n, `${filter}-${n}`)) }
}

export const refusal = (code: string, message = '') => new EngineError({ kind: 'refused', code, message })
export const unreachable = () => new EngineError({ kind: 'unreachable', detail: 'TypeError' })

/** An engine in memory: sign-in with demo/demo, today and Generate; each call can be replaced. */
export function fakeEngine(overrides: Partial<EngineClient> = {}, stored: Workout | null = null) {
  let workout = stored
  const today = (): Today => ({
    date: DATE, suggestedFilter: 'upper', filters: FILTERS, workout,
    guide: { title: 'How to do the sets', sections: [
      { heading: 'The sets', table: null, items: ['Warm up first.'] },
      { heading: 'Weights', table: { columns: ['Set', 'Reps'], rows: [['1', '10']] }, items: null },
    ] },
  })
  const client: EngineClient = {
    signIn: vi.fn(async (username: string, password: string) => {
      if (username !== 'demo' || password !== 'demo') throw refusal('BAD_CREDENTIALS')
      return { token: 'token-1', username }
    }),
    signOut: vi.fn(async () => true),
    today: vi.fn(async () => today()),
    swapTree: vi.fn(async () => TREE),
    generate: vi.fn(async (_token: string, _date: string, filter: string) => {
      workout = workoutOf(filter)
      return workout
    }),
    swap: vi.fn(async (_token: string, _date: string, slot: number, exercise: string) => {
      const current = workout!
      const name = TREE.flatMap((g) => g.muscles.flatMap((m) => m.exercises)).find((e) => e.id === exercise)!.name
      workout = {
        ...current,
        exercises: current.exercises.map((r) => (r.slot === slot
          ? { ...r, exercise: { id: exercise, name, cue: '', pictures: [] } } : r)),
      }
      return workout
    }),
    save: vi.fn(async (_token: string, date: string, slot: number, entries: readonly SetEntry[]) => {
      const current = workout!
      workout = {
        ...current, locked: true,
        exercises: current.exercises.map((r) => (r.slot === slot ? { ...r, saved: { date, entries } } : r)),
      }
      return workout
    }),
    ...overrides,
  }
  return client
}

export const noPictures = () => null

/** Two groups; the first slots of `workoutOf('upper')` are upper-1 and upper-2, in legs and quads. */
export const TREE: readonly TreeGroup[] = [
  { id: 'legs', name: 'Legs', muscles: [
    { id: 'quads', name: 'Quads', exercises: [
      { id: 'upper-1', name: 'Exercise upper-1', parked: false },
      { id: 'goblet', name: 'Goblet squat', parked: true },
      { id: 'lunge', name: 'Lunge', parked: false },
    ] },
    { id: 'hams', name: 'Hamstrings', exercises: [{ id: 'curl', name: 'Leg curl', parked: false }] },
  ] },
  { id: 'core', name: 'Core', muscles: [{ id: 'front', name: 'Front', exercises: [{ id: 'plank', name: 'Plank', parked: false }] }] },
]
