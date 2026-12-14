import type { SetEntry, WorkoutExercise } from '../../engine-client'

/** One entry as typed: text, so "62." can be typed on the way to "62.5". An empty weight is bodyweight. */
export interface Draft {
  readonly reps: string
  readonly weight: string
}

export const MAX_ENTRIES = 2

/** Text for a weight, without float noise: 62.5, not 62.50000001. */
export function weightText(weight: number | null): string {
  return weight === null ? '' : String(Math.round(weight * 100) / 100)
}

const draftOf = (entry: SetEntry): Draft => ({ reps: String(entry.reps), weight: weightText(entry.weight) })

/**
 * Where logging starts (REQ-FR-260004): today's save, to correct it; otherwise the default reps and
 * last time's weight. The weight stays empty the first time.
 */
export function initialDrafts(row: WorkoutExercise): readonly Draft[] {
  if (row.saved) return row.saved.entries.map(draftOf)
  return [{ reps: String(row.reps), weight: weightText(row.lastTime?.entries[0]?.weight ?? null) }]
}

/** The drop-set entry to add: last time's, or else a copy of the first entry to adjust. */
export function dropDraft(row: WorkoutExercise, first: Draft): Draft {
  const last = row.lastTime?.entries[1]
  return last ? draftOf(last) : first
}

/** Reps one up or down; never below 1. Unreadable text starts again from 1. */
export function stepReps(text: string, delta: number): string {
  const reps = Number.parseInt(text, 10)
  return String(Math.max(1, (Number.isFinite(reps) ? reps : 0) + delta))
}

/** The weight one step up or down. Down to nothing leaves it empty (bodyweight); up from empty gives one step. */
export function stepWeight(text: string, delta: number, step: number): string {
  const weight = text.trim() === '' ? 0 : Number(text)
  const next = (Number.isFinite(weight) ? weight : 0) + delta * step
  return next > 0 ? weightText(next) : ''
}

/** The entries to send, or null while one cannot be saved: reps a whole number from 1, a weight above 0 or empty. */
export function entriesOf(drafts: readonly Draft[]): SetEntry[] | null {
  const entries = drafts.map(({ reps, weight }) => ({
    reps: /^\d+$/.test(reps.trim()) ? Number(reps) : NaN,
    weight: weight.trim() === '' ? null : Number(weight.replace(',', '.')),
  }))
  const valid = entries.every((e) => e.reps >= 1 && (e.weight === null || (Number.isFinite(e.weight) && e.weight > 0)))
  return valid ? entries : null
}
