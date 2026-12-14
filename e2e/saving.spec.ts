import { cutOff, hold, refuse } from './engine-stub'
import { expect, test } from './fixtures'
import { card, signInAndGenerate, todayPage } from './today-page'

// REQ-FR-260005 and the save rules of REQ-QR-260002: an exercise shows as saved only once the engine
// has stored it, a failed save keeps what was typed, and the other exercises stay usable meanwhile.
// The engine is held, cut off or made to refuse through e2e/engine-stub.ts.

const UNREACHABLE = "Couldn't reach the engine. Check the connection and try again. (UNREACHABLE)"

test('shows "Saving…" until the engine answers, while the other exercises save as usual', async ({ page }) => {
  const view = await signInAndGenerate(page)
  const [first, second] = [card(view.exercises.nth(0)), card(view.exercises.nth(1))]
  const engine = await hold(page, 'Save')
  await first.save.click()
  await expect(first.status).toHaveText('Saving…')
  await expect(first.save, 'a second save of the same exercise while one is on its way').toBeDisabled()

  await second.save.click()
  await expect(second.status).toHaveText(/^Saved: /)
  await expect(first.status, 'the held save, once the other has landed').toHaveText('Saving…')
  engine.release()
  await expect(first.status).toHaveText(/^Saved: /)
})

test('with the engine out of reach, Save says so and keeps the values; one Save once it is back stores them', async ({ page, problems }) => {
  problems.allow(/ERR_INTERNET_DISCONNECTED/)
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  await first.reps.fill('7')
  await first.weight.fill('20')
  await cutOff(page, 'Save')
  await first.save.click()
  await expect(first.problem).toHaveText(UNREACHABLE)
  await expect(first.status).toHaveText('')
  await expect(first.reps).toHaveValue('7')
  await expect(first.weight).toHaveValue('20')

  await first.save.click()
  await expect(first.status).toHaveText('Saved: 7 × 20 kg')
  await expect(first.problem).toBeHidden()
  await page.reload()
  await expect(first.status).toHaveText('Saved: 7 × 20 kg')
})

test("shows a refusal the app does not expect with the engine's code and message, and keeps the values", async ({ page }) => {
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  await first.reps.fill('6')
  await refuse(page, 'Save', 'STORAGE_FULL', 'the disk is full')
  await first.save.click()
  await expect(first.problem).toHaveText('The engine refused: the disk is full (STORAGE_FULL)')
  await expect(first.status).toHaveText('')
  await expect(first.reps).toHaveValue('6')
})

test('a save with no answer after 10 seconds shows as failed, and Save tries again', async ({ page }) => {
  const view = await signInAndGenerate(page)
  const first = card(view.exercises.first())
  await hold(page, 'Save')
  await first.save.click()
  await expect(first.status).toHaveText('Saving…')
  await expect(first.problem).toHaveText(UNREACHABLE, { timeout: 12_000 })
  await expect(first.status).toHaveText('')
  // The page gave up on the held request; it is dropped rather than let through late.
  await page.unrouteAll({ behavior: 'ignoreErrors' })

  await first.save.click()
  await expect(first.status).toHaveText(/^Saved: /)
})

test('after the tab is closed, a new one shows every save, each once', async ({ page, context }) => {
  const view = await signInAndGenerate(page)
  const [first, second] = [card(view.exercises.nth(0)), card(view.exercises.nth(1))]
  await first.reps.fill('12')
  await first.weight.fill('15')
  await first.save.click()
  await second.reps.fill('8')
  await second.weight.fill('50')
  await second.addDropSet.click()
  await second.save.click()
  await expect(first.status).toHaveText('Saved: 12 × 15 kg')
  await expect(second.status).toHaveText(/^Saved: 8 × 50 kg \+ \d+ × [\d.]+ kg$/)
  const saved = [await first.status.textContent(), await second.status.textContent()]
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('./')
  const again = todayPage(reopened)
  await expect(again.exercises).toHaveCount(6)
  await expect(again.exercises.getByTestId('save-status')).toHaveText([saved[0] ?? '', saved[1] ?? '', '', '', '', ''])
})
