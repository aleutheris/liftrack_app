import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import type { TokenStore } from '../features/session-access'
import { DATE, fakeEngine, noPictures, refusal, workoutOf } from '../features/today-workout/test-support/fake-engine'
import { App } from './App'

function memoryStore(token: string | null = null): TokenStore {
  let value = token
  return { read: () => value, write: (t) => { value = t }, clear: () => { value = null } }
}

const monday = () => new Date(2026, 11, 14, 7, 0)
const buildId = () => within(screen.getByRole('contentinfo')).getByTestId('build-id')

function show(client = fakeEngine(), store = memoryStore()) {
  render(<App client={client} store={store} pictures={noPictures} now={monday} />)
  return { client, store, user: userEvent.setup() }
}

async function signIn(user: ReturnType<typeof userEvent.setup>, password = 'demo') {
  await user.type(screen.getByLabelText('Name'), 'demo')
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('App', () => {
  it('asks for sign-in on a phone with no token, then opens today for the phone date', async () => {
    const { client, user } = show()
    expect(screen.queryByLabelText('Workout')).not.toBeInTheDocument()
    await signIn(user)
    expect(await screen.findByLabelText('Workout')).toHaveValue('upper')
    expect(client.today).toHaveBeenCalledWith('token-1', DATE)
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  })

  it('opens today at once on a phone that holds a token', async () => {
    show(fakeEngine(), memoryStore('kept'))
    expect(await screen.findByLabelText('Workout')).toBeInTheDocument()
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  })

  it('stays on sign-in after a wrong password', async () => {
    const { user } = show()
    await signIn(user, 'nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('The name or the password is wrong.')
    expect(screen.queryByLabelText('Workout')).not.toBeInTheDocument()
  })

  it('puts sign-in above the page when the sign-in is lost, and keeps the page', async () => {
    const client = fakeEngine({ generate: vi.fn(async () => { throw refusal('UNAUTHENTICATED') }) })
    const { store, user } = show(client, memoryStore('stale'))
    await user.click(await screen.findByRole('button', { name: 'Generate' }))
    expect(await screen.findByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByText('Sign in again to carry on; the page below stays as it is.')).toBeInTheDocument()
    expect(screen.getByLabelText('Workout')).toBeInTheDocument()
    expect(store.read()).toBeNull()
    await signIn(user)
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  })

  it('signs out, closes the page and asks for sign-in again', async () => {
    const { client, store, user } = show(fakeEngine(), memoryStore('kept'))
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(client.signOut).toHaveBeenCalledWith('kept')
    expect(await screen.findByLabelText('Password')).toBeInTheDocument()
    expect(screen.queryByLabelText('Workout')).not.toBeInTheDocument()
    expect(screen.queryByText(/Sign in again to carry on/)).not.toBeInTheDocument()
    expect(store.read()).toBeNull()
  })

  it('names the build in the footer, signed in or not', async () => {
    show()
    expect(buildId().textContent).toMatch(/^Build \S+ · \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/)
    expect(buildId()).toHaveTextContent(`Build ${__BUILD_COMMIT__} · `)
  })

  it('keeps typed values through a sign-in lost at Save, and one Save then stores them', async () => {
    const client = fakeEngine({}, workoutOf('upper'))
    const realSave = client.save
    client.save = vi.fn().mockRejectedValueOnce(refusal('UNAUTHENTICATED')).mockImplementation(realSave)
    const { user } = show(client, memoryStore('stale'))
    const first = within(await screen.findByRole('list', { name: 'Exercises' })).getAllByRole('article')[0]!
    await user.click(within(first).getByRole('button', { name: 'More reps' }))
    await user.type(within(first).getByLabelText('Weight in kg'), '42.5')
    await user.click(within(first).getByRole('button', { name: 'Save' }))
    expect(await screen.findByLabelText('Password')).toBeInTheDocument()
    expect(within(first).getByLabelText('Reps')).toHaveValue('11')
    expect(within(first).getByLabelText('Weight in kg')).toHaveValue('42.5')
    await signIn(user)
    await user.click(within(first).getByRole('button', { name: 'Save' }))
    expect(within(first).getByTestId('save-status')).toHaveTextContent('Saved: 11 × 42.5 kg')
    expect(client.save).toHaveBeenLastCalledWith('token-1', DATE, 1, [{ reps: 11, weight: 42.5 }])
  })
})

