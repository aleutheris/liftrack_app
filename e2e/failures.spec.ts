import { QUERIES } from '../src/engine-client/engine-client'
import { cutOff } from './engine-stub'
import { expect, test } from './fixtures'
import { askEngine, pageToken, signIn, signInAndGenerate, todayPage } from './today-page'

// REQ-OR-260002 on opening the page: a lost sign-in, an engine out of reach and a refused date each
// read differently, with their own code and the build named below. A failed save is in saving.spec.ts.

const DAY_MS = 24 * 60 * 60 * 1000

test('a sign-in the engine no longer accepts asks for sign-in again above the page, and forgets the token', async ({ page, request }) => {
  const view = await signInAndGenerate(page)
  await askEngine(request, QUERIES.signOut, {}, await pageToken(page))
  await page.reload()
  await expect(page.getByText('Sign in again to carry on; the page below stays as it is.')).toBeVisible()
  await expect(view.signInForm).toBeVisible()
  expect(await pageToken(page), 'the refused token, still on the phone').toBeNull()
  await expect(view.buildId).toBeVisible()
})

test('an engine out of reach says so, with UNREACHABLE, and Try again loads the workout once it is back', async ({ page, problems }) => {
  problems.allow(/ERR_INTERNET_DISCONNECTED/)
  const view = todayPage(page)
  await signIn(page)
  await view.heading.waitFor()
  await cutOff(page, 'Today')
  await page.reload()
  await expect(page.getByRole('alert')).toHaveText("Couldn't reach the engine. Check the connection and try again. (UNREACHABLE)")
  await expect(view.buildId).toBeVisible()

  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(view.generate).toBeVisible()
})

test("a date the engine refuses says to check the phone's date, with BAD_DATE", async ({ page }) => {
  const view = await signIn(page)
  await view.heading.waitFor()
  const wrong = new Date(Date.now() + 3 * DAY_MS)
  await page.clock.setFixedTime(wrong)
  await page.reload()
  await expect(page.getByRole('alert')).toHaveText(
    `The engine refused today's date, ${wrong.toISOString().slice(0, 10)}. Check the phone's date. (BAD_DATE)`,
  )
  await expect(view.buildId).toBeVisible()
})
