import type { APIRequestContext, Locator, Page } from '@playwright/test'
import { QUERIES } from '../src/engine-client/engine-client'
import type { Today, TreeGroup } from '../src/engine-client/types'
import { expect } from './fixtures'
import { demoAccount, TEST_ENGINE_URL, type Account } from './environment'

// The page as the lifter sees it, found by role and name the way a screen reader would.

export function todayPage(page: Page) {
  const exercises = page.getByRole('list', { name: 'Exercises' }).getByRole('article')
  return {
    signInForm: page.getByRole('form', { name: 'Sign in' }),
    heading: page.getByRole('heading', { level: 1, name: 'Today' }),
    filter: page.getByRole('combobox', { name: 'Workout' }),
    generate: page.getByRole('button', { name: 'Generate', exact: true }),
    generateAgain: page.getByRole('button', { name: 'Generate again' }),
    lockedFilter: page.getByTestId('locked-filter'),
    exercises,
    names: exercises.getByRole('heading', { level: 2 }),
    signOut: page.getByRole('button', { name: 'Sign out' }),
    buildId: page.getByText(/^Build /),
  }
}

export type TodayPage = ReturnType<typeof todayPage>

/** Opens the site and signs in; the page then shows today, with or without a workout. */
export async function signIn(page: Page, account: Account = demoAccount()): Promise<TodayPage> {
  const view = todayPage(page)
  await page.goto('./')
  await page.getByRole('textbox', { name: 'Name' }).fill(account.name)
  await page.getByLabel('Password').fill(account.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  return view
}

/** Signs in and generates today's workout, waiting for its six exercises. */
export async function signInAndGenerate(page: Page): Promise<TodayPage> {
  const view = await signIn(page)
  await view.generate.click()
  await expect(view.exercises).toHaveCount(6)
  return view
}

/** The parts of one exercise's card. */
export function card(exercise: Locator) {
  return {
    name: exercise.getByRole('heading', { level: 2 }),
    lastTime: exercise.getByTestId('last-time'),
    prescription: exercise.getByTestId('prescription'),
    cue: exercise.getByTestId('cue'),
    light: exercise.getByTestId('load'),
    pictures: exercise.getByRole('img'),
    missing: exercise.getByTestId('missing-picture'),
    reps: exercise.getByRole('textbox', { name: 'Reps', exact: true }),
    weight: exercise.getByRole('textbox', { name: 'Weight in kg', exact: true }),
    moreReps: exercise.getByRole('button', { name: 'More reps', exact: true }),
    fewerReps: exercise.getByRole('button', { name: 'Fewer reps', exact: true }),
    moreWeight: exercise.getByRole('button', { name: 'More weight', exact: true }),
    problem: exercise.getByRole('alert'),
    addDropSet: exercise.getByRole('button', { name: 'Add a drop set' }),
    save: exercise.getByRole('button', { name: 'Save', exact: true }),
    saveAgain: exercise.getByRole('button', { name: 'Save again' }),
    status: exercise.getByTestId('save-status'),
    swap: exercise.getByRole('button', { name: 'Swap', exact: true }),
    group: exercise.getByRole('combobox', { name: 'Group' }),
    muscle: exercise.getByRole('combobox', { name: 'Muscle' }),
    exercise: exercise.getByRole('combobox', { name: 'Exercise' }),
    swapIn: exercise.getByRole('button', { name: 'Swap in' }),
  }
}

/** Scrolls each picture into view, so lazy ones load, and returns those that did not load. */
export async function picturesNotLoaded(view: TodayPage): Promise<string[]> {
  const failed: string[] = []
  for (const picture of await view.exercises.getByRole('img').all()) {
    await picture.scrollIntoViewIfNeeded()
    const loaded = await picture.evaluate(async (img: HTMLImageElement) => {
      await img.decode().catch(() => undefined)
      return img.complete && img.naturalWidth > 0
    })
    if (!loaded) failed.push((await picture.getAttribute('alt')) ?? '(no alt)')
  }
  return failed
}

/** The token the page holds, as the phone keeps it. */
export function pageToken(page: Page): Promise<string | null> {
  return page.evaluate(() => localStorage.getItem('liftrack.token'))
}

/** Asks the test engine directly, as the page would, and returns its whole GraphQL answer. */
export async function askEngine<T>(
  request: APIRequestContext,
  query: string,
  variables: Record<string, unknown>,
  token: string | null,
): Promise<{ data: T | null; errors?: { extensions: { code: string } }[] }> {
  const response = await request.post(TEST_ENGINE_URL, {
    data: { query, variables },
    headers: token ? { authorization: `Bearer ${token}` } : {},
  })
  return (await response.json()) as { data: T | null; errors?: { extensions: { code: string } }[] }
}

/** The engine's swap tree, asked with the page's own sign-in. */
export async function swapTree(page: Page, request: APIRequestContext): Promise<TreeGroup[]> {
  const answer = await askEngine<{ swapTree: TreeGroup[] }>(request, QUERIES.swapTree, {}, await pageToken(page))
  return answer.data!.swapTree
}

/** Today as the engine holds it, asked with the page's own sign-in for the browser's date (UTC). */
export async function engineToday(page: Page, request: APIRequestContext): Promise<Today> {
  const date = await page.evaluate(() => new Date().toISOString().slice(0, 10))
  const answer = await askEngine<{ today: Today }>(request, QUERIES.today, { date }, await pageToken(page))
  return answer.data!.today
}

type TreeExercise = TreeGroup['muscles'][number]['exercises'][number]

/** The ids of the group, muscle and exercise for the first exercise in the tree that `matches`. */
export async function placeInTree(page: Page, request: APIRequestContext, matches: (exercise: TreeExercise) => boolean) {
  for (const group of await swapTree(page, request)) {
    for (const muscle of group.muscles) {
      const found = muscle.exercises.find(matches)
      if (found) return { group: group.id, muscle: muscle.id, exercise: found.id }
    }
  }
  throw new Error('no such exercise in the swap tree')
}
