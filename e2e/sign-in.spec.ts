import { QUERIES } from '../src/engine-client/engine-client'
import { demoAccount } from './environment'
import { expect, test } from './fixtures'
import { askEngine, card, pageToken, signIn, signInAndGenerate, todayPage } from './today-page'

// REQ-FR-260001 and the token rules of REQ-CR-260002, against a local engine: sign-in reaches today
// and lasts, a wrong password says so, a sign-in lost at Save loses nothing typed, and Sign out ends
// the sign-in on the phone and on the engine.

test('opens on an empty sign-in form, signs in to today, and a reload stays signed in', async ({ page }) => {
  const view = todayPage(page)
  await page.goto('./')
  // The name and the password are typed by the lifter: the build brings neither.
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('')
  await expect(page.getByLabel('Password')).toHaveValue('')

  await signIn(page)
  await expect(view.heading).toBeVisible()
  await page.reload()
  await expect(view.heading).toBeVisible()
  await expect(view.signInForm).toBeHidden()
})

test('refuses a wrong password, keeps the name, and signs in with the right one', async ({ page }) => {
  const account = demoAccount()
  const view = await signIn(page, { name: account.name, password: `${account.password}-wrong` })
  await expect(page.getByRole('alert')).toHaveText('The name or the password is wrong.')
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(account.name)

  await page.getByLabel('Password').fill(account.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(view.heading).toBeVisible()
  await expect(view.signInForm).toBeHidden()
})

test('a sign-in lost at Save keeps the typed values, and one Save after signing in again stores them', async ({ page, request }) => {
  const view = await signInAndGenerate(page)
  // The engine ends the sign-in while the page still holds its token, as when the token expires.
  await askEngine(request, QUERIES.signOut, {}, await pageToken(page))
  const first = card(view.exercises.first())
  await first.reps.fill('7')
  await first.weight.fill('31')
  await first.save.click()

  await expect(page.getByText('Sign in again to carry on')).toBeVisible()
  expect(await pageToken(page), 'the token the engine refused, still on the phone').toBeNull()
  await expect(first.reps).toHaveValue('7')
  await expect(first.weight).toHaveValue('31')

  const account = demoAccount()
  await page.getByRole('textbox', { name: 'Name' }).fill(account.name)
  await page.getByLabel('Password').fill(account.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(view.signInForm).toBeHidden()
  await expect(first.reps).toHaveValue('7')
  await first.save.click()
  await expect(first.status).toHaveText('Saved: 7 × 31 kg')

  await page.reload()
  await expect(first.status).toHaveText('Saved: 7 × 31 kg')
})

test('Sign out forgets the token on the phone and ends it on the engine; a reload shows sign-in', async ({ page, request }) => {
  const view = await signInAndGenerate(page)
  const token = await pageToken(page)
  await view.signOut.click()
  await expect(view.signInForm).toBeVisible()
  await expect(view.exercises).toHaveCount(0)
  expect(await pageToken(page), 'the token on the phone after Sign out').toBeNull()

  const answer = await askEngine(request, QUERIES.signOut, {}, token)
  expect(answer.errors?.[0]?.extensions.code, 'the old token, asked of the engine').toBe('UNAUTHENTICATED')

  await page.reload()
  await expect(view.signInForm).toBeVisible()
  await expect(view.heading).toBeHidden()
})
