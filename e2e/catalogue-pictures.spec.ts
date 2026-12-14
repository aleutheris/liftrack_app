import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { ENGINE_CATALOGUE, PICTURES_DIR } from './environment'

// The engine names each exercise's pictures and this app holds the files (ADR-260009). A name with no
// file would only show "Photo 1 missing" on the phone, so the pairing is checked here, across the
// whole catalogue rather than the twelve pictures one generated workout happens to show.

interface Catalogue {
  readonly exercises: Record<string, { readonly name: string; readonly pictures: readonly string[] }>
}

test('every picture the engine’s catalogue names is in content/pictures/', () => {
  const catalogue = JSON.parse(readFileSync(ENGINE_CATALOGUE, 'utf8')) as Catalogue
  const exercises = Object.values(catalogue.exercises)
  expect(exercises, 'exercises in the catalogue').not.toHaveLength(0)
  const missing = exercises.flatMap((exercise) =>
    exercise.pictures.filter((name) => !existsSync(join(PICTURES_DIR, name))).map((name) => `${exercise.name}: ${name}`),
  )
  expect(missing, 'pictures named by the engine but not in content/pictures/').toEqual([])
})
