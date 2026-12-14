import { exercisesOf, musclesOf, pickGroup, pickMuscle, startChoice } from './swap-choice'
import { TREE } from './test-support/fake-engine'

describe('where the swap dropdowns stand', () => {
  it("open on the slot's own group and muscle, at the first exercise not in the workout", () => {
    expect(startChoice(TREE, 'legs', 'quads', ['upper-1'])).toEqual({ group: 'legs', muscle: 'quads', exercise: 'lunge' })
  })

  it('open on the first muscle of the group when the muscle is gone, and the first group when the group is', () => {
    expect(startChoice(TREE, 'legs', 'calves', [])).toEqual({ group: 'legs', muscle: 'quads', exercise: 'upper-1' })
    expect(startChoice(TREE, 'arms', 'triceps', [])).toEqual({ group: 'legs', muscle: 'quads', exercise: 'upper-1' })
  })

  it('pass over a parked exercise while another is free, and offer it when nothing else is', () => {
    expect(startChoice(TREE, 'legs', 'quads', ['lunge'])).toEqual({ group: 'legs', muscle: 'quads', exercise: 'upper-1' })
    expect(startChoice(TREE, 'legs', 'quads', ['upper-1', 'lunge'])).toEqual({ group: 'legs', muscle: 'quads', exercise: 'goblet' })
  })

  it('choose nothing when every exercise of the muscle is in the workout', () => {
    expect(startChoice(TREE, 'core', 'front', ['plank'])).toEqual({ group: 'core', muscle: 'front', exercise: '' })
  })

  it('start a new group on its first muscle, and a new muscle on its first free exercise', () => {
    expect(pickGroup(TREE, 'core', [])).toEqual({ group: 'core', muscle: 'front', exercise: 'plank' })
    const legs = { group: 'legs', muscle: 'quads', exercise: 'lunge' }
    expect(pickMuscle(TREE, legs, 'hams', [])).toEqual({ group: 'legs', muscle: 'hams', exercise: 'curl' })
  })

  it('list the muscles of the group and the exercises of the muscle', () => {
    expect(musclesOf(TREE, 'legs').map((m) => m.id)).toEqual(['quads', 'hams'])
    expect(exercisesOf(TREE, { group: 'legs', muscle: 'quads', exercise: '' }).map((e) => e.id)).toEqual(['upper-1', 'goblet', 'lunge'])
    expect(musclesOf(TREE, 'arms')).toEqual([])
    expect(exercisesOf(TREE, { group: 'legs', muscle: 'calves', exercise: '' })).toEqual([])
  })

  it('choose nothing in an empty tree', () => {
    expect(startChoice([], 'legs', 'quads', [])).toEqual({ group: '', muscle: '', exercise: '' })
  })
})
