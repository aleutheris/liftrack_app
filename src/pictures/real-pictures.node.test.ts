// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The check over content/pictures/, read from disk: the pictures stay in the app (ADR-260009) while
// the engine names them. The rules come from the retired content check (ADR-260008, EPIC-260007).
const contentDir = fileURLToPath(new URL('../../content/', import.meta.url))
const picturesDir = join(contentDir, 'pictures')

// The build imports every picture by its path, where '#' or '?' breaks the import.
const PLAIN_FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const PICTURE_EXTENSIONS = ['.webp', '.jpg', '.jpeg', '.png', '.avif', '.svg']
// About 0.5 s a picture on REQ-QR-260002's 1.6 Mbps; the owner set 100 KB on 2026-09-29. Six exercises
// show at most 12 pictures, 1200 KB, inside the old 1500 KB workout budget, which therefore needs no
// check of its own.
const PICTURE_BYTES_MAX = 100 * 1024
const CREDIT_FIELDS = ['author', 'license', 'licenseUrl', 'source']

const pictures = readdirSync(picturesDir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.'))
const credits = JSON.parse(readFileSync(join(contentDir, 'picture-credits.json'), 'utf8')) as Record<string, Record<string, unknown>>

const isHttps = (value: unknown) => typeof value === 'string' && /^https:\/\/\S+$/.test(value)

describe('the pictures in content/pictures/', () => {
  it('are there', () => {
    expect(pictures.length).toBeGreaterThan(0)
  })

  it('have plain names the build can import, and an image type', () => {
    const bad = pictures.map((p) => p.name)
      .filter((name) => !PLAIN_FILE_NAME.test(name) || !PICTURE_EXTENSIONS.some((ext) => name.endsWith(ext)))
    expect(bad).toEqual([])
  })

  it('each weigh at most 100 KB', () => {
    const heavy = pictures.filter((p) => statSync(join(picturesDir, p.name)).size > PICTURE_BYTES_MAX).map((p) => p.name)
    expect(heavy).toEqual([])
  })

  it('carry credits only for files that exist, each with its four fields and https links', () => {
    const names = new Set(pictures.map((p) => p.name))
    const problems = Object.entries(credits).flatMap(([name, credit]) => [
      ...(names.has(name) ? [] : [`${name}: no such picture`]),
      ...(Object.keys(credit).sort().join() === [...CREDIT_FIELDS].sort().join() ? [] : [`${name}: needs exactly ${CREDIT_FIELDS.join(', ')}`]),
      ...(CREDIT_FIELDS.every((f) => typeof credit[f] === 'string' && credit[f] !== '') ? [] : [`${name}: a field is empty`]),
      ...(isHttps(credit.licenseUrl) && isHttps(credit.source) ? [] : [`${name}: links must be https`]),
    ])
    expect(problems).toEqual([])
  })
})
