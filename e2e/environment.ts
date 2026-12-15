import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ENGINE_URL_VARIABLE, LOCAL_ENGINE_URL } from '../src/engine-client/engine-url.ts'

// Where the end-to-end run finds the site and its engine (EPIC-260011). The site is the built dist/,
// served under a sub-path as GitHub Pages serves a project site; the engine is a local one, started
// from a checkout of liftrack_engine with a fresh data folder, so no run ever touches the live engine.

const appRoot = fileURLToPath(new URL('../', import.meta.url))

export const SITE_PORT = 4173
export const SITE_BASE_PATH = '/liftrack/'
export const SITE_ORIGIN = `http://localhost:${SITE_PORT}`

/** Its own port, so an engine already running for `npm run dev` (on 5675) is never used or changed. */
export const TEST_ENGINE_PORT = 5685
export const TEST_ENGINE_URL = `http://localhost:${TEST_ENGINE_PORT}/api`

/** The address the build was made with; the tests send what the page asks of it to the test engine. */
export const BUILD_ENGINE_URL = process.env[ENGINE_URL_VARIABLE] ?? LOCAL_ENGINE_URL

/**
 * The engine's checkout: LIFTRACK_ENGINE_DIR when set; otherwise `liftrack_engine` inside this
 * repository (where CI checks it out, git-ignored) or beside it (where it sits on the owner's machine).
 */
const ENGINE_PLACES = [join(appRoot, 'liftrack_engine'), join(appRoot, '..', 'liftrack_engine')]
export const ENGINE_DIR = process.env.LIFTRACK_ENGINE_DIR ?? ENGINE_PLACES.find((dir) => existsSync(dir)) ?? ENGINE_PLACES[0]!
export const ENGINE_PYTHON = process.env.LIFTRACK_ENGINE_PYTHON ?? join(ENGINE_DIR, '.venv', 'bin', 'python')
export const ENGINE_CATALOGUE = join(ENGINE_DIR, 'liftrack_server', 'data', 'catalogue.json')
export const PICTURES_DIR = join(appRoot, 'content', 'pictures')

const DATA_DIR = join(tmpdir(), `liftrack-e2e-engine-${TEST_ENGINE_PORT}`)
const DEMO_SETTINGS = join(ENGINE_DIR, 'deployment', 'users', 'demo', 'settings.json')

export interface Account {
  readonly name: string
  readonly password: string
}

/** The engine's committed demo account, read from the checkout rather than repeated here. */
export function demoAccount(): Account {
  return JSON.parse(readFileSync(join(ENGINE_DIR, 'deployment', 'demo_account.json'), 'utf8')) as Account
}

/**
 * The exercise the run's settings give a range of reps (10–12, per leg) and the light label, so one card
 * shows all three that REQ-FR-260003 names. The demo settings have ranges (four shoulder exercises) but
 * none on an exercise with a side, and no light exercise with a side.
 */
export const RANGED_EXERCISE = { id: 'bulgarian-split-squat', reps: 10, repsMax: 12, per: 'leg' } as const

interface TreeSettings {
  weekday_filters: Record<string, string>
  default_filter: string
  weight_step: number
  tree: { muscles: { exercises: { id: string; reps_max?: number; light?: boolean }[] }[] }[]
}

/** The demo user's committed settings, with RANGED_EXERCISE given its range and light label. */
function runSettings(): TreeSettings {
  const settings = JSON.parse(readFileSync(DEMO_SETTINGS, 'utf8')) as TreeSettings
  const ranged = settings.tree.flatMap((g) => g.muscles.flatMap((m) => m.exercises)).find((e) => e.id === RANGED_EXERCISE.id)
  if (!ranged) throw new Error(`The demo settings no longer hold ${RANGED_EXERCISE.id}; choose another ranged exercise.`)
  ranged.reps_max = RANGED_EXERCISE.repsMax
  ranged.light = true
  return settings
}

/** The settings the test engine serves. */
export function demoSettings(): TreeSettings {
  return JSON.parse(readFileSync(join(DATA_DIR, 'users', 'demo', 'settings.json'), 'utf8')) as TreeSettings
}

/** The data folder for one run: empty, apart from the demo user's settings (see runSettings). */
export function prepareDataDir(): string {
  if (!existsSync(DEMO_SETTINGS)) {
    throw new Error(`No liftrack_engine checkout at ${ENGINE_DIR}; set LIFTRACK_ENGINE_DIR to one.`)
  }
  rmSync(DATA_DIR, { recursive: true, force: true })
  mkdirSync(join(DATA_DIR, 'users', 'demo'), { recursive: true })
  writeFileSync(join(DATA_DIR, 'users', 'demo', 'settings.json'), JSON.stringify(runSettings(), null, 2))
  return DATA_DIR
}

/**
 * Forgets every saved workout, so each test starts on a day with none. The engine reads its files on
 * every request, so this needs no restart; the sessions stay, which no test depends on.
 */
export function forgetHistory(): void {
  rmSync(join(DATA_DIR, 'users', 'demo', 'history'), { recursive: true, force: true })
}
