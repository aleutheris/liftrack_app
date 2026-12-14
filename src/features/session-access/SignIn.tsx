import { useState, type FormEvent } from 'react'
import type { SignInProblem } from './use-session'
import './session.css'

const MESSAGES: Record<SignInProblem['kind'], string> = {
  wrong: 'The name or the password is wrong.',
  unreachable: "Couldn't reach the engine. Check the connection and try again.",
  other: 'The engine refused the sign-in',
}

/**
 * The sign-in form. The lifter types the name and the password; neither is part of the build
 * (REQ-CR-260002). After a refusal the name stays and the password is cleared.
 */
export function SignIn({ onSignIn }: { readonly onSignIn: (username: string, password: string) => Promise<SignInProblem | null> }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<SignInProblem | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem(null)
    const result = await onSignIn(username.trim(), password)
    setBusy(false)
    if (result) {
      setProblem(result)
      setPassword('')
    }
  }

  return (
    <form className="sign-in" onSubmit={submit} aria-labelledby="sign-in-title">
      <h1 id="sign-in-title">Sign in</h1>
      <label>
        Name
        <input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          required value={username} onChange={(e) => setUsername(e.target.value)} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {problem && (
        <p role="alert" className="sign-in-problem">
          {problem.kind === 'other' ? `${MESSAGES.other} (${problem.code}).` : MESSAGES[problem.kind]}
        </p>
      )}
      <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}
