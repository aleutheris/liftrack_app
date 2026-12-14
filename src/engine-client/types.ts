// The shapes of the engine's GraphQL contract (`liftrack-graphql-contract` 1.1.0, in liftrack_engine).
// Only this module knows them; a change to the contract is an ICR in the engine's governance.

export interface SetEntry {
  readonly reps: number
  /** In kg; null for a bodyweight exercise. */
  readonly weight: number | null
}

export interface LoggedSet {
  readonly date: string
  /** One entry, or two when the weight was lowered mid-set. */
  readonly entries: readonly SetEntry[]
}

export interface Exercise {
  readonly id: string
  readonly name: string
  readonly cue: string
  /** Picture file names; the app holds the files. */
  readonly pictures: readonly string[]
}

export interface WorkoutExercise {
  /** 1 to 6. */
  readonly slot: number
  readonly group: string
  readonly muscle: string
  readonly exercise: Exercise
  readonly sets: number
  readonly reps: number
  readonly repsMax: number | null
  readonly per: string | null
  readonly weightStep: number
  readonly light: boolean
  readonly lastTime: LoggedSet | null
  readonly saved: LoggedSet | null
}

export interface Workout {
  readonly date: string
  readonly filter: string
  /** True once any slot is saved; a locked workout cannot be generated again. */
  readonly locked: boolean
  readonly exercises: readonly WorkoutExercise[]
}

export interface Filter {
  readonly id: string
  readonly name: string
}

export interface GuideSection {
  readonly heading: string
  readonly table: { readonly columns: readonly string[]; readonly rows: readonly (readonly string[])[] } | null
  readonly items: readonly string[] | null
}

export interface Guide {
  readonly title: string
  readonly sections: readonly GuideSection[]
}

export interface Today {
  readonly date: string
  readonly suggestedFilter: string
  readonly filters: readonly Filter[]
  readonly workout: Workout | null
  readonly guide: Guide | null
}

export interface Session {
  readonly token: string
  readonly username: string
}

export interface TreeGroup {
  readonly id: string
  readonly name: string
  readonly muscles: readonly {
    readonly id: string
    readonly name: string
    readonly exercises: readonly { readonly id: string; readonly name: string; readonly parked: boolean }[]
  }[]
}

/** The contract's error codes (`extensions.code`). */
export type EngineCode =
  | 'UNAUTHENTICATED'
  | 'BAD_CREDENTIALS'
  | 'BAD_DATE'
  | 'UNKNOWN_FILTER'
  | 'UNKNOWN_EXERCISE'
  | 'NO_WORKOUT'
  | 'BAD_SLOT'
  | 'WORKOUT_LOCKED'
  | 'SLOT_SAVED'
  | 'DUPLICATE_EXERCISE'
  | 'BAD_ENTRIES'
