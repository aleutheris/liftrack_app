/**
 * "3 sets × 8–12 reps per leg", in pieces, so the view can enlarge the two numbers:
 * `sets` and `reps` are the numbers; each `…Unit` is the words that follow one.
 */
interface PrescriptionText {
  readonly sets: string
  readonly setsUnit: string
  readonly reps: string
  readonly repsUnit: string
}

function counted(count: number, word: string): string {
  return count === 1 ? word : `${word}s`
}

/** What the engine prescribes for a slot: `per` names the side a count is for, such as "leg". */
interface PrescriptionInput {
  readonly sets: number
  readonly reps: { readonly min: number; readonly max: number }
  readonly per?: string
}

export function describePrescription({ sets, reps, per }: PrescriptionInput): PrescriptionText {
  const single = reps.min === reps.max
  return {
    sets: String(sets),
    setsUnit: counted(sets, 'set'),
    reps: single ? String(reps.min) : `${reps.min}–${reps.max}`,
    repsUnit: counted(reps.max, 'rep') + (per ? ` per ${per}` : ''),
  }
}
