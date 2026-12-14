import { describe, expect, it } from 'vitest'

// Module boundaries (project-instructions §2, EPIC-260007), checked on the source text, so a stray
// import fails the unit suite instead of waiting for a review to notice it.

interface Edge {
  file: string
  specifier: string
  from: string
  to: string
}

interface Rule {
  name: string
  applies: (edge: Edge) => boolean
  allows: (edge: Edge) => boolean
  /** A file that breaks the rule, proving the rule can fail. */
  counterexample: Record<string, string>
}

const thisFile = './architecture.test.ts'
const sources = import.meta.glob<string>('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true })

// A specifier may sit in any quote, a template literal included, and comments may come before it.
// Comments are skipped where they can appear, never stripped from the source first: stripping
// `/* … */` would also cut into glob strings such as './**/*.ts'.
const importPatterns = [
  /^[ \t]*(?:import|export)\s(?:[\w\s{},*$]|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*?\bfrom\s*['"`]([^'"`]+)['"`]/gm,
  /^[ \t]*import\s*['"`]([^'"`]+)['"`]/gm,
  /\bimport\s*\(\s*(?:(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*)*['"`]([^'"`]+)['"`]/g,
  /\bnew\s+URL\(\s*['"`]([^'"`]+)['"`]\s*,\s*import\.meta\.url\b/g,
]
const globPattern = /import\.meta\.glob(?:<[^>]*>)?\(\s*(\[[^\]]*\]|'[^']*'|"[^"]*"|`[^`]*`)/g

function importSpecifiers(source: string): string[] {
  const specifiers = importPatterns.flatMap((pattern) => [...source.matchAll(pattern)].map((m) => m[1] ?? ''))
  const globs = [...source.matchAll(globPattern)].flatMap((m) => [...(m[1] ?? '').matchAll(/['"`]!?([^'"`]+)['"`]/g)])
  return [...specifiers, ...globs.map((m) => m[1] ?? '')]
}

/** `features/<slice>` for a feature, the folder under src for other modules, `src` for its root files. */
function moduleOf(path: string): string {
  const [top, area, slice] = path.split('/')
  if (top !== 'src') return top === 'content' ? 'content' : 'outside-src'
  if (area === 'features') return `features/${slice}`
  // `src/main.tsx` is a root file; `src/engine-client` (a folder's index) is that module.
  return path.split('/').length === 2 && (area ?? '').includes('.') ? 'src' : (area ?? 'src')
}

function edgesOf(files: Record<string, string>): Edge[] {
  return Object.entries(files).flatMap(([file, source]) =>
    importSpecifiers(source)
      .filter((specifier) => /^[./]/.test(specifier)) // packages are not modules of this project
      .map((specifier) => {
        const target = new URL(specifier, `file:///${file}`).pathname.slice(1)
        return { file, specifier, from: moduleOf(file), to: moduleOf(target) }
      }),
  )
}

function violations(rule: Rule, edges: Edge[]): string[] {
  return edges.filter((e) => rule.applies(e) && !rule.allows(e)).map((e) => `${e.file} imports '${e.specifier}'`)
}

const rules: Rule[] = [
  {
    name: 'src/engine-client imports nothing outside itself',
    applies: (e) => e.from === 'engine-client',
    allows: (e) => e.to === 'engine-client',
    counterexample: { 'src/engine-client/engine-client.ts': "import { App } from '../app-shell/App'" },
  },
  {
    name: 'a feature imports only its own slice, src/engine-client, src/pictures and src/ui-primitives',
    applies: (e) => e.from.startsWith('features/'),
    allows: (e) => [e.from, 'engine-client', 'pictures', 'ui-primitives'].includes(e.to),
    counterexample: { 'src/features/today-workout/workout.tsx': "import { App } from '../../app-shell/App'" },
  },
  {
    name: 'src/ui-primitives imports nothing project-specific',
    applies: (e) => e.from === 'ui-primitives',
    allows: (e) => e.to === 'ui-primitives',
    counterexample: { 'src/ui-primitives/button.tsx': "import type { Workout } from '../engine-client/types'" },
  },
  {
    name: 'src/pictures imports nothing of the project but content/',
    applies: (e) => e.from === 'pictures',
    allows: (e) => e.to === 'pictures' || e.to === 'content',
    counterexample: { 'src/pictures/index.ts': "import { App } from '../app-shell/App'" },
  },
  {
    // The engine serves the workouts (ADR-260009); content/ holds only the pictures and their credits.
    name: 'only src/pictures reads content/',
    applies: (e) => e.from !== 'pictures',
    allows: (e) => e.to !== 'content',
    counterexample: { 'src/app-shell/App.tsx': "import credits from '../../content/picture-credits.json'" },
  },
]

const projectFiles = Object.fromEntries(
  Object.entries(sources)
    .filter(([key]) => key !== thisFile)
    .map(([key, source]) => [`src/${key.slice(2)}`, source]),
)

describe('module boundaries', () => {
  it.each(rules)('$name', (rule) => {
    expect(violations(rule, edgesOf(projectFiles))).toEqual([])
  })

  it.each(rules)('catches a break of: $name', (rule) => {
    expect(violations(rule, edgesOf(rule.counterexample))).toHaveLength(1)
  })

  it('checks an import of a folder by the module it names', () => {
    const rule = rules.find((r) => r.name.startsWith('a feature imports only'))!
    const files = { 'src/features/today-workout/page.ts': "import { App } from '../../app-shell'" }
    expect(violations(rule, edgesOf(files))).toHaveLength(1)
  })

  it('reads the source of every module', () => {
    expect(Object.keys(projectFiles)).toEqual(expect.arrayContaining(['src/main.tsx', 'src/engine-client/index.ts', 'src/pictures/index.ts']))
  })

  it('finds every form of import', () => {
    const source = [
      "import type { A } from './a'",
      'import {\n  b,\n  c,\n} from "../b"',
      "export * from './c'",
      "import './d.css'",
      "const e = await import('./e')",
      "const f = import.meta.glob<string>(['../f/*.json', '!../f/skip.json'], { eager: true })",
      "import { useState } from 'react'",
      'export const g = items.map((item) => item.from)',
      "import {\n  h, // why\n  /* note */ i,\n} from '../h'",
      "const j = await import(/* @vite-ignore */ './j')",
      'const k = await import(`./k`)',
      'const l = import.meta.glob(`../l/*.json`)',
      "const m = new URL('../m/a.svg', import.meta.url)",
    ].join('\n')
    expect(importSpecifiers(source).sort()).toEqual(
      [
        ...['./a', '../b', './c', './d.css', './e', '../f/*.json', '../f/skip.json', 'react'],
        ...['../h', './j', './k', '../l/*.json', '../m/a.svg'],
      ].sort(),
    )
  })
})
