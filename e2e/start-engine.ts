import { spawn } from 'node:child_process'
import { ENGINE_DIR, ENGINE_PYTHON, prepareDataDir, SITE_ORIGIN, TEST_ENGINE_PORT } from './environment.ts'

// Started by Playwright before the tests (playwright.config.ts, webServer): a local engine on a fresh
// data folder, answering only the site's origin, as the live engine answers only the Pages origin.

const engine = spawn(ENGINE_PYTHON, ['-m', 'liftrack_server'], {
  cwd: ENGINE_DIR,
  stdio: 'inherit',
  env: {
    ...process.env,
    LIFTRACK_DATA_DIR: prepareDataDir(),
    LIFTRACK_ALLOWED_ORIGIN: SITE_ORIGIN,
    LIFTRACK_PORT: String(TEST_ENGINE_PORT),
  },
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => engine.kill(signal))
engine.on('error', (error) => {
  console.error(`Could not start the engine with ${ENGINE_PYTHON}: ${error.message}`)
  process.exit(1)
})
engine.on('exit', (code) => process.exit(code ?? 1))
