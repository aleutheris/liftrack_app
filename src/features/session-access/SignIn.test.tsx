import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { SignIn } from './SignIn'
import type { SignInProblem } from './use-session'

function setup(answer: SignInProblem | null | Promise<SignInProblem | null>) {
  const onSignIn = vi.fn(() => Promise.resolve(answer))
  render(<SignIn onSignIn={onSignIn} />)
  return { onSignIn, user: userEvent.setup() }
}

async function signIn(user: ReturnType<typeof userEvent.setup>, name: string, password: string) {
  await user.type(screen.getByLabelText('Name'), name)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('the sign-in form', () => {
  it('sends the name, trimmed, and the password', async () => {
    const { onSignIn, user } = setup(null)
    await signIn(user, ' demo ', 'demo')
    expect(onSignIn).toHaveBeenCalledWith('demo', 'demo')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says a wrong name or password is wrong, keeps the name and clears the password', async () => {
    const { user } = setup({ kind: 'wrong' })
    await signIn(user, 'demo', 'nope')
    expect(screen.getByRole('alert')).toHaveTextContent('The name or the password is wrong.')
    expect(screen.getByLabelText('Name')).toHaveValue('demo')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('tells an unreachable engine apart from a wrong password', async () => {
    const { user } = setup({ kind: 'unreachable' })
    await signIn(user, 'demo', 'demo')
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't reach the engine.")
  })

  it('names an unexpected refusal by its code, so it can be reported', async () => {
    const { user } = setup({ kind: 'other', code: 'UNKNOWN' })
    await signIn(user, 'demo', 'demo')
    expect(screen.getByRole('alert')).toHaveTextContent('The engine refused the sign-in (UNKNOWN).')
  })

  it('cannot be sent twice while waiting', async () => {
    let finish: (problem: SignInProblem | null) => void = () => undefined
    const { onSignIn, user } = setup(new Promise((resolve) => { finish = resolve }))
    await signIn(user, 'demo', 'demo')
    const button = screen.getByRole('button', { name: 'Signing in…' })
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onSignIn).toHaveBeenCalledTimes(1)
    finish(null)
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it('asks for both fields and lets the phone offer saved credentials', () => {
    setup(null)
    expect(screen.getByLabelText('Name')).toHaveAttribute('autocomplete', 'username')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Password')).toBeRequired()
  })
})
