import { defineConfig } from '@playwright/test'
import { SITE_BASE_PATH, SITE_PORT, SITE_ORIGIN, TEST_ENGINE_PORT } from './e2e/environment.ts'

// The built site is served under a sub-path, as GitHub Pages serves a project site
// (<owner>.github.io/<repo>/). An asset URL that ignores the relative base then 404s here too,
// instead of first showing up as a blank page on deploy day (EPIC-260007).
const siteUrl = `${SITE_ORIGIN}${SITE_BASE_PATH}`

export default defineConfig({
  testDir: './e2e',
  // One engine and one demo user serve every test, and each test starts by forgetting the saved
  // workouts (e2e/fixtures.ts), so the tests run one at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  // A local engine has no flaky network to retry over; a retry would only hide a real fault.
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: siteUrl,
    trace: 'retain-on-failure',
    // The engine refuses a date more than a day from its UTC date, and the page sends its local date.
    timezoneId: 'UTC',
  },
  projects: [
    {
      // REQ-QR-260001's reference phone: 360 × 640 CSS px, touch only.
      name: 'mobile-chromium',
      use: {
        browserName: 'chromium',
        viewport: { width: 360, height: 640 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
  ],
  webServer: [
    {
      // Serves the existing dist/ — it never builds, so CI checks the very files it deploys.
      // Run `npm run build` first; preview refuses to start without dist/.
      command: `npx vite preview --base ${SITE_BASE_PATH} --port ${SITE_PORT} --strictPort`,
      url: siteUrl,
      reuseExistingServer: false,
    },
    {
      // A local engine from the liftrack_engine checkout (LIFTRACK_ENGINE_DIR), on a fresh data folder.
      command: 'node e2e/start-engine.ts',
      // The engine answers only POST, so readiness is its port accepting connections.
      port: TEST_ENGINE_PORT,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
})
