/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { checkEngineUrl, contentSecurityPolicy, ENGINE_URL_VARIABLE, LOCAL_ENGINE_URL } from './src/engine-client/engine-url.ts'

// Build identifier shown in the footer (EPIC-260007): GitHub Pages keeps no access logs, so this is
// the only way to tell which build a phone is running. CI provides GITHUB_SHA; local builds say "local".
const buildCommit = (process.env.GITHUB_SHA ?? 'local').slice(0, 7)
const buildTime = new Date().toISOString()

export default defineConfig(({ command }) => {
  // The engine's address (REQ-OR-260001, REQ-CR-260002). A build must name it; the dev server and the
  // tests fall back to a local engine.
  const engineUrl = checkEngineUrl(process.env[ENGINE_URL_VARIABLE] ?? (command === 'build' ? undefined : LOCAL_ENGINE_URL))
  return {
    // Relative asset URLs, so one build works as a project site (/<repo>/) or on a custom domain.
    // The hosting-target decision stays open in ADR-260002 / EPIC-260002.
    base: './',
    plugins: [
      react(),
      {
        // The built page only: the dev server injects inline scripts of its own.
        name: 'content-security-policy',
        apply: 'build',
        transformIndexHtml: () => [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy(engineUrl) },
            injectTo: 'head-prepend',
          },
        ],
      },
    ],
    define: {
      __BUILD_COMMIT__: JSON.stringify(buildCommit),
      __BUILD_TIME__: JSON.stringify(buildTime),
      __ENGINE_URL__: JSON.stringify(engineUrl),
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test-setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'text-summary', 'json-summary'],
        // scripts/check-live-site.ts stays out: it fetches the live site and retries as soon as it is
        // imported, so nothing can import it. What it decides — which files a page references, whether
        // each was served properly, how long to keep retrying — lives in the two files named here.
        include: ['src/**/*.{ts,tsx}', 'scripts/page-assets.ts', 'scripts/retry-window.ts'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/test-setup.ts', 'src/main.tsx', 'src/vite-env.d.ts'],
        // EPIC-260007: full coverage, enforced in CI so it cannot slip unnoticed.
        thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
      },
    },
  }
})
