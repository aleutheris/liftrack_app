import type { SetEntry } from '../../engine-client'

/** "10 × 60 kg", "6 × 60 kg + 4 × 50 kg", or "12 reps" for a bodyweight set. */
export function describeLogged(entries: readonly SetEntry[]): string {
  return entries.map(({ reps, weight }) => (weight === null ? `${reps} reps` : `${reps} × ${weight} kg`)).join(' + ')
}
