import type { Locator, Page } from '@playwright/test'
import { BUILD_ENGINE_URL, TEST_ENGINE_URL } from './environment'
import { expect, test } from './fixtures'
import { card, signIn } from './today-page'

// REQ-QR-260002's budgets on its gym connection, "Slow 4G": 1.6 Mbps down, 750 kbps up, 150 ms
// round trip. The browser throttles what it fetches from the site. A request to the engine is answered
// through the test's routing, which the throttle does not reach, so each is held as the connection
// would: two round trips (the browser's CORS check, then the request) and the time to send and receive
// its bytes. The phone caches the CORS check, so this errs on the slow side.

const SLOW_4G = { offline: false, latency: 150, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8 }
const SAVES = 20

async function onSlow4G(page: Page): Promise<(command: 'Network.clearBrowserCache') => Promise<unknown>> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', SLOW_4G)
  await page.route(BUILD_ENGINE_URL, async (route) => {
    const response = await route.fetch({ url: TEST_ENGINE_URL })
    const sent = route.request().postDataBuffer()?.length ?? 0
    const received = (await response.body()).length
    const ms = 2 * SLOW_4G.latency + (sent / SLOW_4G.uploadThroughput + received / SLOW_4G.downloadThroughput) * 1000
    await new Promise((resolve) => setTimeout(resolve, ms))
    await route.fulfill({ response })
  })
  return (command) => cdp.send(command)
}

/** Taps Save and returns, timed in the page, how long until it read "Saving…" and until it read "Saved". */
async function timedSave(exercise: Locator): Promise<{ saving: number; settled: number }> {
  const status = exercise.getByTestId('save-status')
  await status.evaluate((element) => {
    const marks: Record<string, number> = {}
    ;(window as unknown as { saveMarks: Record<string, number> }).saveMarks = marks
    element.closest('article')?.addEventListener('click', () => (marks.tap ??= performance.now()), { capture: true, once: true })
    new MutationObserver((_, observer) => {
      if (element.textContent === 'Saving…') marks.saving ??= performance.now()
      else if (marks.saving !== undefined && element.textContent?.startsWith('Saved: ')) {
        marks.settled = performance.now()
        observer.disconnect()
      }
    }).observe(element, { childList: true, subtree: true, characterData: true })
  })
  await exercise.getByRole('button', { name: /^Save( again)?$/ }).click()
  const read = () => exercise.page().evaluate(() => (window as unknown as { saveMarks: Record<string, number> }).saveMarks)
  await expect.poll(read, 'a save that settles').toHaveProperty('settled')
  const marks = await read()
  return { saving: marks.saving! - marks.tap!, settled: marks.settled! - marks.tap! }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[Math.floor((sorted.length - 1) / 2)]! + sorted[Math.ceil((sorted.length - 1) / 2)]!) / 2
}

test('on a slow gym connection: Generate, each save and a cold open stay within their budgets', async ({ page }) => {
  test.setTimeout(120_000)
  const view = await signIn(page)
  await view.generate.waitFor()
  const send = await onSlow4G(page)

  let start = Date.now()
  await view.generate.click()
  await expect(view.names).toHaveCount(6)
  const generated = Date.now() - start
  expect(generated, 'ms from Generate to the six shown').toBeLessThanOrEqual(1500)

  const first = view.exercises.first()
  const saves: { saving: number; settled: number }[] = []
  for (let i = 0; i < SAVES; i += 1) saves.push(await timedSave(first))
  const saving = Math.max(...saves.map((s) => s.saving))
  const settled = median(saves.map((s) => s.settled))
  expect(saving, 'the slowest ms from a tap on Save to "Saving…"').toBeLessThanOrEqual(100)
  expect(settled, `the median ms of ${SAVES} saves to "Saved"`).toBeLessThanOrEqual(2000)

  // A cold open: nothing cached, today's workout with its save to show.
  await send('Network.clearBrowserCache')
  start = Date.now()
  await page.reload({ waitUntil: 'commit' })
  await expect(view.names).toHaveCount(6)
  await expect(card(first).status).toHaveText(/^Saved: /)
  const opened = Date.now() - start
  expect(opened, 'ms from opening the page to the workout shown').toBeLessThanOrEqual(4000)
  // The margins, in the report: budgets 1500, 100, 2000 and 4000 ms.
  test.info().annotations.push({
    type: 'timings (ms)',
    description: `Generate ${generated}; Saving… ${Math.round(saving)}; save median ${Math.round(settled)}; cold open ${opened}`,
  })
})
