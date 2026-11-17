// The content file formats of ADR-260008, as written by hand in content/. Values only take these
// types after validateContent has passed them; nothing else makes the cast safe.

export const PER_SIDES = ['leg', 'arm', 'side'] as const

/** The values of an exercise's optional `load` (ICR-260006); only `light` so far. */
export const LOADS = ['light'] as const

/** A single rep count, or a `{ min, max }` range. */
export type RawReps = number | { readonly min: number; readonly max: number }

/** An entry of content/exercises.json. */
export interface RawExercise {
  readonly name: string
  /** A slug of content/exercise-groups.json; absent until the exercise is classified. */
  readonly group?: string
  readonly cue?: string
  /** `light` shows a "Light weight only" badge by the name (ICR-260006); absent means no badge. */
  readonly load?: (typeof LOADS)[number]
  /** Up to two file names in content/pictures/, in order; absent until a photo is added. */
  readonly pictures?: readonly string[]
}

/** content/exercises.json: exercise slug → exercise. */
export type RawCatalogue = Readonly<Record<string, RawExercise>>

/** An entry of content/exercise-groups.json — just a display name; extra info about an exercise. */
export interface RawGroup {
  readonly name: string
}

/** content/exercise-groups.json: group slug → group. */
export type RawGroupCatalogue = Readonly<Record<string, RawGroup>>

/** An entry of content/picture-credits.json: who made a picture, its license, and where it came from. */
export interface RawPictureCredit {
  readonly author: string
  readonly license: string
  readonly licenseUrl: string
  readonly source: string
}

/** content/picture-credits.json: picture file name → credit; a picture without one is the owner's own. */
export type RawCredits = Readonly<Record<string, RawPictureCredit>>

/** A row of a planned workout; `exercise` is a slug of content/exercises.json. */
export interface RawRow {
  readonly exercise: string
  readonly sets: number
  readonly reps: RawReps
  readonly per?: (typeof PER_SIDES)[number]
}

export interface RawWorkout {
  readonly id: string
  readonly name: string
  readonly exercises: readonly RawRow[]
}

/** content/plan.json: the planned workouts in paging order. */
export interface RawPlan {
  readonly workouts: readonly RawWorkout[]
}

/** A section of content/guide.json: a heading and either a table or a list of short lines. */
export interface RawGuideSection {
  readonly heading: string
  readonly table?: { readonly columns: readonly string[]; readonly rows: readonly (readonly string[])[] }
  readonly items?: readonly string[]
}

/** content/guide.json: the sets guide shown on every workout (ICR-260005); optional. */
export interface RawGuide {
  readonly title: string
  readonly sections: readonly RawGuideSection[]
}
