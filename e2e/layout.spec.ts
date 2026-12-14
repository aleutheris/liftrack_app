import type { APIRequestContext, Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { sampleVisibleText, type TextSample } from './text-audit'
import { card, placeInTree, signInAndGenerate, swapTree, todayPage, type TodayPage } from './today-page'

// REQ-QR-260001 measured on the built page at 360 × 640 (the project's viewport): the sign-in form
// and a generated workout with a Swap panel and the sets guide open, at the default text size and with
// the browser's text size raised.

// CI builds and tests with GITHUB_SHA set, so there the footer must name the commit being deployed.
const buildCommit = process.env.GITHUB_SHA?.slice(0, 7) ?? 'local'
const minimumTouchTarget = 48
const minimumGap = 8
const uprightPicture =
  'data:image/svg+xml,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"></svg>')

function tooSmall(samples: TextSample[]): string[] {
  return samples.filter((s) => s.fontSize < (s.isCount ? 24 : 16)).map((s) => `"${s.text}" at ${s.fontSize}px`)
}

function tooFaint(samples: TextSample[]): string[] {
  return samples
    .filter((s) => !s.inactive && s.contrast < (s.isCount ? 7 : 4.5))
    .map((s) => `"${s.text}" at ${s.contrast.toFixed(2)}:1`)
}

/**
 * Everything the lifter can see at once on a workout: the sets guide open, and a Swap panel open on
 * the muscle holding the longest exercise name, whose select is the widest the page can show.
 */
async function openEverything(page: Page, request: APIRequestContext): Promise<TodayPage> {
  const view = await signInAndGenerate(page)
  const panel = card(view.exercises.nth(1))
  await panel.swap.click()
  const names = (await swapTree(page, request)).flatMap((g) => g.muscles.flatMap((m) => m.exercises.map((e) => e.name)))
  const longest = names.reduce((a, b) => (b.length > a.length ? b : a))
  const place = await placeInTree(page, request, (e) => e.name === longest)
  await panel.group.selectOption(place.group)
  await panel.muscle.selectOption(place.muscle)
  await expect(panel.exercise.getByRole('option', { name: longest })).toBeAttached()
  // Measured before any other tap: a page wider than the screen shifts what lies under the finger.
  expect(await sidewaysOverflow(page), 'page wider than the screen with a Swap panel open, in px').toBeLessThanOrEqual(0)
  await page.locator('details.guide > summary').click()
  return view
}

/**
 * How far the page reaches past the screen's right edge, in CSS px. Measured against the phone's
 * width, not window.innerWidth: on a phone, content wider than the screen widens the layout viewport
 * with it, and the page is zoomed out to fit.
 */
async function sidewaysOverflow(page: Page): Promise<number> {
  const { width } = page.viewportSize() ?? { width: 0 }
  return (await page.evaluate(() => document.documentElement.scrollWidth)) - width
}

/** Buttons and fields whose text runs past their own box: a label or a value cut off. */
async function clippedControls(controls: Locator): Promise<string[]> {
  const clipped: string[] = []
  for (const control of await controls.all()) {
    const cut = await control.evaluate((e) => {
      if (e.scrollWidth <= e.clientWidth + 1) return null
      return e instanceof HTMLInputElement ? `field "${e.value}" ${e.clientWidth} px wide` : `"${e.textContent ?? ''}"`
    })
    if (cut) clipped.push(cut)
  }
  return clipped
}

test('the sign-in form and a workout are legible at arm’s length and fit the screen width', async ({ page, request }) => {
  const view = todayPage(page)
  await page.goto('./')
  await expect(view.signInForm).toBeVisible()
  const signInSamples = await page.evaluate(sampleVisibleText)
  expect(tooSmall(signInSamples), 'sign-in text under its minimum size').toEqual([])
  expect(tooFaint(signInSamples), 'sign-in text under its minimum contrast').toEqual([])

  await openEverything(page, request)
  const samples = await page.evaluate(sampleVisibleText)
  expect(samples.filter((s) => s.isCount), 'set and rep counts found').not.toHaveLength(0)
  expect(tooSmall(samples), 'workout text under its minimum size').toEqual([])
  expect(tooFaint(samples), 'workout text under its minimum contrast').toEqual([])
  expect(await sidewaysOverflow(page), 'page wider than the screen, in px').toBeLessThanOrEqual(0)
})

test('every control on a workout is at least 48 × 48 px, with 8 px between any two', async ({ page, request }) => {
  await openEverything(page, request)
  const controls = await page.locator('button, select, input, summary').evaluateAll((all) =>
    all
      .map((e) => ({ name: (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30), box: e.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0)
      .map(({ name, box }) => ({ name, left: box.left, top: box.top, right: box.right, bottom: box.bottom })),
  )
  const small = controls
    .filter((c) => c.right - c.left < minimumTouchTarget || c.bottom - c.top < minimumTouchTarget)
    .map((c) => `"${c.name}" at ${Math.round(c.right - c.left)} × ${Math.round(c.bottom - c.top)}`)
  expect(small, 'controls under 48 × 48 px').toEqual([])

  const close: string[] = []
  controls.forEach((a, i) =>
    controls.slice(i + 1).forEach((b) => {
      // The gap between two boxes: along the axis they are apart on, or below zero when they overlap.
      const gap = Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom)
      if (gap < minimumGap - 0.5) close.push(`"${a.name}" and "${b.name}" ${Math.round(gap)} px apart`)
    }),
  )
  expect(close, 'controls closer than 8 px').toEqual([])
})

// Text enlarged to 200% must lose nothing (WCAG 1.4.4). This sets Chromium's default font size, which
// is what the browser's text-size setting changes, as it does on the phone.
for (const scale of [1.5, 2]) {
  test(`with text at ${scale * 100}%, a workout still fits the screen width and no button or field is cut off`, async ({ page, request }) => {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 16 * scale } })
    await openEverything(page, request)
    expect(await sidewaysOverflow(page), 'page wider than the screen, in px').toBeLessThanOrEqual(0)
    expect(await clippedControls(page.locator('button, input')), 'buttons and fields whose text is cut off').toEqual([])
  })
}

// A phone photo is as often upright as sideways, and the frame shows all of it either way: cropping
// to fill would cut a standing lifter's head or feet off. Swapping one in must not move the page.
test('shows a picture of any shape whole, in a frame that keeps its size', async ({ page }) => {
  const view = await signInAndGenerate(page)
  const slot = card(view.exercises.first()).pictures.first()
  const frame = await slot.boundingBox()
  if (!frame) throw new Error('the first picture is not rendered')
  expect(Math.abs(frame.width - frame.height), 'the frame is square, in px').toBeLessThanOrEqual(0.5)
  const upright = await slot.evaluate(async (img: HTMLImageElement, source) => {
    img.src = source
    await img.decode()
    const { width, height } = img.getBoundingClientRect()
    return { fit: getComputedStyle(img).objectFit, tall: img.naturalHeight > img.naturalWidth, width, height }
  }, uprightPicture)
  expect(upright.tall, 'the picture swapped in is upright').toBe(true)
  expect(upright.fit, 'the whole picture is shown, not cropped to fill').toBe('contain')
  expect(Math.abs(upright.width - frame.width), 'frame width, unchanged by an upright picture').toBeLessThanOrEqual(0.5)
  expect(Math.abs(upright.height - frame.height), 'frame height, unchanged').toBeLessThanOrEqual(0.5)
})

test('the footer shows which build is live, uncovered at the end of a workout', async ({ page }) => {
  const view = await signInAndGenerate(page)
  await expect(view.buildId).toHaveText(new RegExp(`^Build ${buildCommit} · \\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2} UTC$`))
  await view.buildId.scrollIntoViewIfNeeded()
  const uncovered = await view.buildId.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const hit = document.elementFromPoint(left + width / 2, top + height / 2)
    return hit !== null && element.contains(hit)
  })
  expect(uncovered, 'the build id is on screen and not covered').toBe(true)
})
