import type { Request } from '@playwright/test'
import { demoSettings } from './environment'
import { operationOf } from './engine-stub'
import { expect, test } from './fixtures'
import { card, engineToday, picturesNotLoaded, signIn, signInAndGenerate } from './today-page'

// REQ-FR-260003 against a local engine: the weekday's filter, Generate, the six exercises in the
// engine's order with everything each one shows, the same six after a reload, and the sets guide.
// Each test starts with no saved workouts (e2e/fixtures.ts).

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

test("suggests the weekday's filter and shows the engine's six in its order, each with name, pictures, cue and sets × reps", async ({ page, request }) => {
  const settings = demoSettings()
  // The browser runs on UTC (playwright.config.ts), so its date is the UTC date.
  const weekday = WEEKDAYS[new Date().getUTCDay()]!
  const view = await signIn(page)
  await expect(view.filter, `the filter for a ${weekday}`).toHaveValue(settings.weekday_filters[weekday] ?? settings.default_filter)

  await view.generate.click()
  await expect(view.exercises).toHaveCount(6)
  const held = await engineToday(page, request)
  expect(await view.names.allTextContents(), "the six, in the engine's order").toEqual(
    held.workout?.exercises.map((row) => row.exercise.name),
  )
  for (const exercise of await view.exercises.all()) {
    const parts = card(exercise)
    await expect(parts.prescription).toHaveText(/^\d+ sets? × \d+(–\d+)? reps?/)
    await expect(parts.cue).not.toBeEmpty()
    await expect(parts.pictures).toHaveCount(2)
    await expect(parts.lastTime, 'an exercise never saved').toHaveText('First time')
  }

  await page.locator('details.guide > summary').click()
  await expect(page.locator('details.guide table').first(), 'the sets guide, opened').toBeVisible()
})

test('generates a picked filter with both pictures loaded, replaces it with another before any save, and shows the same six after a reload', async ({ page, request }) => {
  const view = await signIn(page)
  const suggested = await view.filter.inputValue()
  const options = await view.filter.locator('option').evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value))
  const picked = options.find((value) => value !== suggested) ?? suggested
  expect(picked, 'a filter other than the suggested one').not.toBe(suggested)
  await view.generate.click()
  await expect(view.exercises).toHaveCount(6)

  await view.filter.selectOption(picked)
  await view.generateAgain.click()
  await expect.poll(async () => (await engineToday(page, request)).workout?.filter, 'the filter the engine holds').toBe(picked)
  const held = (await engineToday(page, request)).workout?.exercises.map((row) => row.exercise.name) ?? []
  await expect(view.names).toHaveText(held)
  await expect(view.exercises.getByTestId('missing-picture'), 'pictures the app does not have').toHaveCount(0)
  await expect(view.exercises.getByRole('img')).toHaveCount(12)
  expect(await picturesNotLoaded(view), 'pictures that did not load').toEqual([])

  await page.reload()
  await expect(view.names, 'the exercises after a reload').toHaveText(held)
  await expect(view.signInForm).toBeHidden()
  await expect(view.generateAgain).toBeVisible()
  await expect(view.filter, 'the filter the workout was generated for').toHaveValue(picked)
})

test.describe('on a phone whose date is ahead of UTC', () => {
  // UTC+14: at noon UTC it is already the next day there.
  test.use({ timezoneId: 'Pacific/Kiritimati' })

  test("asks for the workout of the phone's own date", async ({ page }) => {
    const noonUtc = new Date(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`)
    const phoneDate = new Date(noonUtc.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    await page.clock.setFixedTime(noonUtc)
    const dates: unknown[] = []
    page.on('request', (sent: Request) => {
      if (sent.method() === 'POST' && ['Today', 'Generate'].includes(operationOf(sent))) {
        dates.push((sent.postDataJSON() as { variables: { date: string } }).variables.date)
      }
    })

    await signInAndGenerate(page)
    expect(dates, 'the date of each call about today').toEqual([phoneDate, phoneDate])
  })
})
