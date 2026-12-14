import type { TreeGroup } from '../../engine-client'

/** What the three dropdowns show: a group, one of its muscles, and one of that muscle's exercises. */
export interface SwapChoice {
  readonly group: string
  readonly muscle: string
  /** Empty when every exercise of the muscle is already in the workout. */
  readonly exercise: string
}

type Muscle = TreeGroup['muscles'][number]

/**
 * The first exercise not already in the workout, passing over parked ones while another is free: a
 * parked exercise was set aside, sometimes because it hurt, so it is chosen only on purpose.
 */
function firstFree(muscle: Muscle | undefined, taken: readonly string[]): string {
  const free = muscle?.exercises.filter((e) => !taken.includes(e.id)) ?? []
  return (free.find((e) => !e.parked) ?? free[0])?.id ?? ''
}

function choiceIn(group: TreeGroup | undefined, muscleId: string | null, taken: readonly string[]): SwapChoice {
  const muscle = group?.muscles.find((m) => m.id === muscleId) ?? group?.muscles[0]
  return { group: group?.id ?? '', muscle: muscle?.id ?? '', exercise: firstFree(muscle, taken) }
}

/** Where Swap opens (ADR-260009): on the slot's own group and muscle, or the tree's first if they are gone. */
export function startChoice(tree: readonly TreeGroup[], group: string, muscle: string, taken: readonly string[]): SwapChoice {
  const found = tree.find((g) => g.id === group)
  return choiceIn(found ?? tree[0], found ? muscle : null, taken)
}

/** A new group starts on its first muscle; a new muscle on its first exercise not already in the workout. */
export function pickGroup(tree: readonly TreeGroup[], group: string, taken: readonly string[]): SwapChoice {
  return choiceIn(tree.find((g) => g.id === group), null, taken)
}

export function pickMuscle(tree: readonly TreeGroup[], choice: SwapChoice, muscle: string, taken: readonly string[]): SwapChoice {
  return choiceIn(tree.find((g) => g.id === choice.group), muscle, taken)
}

export function musclesOf(tree: readonly TreeGroup[], group: string): readonly Muscle[] {
  return tree.find((g) => g.id === group)?.muscles ?? []
}

export function exercisesOf(tree: readonly TreeGroup[], choice: SwapChoice): Muscle['exercises'] {
  return musclesOf(tree, choice.group).find((m) => m.id === choice.muscle)?.exercises ?? []
}
