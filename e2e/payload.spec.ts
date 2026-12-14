import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { BUILD_ENGINE_URL } from './environment'

// REQ-QR-260002's slow gym connection (1.6 Mbps) allows the initial JS and CSS 250 KB compressed.
// Measured on the built files, not the page, so the number does not depend on what the browser
// happens to cache. The per-picture budget is checked by npm test (src/pictures), before the build.

const kilobyte = 1024
const assetsDir = new URL('../dist/assets/', import.meta.url)

test('the built JS and CSS total at most 250 KB gzip-compressed', () => {
  const files = readdirSync(assetsDir).filter((name) => /\.(js|css)$/.test(name))
  expect(files, 'JS and CSS files in dist/assets').not.toHaveLength(0)
  const compressed = files.reduce((total, name) => total + gzipSync(readFileSync(new URL(name, assetsDir))).length, 0)
  expect(compressed, `gzip size of ${files.join(', ')} in bytes`).toBeLessThanOrEqual(250 * kilobyte)
})

// REQ-CR-260002: no password, token or key in any published file. The patterns are the shapes of real
// credentials: key blocks, provider tokens, signed tokens, and a secret-looking value given a name.
const SECRET_SHAPES: readonly [string, RegExp][] = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['an Anthropic or OpenAI key', /\bsk-(ant-)?[A-Za-z0-9_-]{20,}/],
  ['an AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['a Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['a signed token (JWT)', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./],
  ['a bearer token', /Bearer [A-Za-z0-9._~+/-]{20,}/],
  ['a named secret', /\b(password|passwd|secret|api[_-]?key|token)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i],
]
const distDir = new URL('../dist/', import.meta.url)

test('the built files hold no password, token or key', () => {
  const files = readdirSync(distDir, { recursive: true, encoding: 'utf8' }).filter((name) => /\.(html|js|css|json|svg|txt|map)$/.test(name))
  expect(files, 'text files in dist').not.toHaveLength(0)
  const found = files.flatMap((name) => {
    const text = readFileSync(new URL(name, distDir), 'utf8')
    return SECRET_SHAPES.filter(([, shape]) => shape.test(text)).map(([what]) => `${what} in ${name}`)
  })
  expect(found).toEqual([])
})

test("the built page's policy lets it talk to the engine's origin only, with no inline script or eval", () => {
  const html = readFileSync(new URL('index.html', distDir), 'utf8')
  const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1]?.replaceAll('&#39;', "'")
  expect(meta, 'the Content-Security-Policy in dist/index.html').toBeDefined()
  const directives = new Map(meta!.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1).join(' ')]))
  expect(directives.get('connect-src')).toBe(new URL(BUILD_ENGINE_URL).origin)
  expect(directives.get('script-src')).toBe("'self'")
  expect(meta).not.toMatch(/unsafe-(inline|eval)/)
  expect(html.indexOf('Content-Security-Policy'), 'the policy before the first script').toBeLessThan(html.indexOf('<script'))
})
