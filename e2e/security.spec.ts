import type { Request } from '@playwright/test'
import { BUILD_ENGINE_URL, demoAccount, SITE_ORIGIN } from './environment'
import { expect, test } from './fixtures'
import { card, engineToday, pageToken, signInAndGenerate, swapTree } from './today-page'

// REQ-OR-260001's network trace and REQ-CR-260002's token and page-policy rules, in the browser.

test('a whole session asks only the site and the engine, and the token is in no address and no console message', async ({ page, request }) => {
  const addresses: string[] = []
  const messages: string[] = []
  page.on('request', (sent: Request) => addresses.push(sent.url()))
  page.on('console', (message) => messages.push(message.text()))

  const view = await signInAndGenerate(page)
  const token = await pageToken(page)
  const second = card(view.exercises.nth(1))
  // An exercise chosen by hand: where Swap opens depends on the day's workout, and may offer nothing.
  const inWorkout = new Set(((await engineToday(page, request)).workout?.exercises ?? []).map((row) => row.exercise.id))
  const target = (await swapTree(page, request))
    .flatMap((g) => g.muscles.flatMap((m) => m.exercises.filter((e) => !e.parked && !inWorkout.has(e.id)).map((e) => ({ group: g.id, muscle: m.id, exercise: e.id }))))[0]
  if (!target) throw new Error('the tree has no free exercise')
  await second.swap.click()
  await second.group.selectOption(target.group)
  await second.muscle.selectOption(target.muscle)
  await second.exercise.selectOption(target.exercise)
  await second.swapIn.click()
  await expect(second.swapIn).toBeHidden()
  await card(view.exercises.first()).save.click()
  await expect(card(view.exercises.first()).status).toHaveText(/^Saved: /)
  await view.signOut.click()
  await expect(view.signInForm).toBeVisible()

  const allowed = new Set([SITE_ORIGIN, new URL(BUILD_ENGINE_URL).origin])
  expect(addresses.filter((address) => !allowed.has(new URL(address).origin)), 'requests elsewhere').toEqual([])
  expect(token, 'the token the session held').toBeTruthy()
  const { password } = demoAccount()
  expect(addresses.filter((address) => address.includes(token!)), 'addresses carrying the token').toEqual([])
  expect(messages.filter((text) => text.includes(token!) || text.includes(password)), 'console messages carrying a secret').toEqual([])
})

// eval is left to payload.spec.ts, which reads the policy itself: the page.evaluate a check would run
// in is the browser's developer channel, which the policy lets evaluate.
test("the page's policy refuses inline handlers and requests to any origin but the engine's", async ({ page, problems }) => {
  problems.allow(/violates the following Content Security Policy directive|violates the document's Content Security Policy/)
  await page.goto('./')
  const outcome = await page.evaluate(async () => {
    const refused: string[] = []
    document.addEventListener('securitypolicyviolation', (event) => refused.push(event.effectiveDirective))
    const button = document.createElement('button')
    button.setAttribute('onclick', 'window.inlineRan = true')
    document.body.append(button)
    button.click()
    const elsewhere = await fetch('https://example.com/').then(() => 'answered', () => 'refused')
    await new Promise((resolve) => setTimeout(resolve, 100))
    return { inlineRan: 'inlineRan' in window, elsewhere, refused: refused.sort() }
  })
  expect(outcome).toEqual({
    inlineRan: false,
    elsewhere: 'refused',
    refused: ['connect-src', 'script-src-attr'],
  })
})
