import { dropDraft, entriesOf, initialDrafts, stepReps, stepWeight, weightText } from './log-draft'
import { row } from './test-support/fake-engine'

const last = (entries: { reps: number; weight: number | null }[]) => ({ date: '2026-12-11', entries })

describe('where logging starts', () => {
  it('the first time: the default reps and no weight', () => {
    expect(initialDrafts(row(1, 'squat', { reps: 12 }))).toEqual([{ reps: '12', weight: '' }])
  })

  it("after a save: the default reps and last time's top weight", () => {
    const r = row(1, 'squat', { lastTime: last([{ reps: 6, weight: 62.5 }, { reps: 4, weight: 50 }]) })
    expect(initialDrafts(r)).toEqual([{ reps: '10', weight: '62.5' }])
  })

  it("after a bodyweight save: no weight", () => {
    expect(initialDrafts(row(1, 'plank', { lastTime: last([{ reps: 12, weight: null }]) }))).toEqual([{ reps: '10', weight: '' }])
  })

  it("already saved today: today's entries, to correct them", () => {
    const r = row(1, 'squat', { saved: last([{ reps: 6, weight: 60 }, { reps: 4, weight: 50 }]) })
    expect(initialDrafts(r)).toEqual([{ reps: '6', weight: '60' }, { reps: '4', weight: '50' }])
  })

  it("a drop set starts from last time's, else from the first entry", () => {
    const first = { reps: '8', weight: '60' }
    expect(dropDraft(row(1, 'squat', { lastTime: last([{ reps: 6, weight: 60 }, { reps: 4, weight: 45 }]) }), first))
      .toEqual({ reps: '4', weight: '45' })
    expect(dropDraft(row(1, 'squat'), first)).toEqual(first)
  })
})

describe('the steps', () => {
  it.each([['10', 1, '11'], ['10', -1, '9'], ['1', -1, '1'], ['', 1, '1'], ['x', -1, '1']])(
    'reps %s by %d gives %s', (text, delta, next) => expect(stepReps(text, delta)).toBe(next))

  it.each([
    ['60', 1, 1, '61'], ['60', -1, 2.5, '57.5'], ['0.1', 1, 0.2, '0.3'], ['1', -1, 1, ''], ['', 1, 1, '1'], ['', -1, 1, ''],
    ['abc', 1, 1, '1'],
  ])('weight %s by %d steps of %d gives %s', (text, delta, step, next) => expect(stepWeight(text, delta, step)).toBe(next))

  it('writes a weight without float noise', () => {
    expect(weightText(0.1 + 0.2)).toBe('0.3')
    expect(weightText(null)).toBe('')
  })
})

describe('what can be saved', () => {
  it('reps and a weight, or reps with no weight', () => {
    expect(entriesOf([{ reps: '6', weight: '60' }, { reps: ' 4 ', weight: '50,5' }])).toEqual(
      [{ reps: 6, weight: 60 }, { reps: 4, weight: 50.5 }])
    expect(entriesOf([{ reps: '12', weight: ' ' }])).toEqual([{ reps: 12, weight: null }])
  })

  it.each([
    [{ reps: '0', weight: '60' }], [{ reps: '', weight: '60' }], [{ reps: '2.5', weight: '60' }], [{ reps: '-1', weight: '' }],
    [{ reps: '10', weight: '0' }], [{ reps: '10', weight: '-5' }], [{ reps: '10', weight: 'heavy' }],
  ])('not %o', (draft) => expect(entriesOf([draft])).toBeNull())
})
