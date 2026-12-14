import { test as base, expect, type BrowserContext, type Page, type Response } from '@playwright/test'
import { BUILD_ENGINE_URL, forgetHistory, SITE_ORIGIN, TEST_ENGINE_URL } from './environment'

// Pages keeps no access logs, so a missing picture or script would go unnoticed after deploy. Every
// page-driving spec therefore fails on any failed request, HTTP error, console error or uncaught
// exception seen while it ran.

const assetTypes = new Set(['image', 'script', 'stylesheet', 'font'])

/** `vite preview` answers an unknown path with index.html and a 200, which would hide a missing file. */
function isHtmlFallback(response: Response): boolean {
  const contentType = response.headers()['content-type'] ?? ''
  return assetTypes.has(response.request().resourceType()) && contentType.startsWith('text/html')
}

function watchForProblems(page: Page, problems: string[]): void {
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText ?? 'unknown'
    // A navigation (goto, reload) cancels requests still in flight; that is not a site defect.
    if (reason !== 'net::ERR_ABORTED') problems.push(`request failed (${reason}): ${request.url()}`)
  })
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`)
    else if (isHtmlFallback(response)) problems.push(`missing file, answered with the page: ${response.url()}`)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console error: ${message.text()}`)
  })
  page.on('pageerror', (error) => problems.push(`uncaught error: ${error.message}`))
}

/**
 * Sends what the page asks of the engine it was built for to the local test engine, and refuses every
 * other request that would leave this machine: a test never reaches the live engine, even when dist/
 * was built for it, as CI's is.
 */
async function routeToTestEngine(context: BrowserContext, problems: string[]): Promise<void> {
  await context.route((url) => url.origin !== SITE_ORIGIN, async (route) => {
    const url = route.request().url()
    if (url === BUILD_ENGINE_URL) {
      await route.fulfill({ response: await route.fetch({ url: TEST_ENGINE_URL }) })
    } else {
      problems.push(`request that would leave this machine: ${url}`)
      await route.abort()
    }
  })
}

/** Problems a test causes on purpose, such as a request it cuts off, which it names in advance. */
export interface Problems {
  allow(pattern: RegExp): void
}

export const test = base.extend<{ problems: Problems }>({
  problems: [
    async ({ context, page }, use) => {
      const seen: string[] = []
      const allowed: RegExp[] = []
      forgetHistory()
      await routeToTestEngine(context, seen)
      watchForProblems(page, seen)
      // A tab the test opens later, as when the lifter closes the app and opens it again.
      context.on('page', (opened) => watchForProblems(opened, seen))
      await use({ allow: (pattern) => allowed.push(pattern) })
      const unexpected = seen.filter((problem) => !allowed.some((pattern) => pattern.test(problem)))
      expect(unexpected, 'failed requests, HTTP errors or console errors').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
