// The engine's address, fixed at build time (REQ-OR-260001, REQ-CR-260002). A page served over HTTPS
// that calls an http:// address is blocked with no clear message, so only https:// passes, apart
// from http://localhost and http://127.0.0.1 for development and the end-to-end tests.

/** The variable the build reads the engine's address from. */
export const ENGINE_URL_VARIABLE = 'LIFTRACK_ENGINE_URL'
/** The address `npm run dev` uses when none is given: a local engine started with `./serve`. */
export const LOCAL_ENGINE_URL = 'http://localhost:5675/api'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

/** The address unchanged, or an error naming what is wrong with it. */
export function checkEngineUrl(value: string | undefined): string {
  if (!value) throw new Error(`${ENGINE_URL_VARIABLE} is not set; the build needs the engine's address`)
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${ENGINE_URL_VARIABLE} is not an address: ${value}`)
  }
  const local = url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname)
  if (url.protocol !== 'https:' && !local) {
    throw new Error(`${ENGINE_URL_VARIABLE} must start with https:// (or be http://localhost): ${value}`)
  }
  return value
}

/**
 * The page's Content-Security-Policy (REQ-CR-260002): scripts, styles and pictures from the site
 * only, and requests to the engine's origin only, so an injected script can neither run inline nor
 * send anything elsewhere. Without 'unsafe-inline' or 'unsafe-eval', inline handlers and eval are
 * refused. It travels in a <meta> tag, since GitHub Pages sets no headers; frame-ancestors is left
 * out because a <meta> policy cannot carry it.
 */
export function contentSecurityPolicy(engineUrl: string): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    `connect-src ${new URL(engineUrl).origin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}
