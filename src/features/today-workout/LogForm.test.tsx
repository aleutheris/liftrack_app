import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import type { WorkoutExercise } from '../../engine-client'
import { LogForm, type SaveSlot } from './LogForm'
import { row } from './test-support/fake-engine'

function show(r: WorkoutExercise, onSave: SaveSlot = vi.fn(async () => null)) {
  const view = render(<LogForm row={r} onSave={onSave} />)
  return { ...view, onSave, user: userEvent.setup() }
}

const save = () => screen.getByRole('button', { name: /^Save/ })
const withLast = row(3, 'squat', { weightStep: 2.5, lastTime: { date: '2026-12-11', entries: [{ reps: 8, weight: 60 }] } })

describe('logging the last set', () => {
  it("saves at the defaults in one tap: the default reps and last time's weight", async () => {
    const { onSave, user } = show(withLast)
    await user.click(save())
    expect(onSave).toHaveBeenCalledWith(3, [{ reps: 10, weight: 60 }])
  })

  it("moves the reps by one and the weight by the engine's step", async () => {
    const { onSave, user } = show(withLast)
    await user.click(screen.getByRole('button', { name: 'More weight' }))
    await user.click(screen.getByRole('button', { name: 'More weight' }))
    await user.click(screen.getByRole('button', { name: 'Fewer reps' }))
    await user.click(screen.getByRole('button', { name: 'More reps' }))
    await user.click(screen.getByRole('button', { name: 'Fewer reps' }))
    await user.click(screen.getByRole('button', { name: 'Less weight' }))
    expect(screen.getByLabelText('Weight in kg')).toHaveValue('62.5')
    await user.click(save())
    expect(onSave).toHaveBeenCalledWith(3, [{ reps: 9, weight: 62.5 }])
  })

  it('takes typed values, and an empty weight is bodyweight', async () => {
    const { onSave, user } = show(withLast)
    await user.clear(screen.getByLabelText('Reps'))
    await user.type(screen.getByLabelText('Reps'), '12')
    await user.clear(screen.getByLabelText('Weight in kg'))
    await user.click(save())
    expect(onSave).toHaveBeenCalledWith(3, [{ reps: 12, weight: null }])
  })

  it('adds and removes a drop set', async () => {
    const { onSave, user } = show(withLast)
    await user.click(screen.getByRole('button', { name: 'Add a drop set' }))
    await user.click(screen.getByRole('button', { name: 'Fewer reps (drop set)' }))
    await user.click(screen.getByRole('button', { name: 'Less weight (drop set)' }))
    await user.click(screen.getByRole('button', { name: 'More reps (drop set)' }))
    await user.click(screen.getByRole('button', { name: 'Fewer reps (drop set)' }))
    await user.click(screen.getByRole('button', { name: 'More weight (drop set)' }))
    await user.click(screen.getByRole('button', { name: 'Less weight (drop set)' }))
    await user.clear(screen.getByLabelText('Reps (drop set)'))
    await user.type(screen.getByLabelText('Reps (drop set)'), '4')
    await user.clear(screen.getByLabelText('Weight in kg (drop set)'))
    await user.type(screen.getByLabelText('Weight in kg (drop set)'), '50')
    await user.click(save())
    expect(onSave).toHaveBeenLastCalledWith(3, [{ reps: 10, weight: 60 }, { reps: 4, weight: 50 }])
    await user.click(screen.getByRole('button', { name: 'Remove the drop set' }))
    expect(screen.queryByLabelText('Reps (drop set)')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add a drop set' })).toBeInTheDocument()
  })

  it('cannot save reps below 1 or a weight of 0, and says why', async () => {
    const { onSave, user } = show(withLast)
    await user.clear(screen.getByLabelText('Weight in kg'))
    await user.type(screen.getByLabelText('Weight in kg'), '0')
    expect(screen.getByText('Reps must be 1 or more, and a weight above 0 or empty.')).toBeInTheDocument()
    expect(save()).toBeDisabled()
    await user.click(save())
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows "saving" until the engine answers, and cannot save twice meanwhile', async () => {
    let answer: (problem: string | null) => void = () => undefined
    const onSave = vi.fn<SaveSlot>(() => new Promise((resolve) => { answer = resolve }))
    const { user } = show(withLast, onSave)
    await user.click(save())
    expect(screen.getByTestId('save-status')).toHaveTextContent('Saving…')
    expect(save()).toBeDisabled()
    answer(null)
    expect(await screen.findByRole('button', { name: 'Save' })).toBeEnabled()
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('keeps the values and says why when a save fails', async () => {
    const { user } = show(withLast, vi.fn(async () => "Couldn't reach the engine. (UNREACHABLE)"))
    await user.click(screen.getByRole('button', { name: 'More weight' }))
    await user.click(save())
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't reach the engine. (UNREACHABLE)")
    expect(screen.getByLabelText('Weight in kg')).toHaveValue('62.5')
    expect(screen.getByTestId('save-status')).toHaveTextContent('')
  })

  it("shows today's save, starts from it, and offers to save again", () => {
    show(row(2, 'squat', { saved: { date: '2026-12-14', entries: [{ reps: 6, weight: 60 }, { reps: 4, weight: 50 }] } }))
    expect(screen.getByTestId('save-status')).toHaveTextContent('Saved: 6 × 60 kg + 4 × 50 kg')
    expect(screen.getByLabelText('Reps (drop set)')).toHaveValue('4')
    expect(save()).toHaveAccessibleName('Save again')
  })
})
