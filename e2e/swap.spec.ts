import type { TreeGroup } from '../src/engine-client/types'
import { RANGED_EXERCISE } from './environment'
import { expect, test } from './fixtures'
import { card, engineToday, placeInTree, signInAndGenerate, swapTree } from './today-page'

// REQ-FR-260006 against a local engine: Swap opens where the slot stands, offers that muscle's
// exercises with the parked ones marked and those in the workout blocked, swaps across muscles, keeps
// the swap after a reload, and shows the swapped-in exercise's own prescription.

type Card = ReturnType<typeof card>

/** The Exercise options must be the muscle's exercises in the tree's order, marked as the tree says. */
async function expectOptionsOf(slot: Card, tree: TreeGroup[], at: { group: string; muscle: string }, inWorkout: string[]) {
  const muscle = tree.find((g) => g.id === at.group)?.muscles.find((m) => m.id === at.muscle)
  const expected = (muscle?.exercises ?? []).map((e) => ({
    text: `${e.name}${e.parked ? ' (parked)' : ''}${inWorkout.includes(e.id) ? ' (in this workout)' : ''}`,
    disabled: inWorkout.includes(e.id),
  }))
  const shown = await slot.exercise.locator('option:not([value=""])').evaluateAll((all) =>
    all.map((o) => ({ text: o.textContent, disabled: (o as HTMLOptionElement).disabled })),
  )
  expect(shown, `the exercises offered for ${at.group} / ${at.muscle}`).toEqual(expected)
}

test("opens on the slot's group and muscle, marks parked exercises and blocks those already in the workout", async ({ page, request }) => {
  const view = await signInAndGenerate(page)
  const rows = (await engineToday(page, request)).workout?.exercises ?? []
  const inWorkout = rows.map((row) => row.exercise.id)
  const tree = await swapTree(page, request)
  const slot = card(view.exercises.nth(1))
  await slot.swap.click()
  await expect(slot.group).toHaveValue(rows[1]!.group)
  await expect(slot.muscle).toHaveValue(rows[1]!.muscle)
  await expectOptionsOf(slot, tree, { group: rows[1]!.group, muscle: rows[1]!.muscle }, inWorkout)

  // A muscle with a parked exercise, so the mark is seen whatever the workout holds.
  const parked = await placeInTree(page, request, (e) => e.parked)
  await slot.group.selectOption(parked.group)
  await slot.muscle.selectOption(parked.muscle)
  await expectOptionsOf(slot, tree, parked, inWorkout)
})

test('swaps in an exercise of another muscle, and keeps the swap after a reload', async ({ page, request }) => {
  const view = await signInAndGenerate(page)
  const rows = (await engineToday(page, request)).workout?.exercises ?? []
  const inWorkout = new Set(rows.map((row) => row.exercise.id))
  const slot = card(view.exercises.nth(1))
  const free = (await swapTree(page, request)).flatMap((g) =>
    g.muscles.flatMap((m) =>
      m.exercises.filter((e) => !e.parked && !inWorkout.has(e.id)).map((e) => ({ group: g.id, muscle: m.id, exercise: e.id, name: e.name })),
    ),
  )
  const target = free.find((place) => place.muscle !== rows[1]!.muscle)
  if (!target) throw new Error('the tree has no free exercise outside the slot\'s muscle')
  const { name } = target

  await slot.swap.click()
  await slot.group.selectOption(target.group)
  await slot.muscle.selectOption(target.muscle)
  await slot.exercise.selectOption(target.exercise)
  await slot.swapIn.click()
  await expect(slot.name).toHaveText(name)

  await page.reload()
  await expect(slot.name).toHaveText(name)
})

test('a swapped-in exercise shows its own prescription: a range of reps, the side it counts, and the light label', async ({ page, request }) => {
  const view = await signInAndGenerate(page)
  const rows = (await engineToday(page, request)).workout?.exercises ?? []
  const held = rows.findIndex((row) => row.exercise.id === RANGED_EXERCISE.id)
  const slot = card(view.exercises.nth(held === -1 ? 0 : held))
  if (held === -1) {
    const place = await placeInTree(page, request, (e) => e.id === RANGED_EXERCISE.id)
    await slot.swap.click()
    await slot.group.selectOption(place.group)
    await slot.muscle.selectOption(place.muscle)
    await slot.exercise.selectOption(place.exercise)
    await slot.swapIn.click()
    await expect(slot.swapIn).toBeHidden()
  }

  const { reps, repsMax, per } = RANGED_EXERCISE
  await expect(slot.prescription).toHaveText(new RegExp(`× ${reps}–${repsMax} reps per ${per}$`))
  await expect(slot.light).toHaveText('Light weight only')
})
