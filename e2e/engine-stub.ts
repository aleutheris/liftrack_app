import type { Page, Request, Route } from '@playwright/test'
import { BUILD_ENGINE_URL, SITE_ORIGIN } from './environment'

// Stepping in on chosen requests from the page to the engine, to see what the lifter sees when the
// engine is slow, out of reach or answers something unexpected (REQ-FR-260005, REQ-OR-260002). Every
// other request goes on to the test engine (e2e/fixtures.ts).

/** The operation a request asks for, named as in the engine client's queries: SignIn, Today, Save… */
export function operationOf(request: Request): string {
  const body = request.postDataJSON() as { query?: string } | null
  return /^\s*(?:query|mutation)\s+(\w+)/.exec(body?.query ?? '')?.[1] ?? ''
}

/** Runs `answer` on the next `times` requests for `operation`; the rest go on to the test engine. */
export async function onEngine(page: Page, operation: string, answer: (route: Route) => Promise<void>, times = 1): Promise<void> {
  let left = times
  await page.route(BUILD_ENGINE_URL, async (route) => {
    if (left === 0 || operationOf(route.request()) !== operation) return route.fallback()
    left -= 1
    await answer(route)
  })
}

/** Holds the next request for `operation` until `release` is called, then lets it through. */
export async function hold(page: Page, operation: string): Promise<{ release: () => void }> {
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  // The page may give up on the request first (its timeout); letting it through then fails harmlessly.
  await onEngine(page, operation, async (route) => {
    await released
    await route.fallback().catch(() => undefined)
  })
  return { release }
}

/** Fails the next request for `operation` as a phone with no connection would. */
export async function cutOff(page: Page, operation: string): Promise<void> {
  await onEngine(page, operation, (route) => route.abort('internetdisconnected'))
}

/** Answers the next request for `operation` with a refusal the engine might send. */
export async function refuse(page: Page, operation: string, code: string, message: string): Promise<void> {
  await onEngine(page, operation, (route) =>
    route.fulfill({
      json: { data: null, errors: [{ message, extensions: { code } }] },
      headers: { 'access-control-allow-origin': SITE_ORIGIN },
    }),
  )
}
