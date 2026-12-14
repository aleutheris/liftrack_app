import { demoSettings } from './environment'
import { expect, test } from './fixtures'
import { card, placeInTree, signInAndGenerate } from './today-page'

// REQ-FR-260004 and REQ-QR-260001's tap count against a local engine: where logging starts, the
// engine's step, one tap to save, a drop set, saving again, what cannot be saved, and last time's set
// on a later day. Each test starts with no saved workouts (e2e/fixtures.ts).

const DAY_MS = 24 * 60 * 60 * 1000

test('saves an exercise in one tap, and after a reload shows it saved, unswappable and the workout locked', async ({ page }) => {
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  await first.save.click()
  await expect(first.status).toHaveText(/^Saved: /)
  const saved = await first.status.textContent()

  await page.reload()
  await expect(first.status).toHaveText(saved ?? '')
  await expect(first.saveAgain).toBeVisible()
  await expect(first.swap, 'Swap on a saved exercise').toBeHidden()
  await expect(view.generateAgain, 'Generate once something is saved').toBeHidden()
  await expect(view.lockedFilter).toBeVisible()
})

test("starts at the default reps with no weight, steps by the engine's step, and saves in six taps with no keyboard", async ({ page }) => {
  const step = demoSettings().weight_step
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  const defaultReps = Number(await first.prescription.getByTestId('reps').textContent())
  await expect(first.reps).toHaveValue(String(defaultReps))
  await expect(first.weight).toHaveValue('')

  // Six taps: two reps up, three steps of weight, Save.
  await first.moreReps.click()
  await first.moreReps.click()
  await first.moreWeight.click()
  const start = Number(await first.weight.inputValue())
  await first.moreWeight.click()
  await first.moreWeight.click()
  await expect(first.weight).toHaveValue(String(start + 2 * step))
  await first.save.click()
  await expect(first.status).toHaveText(`Saved: ${defaultReps + 2} × ${start + 2 * step} kg`)
})

test('saving again the same day replaces the earlier save', async ({ page }) => {
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  await first.reps.fill('9')
  await first.weight.fill('40')
  await first.save.click()
  await expect(first.status).toHaveText('Saved: 9 × 40 kg')

  await first.fewerReps.click()
  await first.saveAgain.click()
  await expect(first.status).toHaveText('Saved: 8 × 40 kg')
  await page.reload()
  await expect(first.status).toHaveText('Saved: 8 × 40 kg')
  await expect(first.reps, "the values Save again starts from: today's").toHaveValue('8')
})

test('cannot save reps of 0, or a weight of 0 or below, and says why', async ({ page }) => {
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  const why = view.exercises.first().getByText('Reps must be 1 or more, and a weight above 0 or empty.')
  for (const [reps, weight] of [['0', ''], ['10', '0'], ['10', '-5']] as const) {
    await first.reps.fill(reps)
    await first.weight.fill(weight)
    await expect(first.save, `Save with ${reps} reps and weight "${weight}"`).toBeDisabled()
    await expect(why).toBeVisible()
  }
  await first.weight.fill('')
  await expect(first.save, 'Save with reps and no weight').toBeEnabled()
})

test("shows last time's set, and starts the weight from it, on a later day", async ({ page, request }) => {
  const today = new Date()
  await page.clock.setFixedTime(new Date(today.getTime() - DAY_MS))
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  const exercise = await first.name.textContent()
  await first.moreReps.click()
  await first.weight.fill('42.5')
  await first.addDropSet.click()
  await first.save.click()
  await expect(first.status).toHaveText(/^Saved: 11 × 42\.5 kg \+ /)
  const saved = (await first.status.textContent())?.replace(/^Saved: /, '')

  // Yesterday's exercises stay out of today's workout, so the test swaps that one back in.
  await page.clock.setFixedTime(today)
  await page.reload()
  await view.generate.click()
  await expect(view.exercises).toHaveCount(6)
  const slot = card(view.exercises.first())
  await slot.swap.click()
  const place = await placeInTree(page, request, (e) => e.name === exercise)
  await slot.group.selectOption(place.group)
  await slot.muscle.selectOption(place.muscle)
  await slot.exercise.selectOption(place.exercise)
  await slot.swapIn.click()

  await expect(slot.name).toHaveText(exercise ?? '')
  await expect(slot.lastTime).toHaveText(`Last time: ${saved}`)
  await expect(slot.weight).toHaveValue('42.5')
})
