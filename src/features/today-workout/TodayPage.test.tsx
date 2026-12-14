import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import type { EngineClient, Workout } from '../../engine-client'
import { TodayPage } from './TodayPage'
import { withSlot } from './use-today'
import { DATE, fakeEngine, noPictures, refusal, row, unreachable, workoutOf } from './test-support/fake-engine'

function show(client: EngineClient, token: string | null = 'token-1', onSignInLost = vi.fn()) {
  const view = render(<TodayPage client={client} token={token} date={DATE} pictures={noPictures} onSignInLost={onSignInLost} />)
  return { ...view, onSignInLost, user: userEvent.setup() }
}

const cards = () => within(screen.getByRole('list', { name: 'Exercises' })).getAllByRole('article')

describe("today's page", () => {
  it('offers the filter the weekday suggests, and Generate, before anything is generated', async () => {
    const client = fakeEngine()
    show(client)
    expect(await screen.findByLabelText('Workout')).toHaveValue('upper')
    expect(screen.getByRole('button', { name: 'Generate' })).toBeEnabled()
    expect(screen.queryByRole('list', { name: 'Exercises' })).not.toBeInTheDocument()
    expect(client.today).toHaveBeenCalledWith('token-1', DATE)
  })

  it('generates the chosen filter and shows the six in the engine order', async () => {
    const client = fakeEngine()
    const { user } = show(client)
    await user.selectOptions(await screen.findByLabelText('Workout'), 'legs')
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    expect(cards()).toHaveLength(6)
    expect(cards()[0]).toHaveAccessibleName('Exercise legs-1')
    expect(client.generate).toHaveBeenCalledWith('token-1', DATE, 'legs')
    expect(screen.getByRole('button', { name: 'Generate again' })).toBeEnabled()
  })

  it('shows a stored workout on opening, with its own filter chosen', async () => {
    show(fakeEngine({}, workoutOf('legs')))
    expect(await screen.findByLabelText('Workout')).toHaveValue('legs')
    expect(cards()).toHaveLength(6)
  })

  it('offers no Generate once something is saved, and names the filter', async () => {
    show(fakeEngine({}, workoutOf('legs', true)))
    expect(await screen.findByTestId('locked-filter')).toHaveTextContent('Legs')
    expect(screen.queryByRole('button', { name: /Generate/ })).not.toBeInTheDocument()
  })

  it('names a filter the engine no longer lists by its id', async () => {
    show(fakeEngine({}, workoutOf('arms', true)))
    expect(await screen.findByTestId('locked-filter')).toHaveTextContent('arms')
  })

  it('cannot generate twice at once', async () => {
    let finish = () => undefined as void
    const client = fakeEngine({ generate: vi.fn(() => new Promise<Workout>((resolve) => { finish = () => resolve(workoutOf('upper')) })) })
    const { user } = show(client)
    await user.click(await screen.findByRole('button', { name: 'Generate' }))
    expect(screen.getByRole('button', { name: 'Generating…' })).toBeDisabled()
    finish()
    expect(await screen.findByRole('button', { name: 'Generate again' })).toBeEnabled()
  })

  it('shows the sets guide', async () => {
    show(fakeEngine())
    expect(await screen.findByText('How to do the sets')).toBeInTheDocument()
    expect(screen.getByText('Warm up first.')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Reps' })).toBeInTheDocument()
  })

  it('asks nothing of Generate while sign-in is asked again, and keeps the page', async () => {
    const client = fakeEngine({}, workoutOf('upper'))
    const view = show(client)
    await screen.findByLabelText('Workout')
    view.rerender(<TodayPage client={client} token={null} date={DATE} pictures={noPictures} onSignInLost={view.onSignInLost} />)
    await view.user.click(screen.getByRole('button', { name: 'Generate again' }))
    expect(client.generate).not.toHaveBeenCalled()
    expect(cards()).toHaveLength(6)
  })

  it('shows no guide when the settings hold none', async () => {
    const client = fakeEngine()
    vi.mocked(client.today).mockResolvedValue({ date: DATE, suggestedFilter: 'upper', filters: [], workout: null, guide: null })
    show(client)
    await screen.findByLabelText('Workout')
    expect(screen.queryByText('How to do the sets')).not.toBeInTheDocument()
  })

  it.each([
    [unreachable(), "Couldn't reach the engine. Check the connection and try again. (UNREACHABLE)"],
    [refusal('BAD_DATE'), `The engine refused today's date, ${DATE}. Check the phone's date. (BAD_DATE)`],
    [refusal('UNKNOWN', 'odd'), 'The engine refused: odd (UNKNOWN)'],
  ])('says why today could not load, with a code, and tries again', async (error, message) => {
    const client = fakeEngine()
    vi.mocked(client.today).mockRejectedValueOnce(error)
    const { user } = show(client)
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByLabelText('Workout')).toBeInTheDocument()
  })

  it('says why Generate failed and keeps the page', async () => {
    const client = fakeEngine({ generate: vi.fn(async () => { throw refusal('WORKOUT_LOCKED', 'locked') }) })
    const { user } = show(client)
    await user.click(await screen.findByRole('button', { name: 'Generate' }))
    expect(screen.getByRole('alert')).toHaveTextContent('The engine refused: locked (WORKOUT_LOCKED)')
    expect(screen.getByLabelText('Workout')).toBeInTheDocument()
  })

  it('reports a lost sign-in on opening or on Generate, and keeps what it shows', async () => {
    const client = fakeEngine()
    vi.mocked(client.today).mockRejectedValueOnce(refusal('UNAUTHENTICATED'))
    const first = show(client)
    await vi.waitFor(() => expect(first.onSignInLost).toHaveBeenCalledTimes(1))
    first.unmount()

    const later = fakeEngine({ generate: vi.fn(async () => { throw refusal('UNAUTHENTICATED') }) }, workoutOf('upper'))
    const second = show(later)
    await second.user.click(await screen.findByRole('button', { name: 'Generate again' }))
    expect(second.onSignInLost).toHaveBeenCalledTimes(1)
    expect(cards()).toHaveLength(6)
  })

  it('asks nothing of the engine without a token', async () => {
    const client = fakeEngine()
    show(client, null)
    expect(screen.getByRole('status')).toHaveTextContent("Loading today's workout…")
    expect(client.today).not.toHaveBeenCalled()
  })

  it('ignores an answer that arrives after the page is gone', async () => {
    let answer = () => undefined as void
    const client = fakeEngine()
    vi.mocked(client.today).mockReturnValue(new Promise((_resolve, reject) => { answer = () => reject(unreachable()) }))
    const { unmount } = show(client)
    unmount()
    answer()
    await Promise.resolve()
    const slow = fakeEngine()
    let done = () => undefined as void
    vi.mocked(slow.today).mockReturnValue(new Promise((resolve) => {
      done = () => resolve({ date: DATE, suggestedFilter: 'upper', filters: [], workout: null, guide: null })
    }))
    show(slow).unmount()
    done()
    await Promise.resolve()
  })

  it('passes a row with a range of reps and a side to the card', async () => {
    const stored = { ...workoutOf('upper'), exercises: [row(1, 'fly', { reps: 15, repsMax: 20, per: 'arm' })] }
    show(fakeEngine({}, stored))
    expect(await screen.findByTestId('reps')).toHaveTextContent('15–20')
    expect(screen.getByTestId('prescription')).toHaveTextContent('reps per arm')
  })

  it('saves an exercise, shows it saved, locks Generate and keeps what was typed in the others', async () => {
    const client = fakeEngine({}, workoutOf('upper'))
    const { user } = show(client)
    await screen.findByLabelText('Workout')
    const [first, second] = cards()
    await user.click(within(second!).getByRole('button', { name: 'More reps' }))
    await user.click(within(first!).getByRole('button', { name: 'Save' }))
    expect(within(first!).getByTestId('save-status')).toHaveTextContent('Saved: 10 reps')
    expect(client.save).toHaveBeenCalledWith('token-1', DATE, 1, [{ reps: 10, weight: null }])
    expect(within(second!).getByLabelText('Reps')).toHaveValue('11')
    expect(screen.queryByRole('button', { name: /Generate/ })).not.toBeInTheDocument()
  })

  it('says why a save failed, with its code', async () => {
    const client = fakeEngine({ save: vi.fn(async () => { throw unreachable() }) }, workoutOf('upper'))
    const { user } = show(client)
    await screen.findByLabelText('Workout')
    await user.click(within(cards()[0]!).getByRole('button', { name: 'Save' }))
    expect(within(cards()[0]!).getByRole('alert')).toHaveTextContent('(UNREACHABLE)')
  })

  it('asks for sign-in when a save finds it lost, and asks nothing of the engine while it is', async () => {
    const client = fakeEngine({ save: vi.fn(async () => { throw refusal('UNAUTHENTICATED') }) }, workoutOf('upper'))
    const view = show(client)
    await screen.findByLabelText('Workout')
    await view.user.click(within(cards()[0]!).getByRole('button', { name: 'Save' }))
    expect(view.onSignInLost).toHaveBeenCalledTimes(1)
    expect(within(cards()[0]!).getByRole('alert')).toHaveTextContent('Sign in again, then Save')
    view.rerender(<TodayPage client={client} token={null} date={DATE} pictures={noPictures} onSignInLost={view.onSignInLost} />)
    await view.user.click(within(cards()[1]!).getByRole('button', { name: 'Save' }))
    expect(client.save).toHaveBeenCalledTimes(1)
  })
  it('swaps an exercise: the card shows the new one, starts its log afresh, and the tree is fetched once', async () => {
    const client = fakeEngine({}, workoutOf('upper'))
    const { user } = show(client)
    await screen.findByLabelText('Workout')
    const first = () => cards()[0]!
    await user.click(within(first()).getByRole('button', { name: 'More reps' }))
    await user.click(within(first()).getByRole('button', { name: 'Swap' }))
    await user.click(within(first()).getByRole('button', { name: 'Swap in' }))
    expect(client.swap).toHaveBeenCalledWith('token-1', DATE, 1, 'lunge')
    expect(first()).toHaveAccessibleName('Lunge')
    expect(within(first()).getByLabelText('Reps')).toHaveValue('10')
    await user.click(within(cards()[1]!).getByRole('button', { name: 'Swap' }))
    expect(client.swapTree).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['the tree', 'swapTree'],
    ['the swap', 'swap'],
  ] as const)('asks for sign-in when %s finds it lost, and asks nothing while it is', async (_what, call) => {
    const client = fakeEngine({}, workoutOf('upper'))
    vi.mocked(client[call]).mockRejectedValueOnce(refusal('UNAUTHENTICATED'))
    const view = show(client)
    await screen.findByLabelText('Workout')
    await view.user.click(within(cards()[0]!).getByRole('button', { name: 'Swap' }))
    if (call === 'swap') await view.user.click(within(cards()[0]!).getByRole('button', { name: 'Swap in' }))
    expect(view.onSignInLost).toHaveBeenCalledTimes(1)
    expect(within(cards()[0]!).getByRole('alert')).toHaveTextContent('Sign in again, then Swap.')
    view.rerender(<TodayPage client={client} token={null} date={DATE} pictures={noPictures} onSignInLost={view.onSignInLost} />)
    if (call === 'swap') await view.user.click(within(cards()[0]!).getByRole('button', { name: 'Swap in' }))
    else await view.user.click(within(cards()[0]!).getByRole('button', { name: 'Swap' }))
    expect(client[call]).toHaveBeenCalledTimes(1)
  })

  it('says why the tree could not load, with its code', async () => {
    const client = fakeEngine({}, workoutOf('upper'))
    vi.mocked(client.swapTree).mockRejectedValueOnce(unreachable())
    const { user } = show(client)
    await screen.findByLabelText('Workout')
    await user.click(within(cards()[0]!).getByRole('button', { name: 'Swap' }))
    expect(within(cards()[0]!).getByRole('alert')).toHaveTextContent('(UNREACHABLE)')
  })
})

describe('an answer to a save', () => {
  it('changes only its own slot, so two answers out of order undo nothing', () => {
    const start = workoutOf('upper')
    const savedOne = { ...start, locked: true, exercises: start.exercises.map((r) => r.slot === 1 ? { ...r, saved: { date: DATE, entries: [{ reps: 1, weight: null }] } } : r) }
    const savedTwo = { ...start, locked: true, exercises: start.exercises.map((r) => r.slot === 2 ? { ...r, saved: { date: DATE, entries: [{ reps: 2, weight: null }] } } : r) }
    // Slot 2's answer arrives first, then slot 1's, which was made before slot 2 was saved.
    const after = withSlot(withSlot(start, savedTwo, 2), savedOne, 1)
    expect(after.exercises[0]!.saved?.entries[0]?.reps).toBe(1)
    expect(after.exercises[1]!.saved?.entries[0]?.reps).toBe(2)
    expect(after.locked).toBe(true)
    expect(withSlot(start, { ...start, exercises: [] }, 1).exercises[0]).toBe(start.exercises[0])
  })
})

