import { useCallback, useState } from 'react'
import { localDate, type EngineClient } from '../engine-client'
import { SignIn, useSession, type TokenStore } from '../features/session-access'
import { TodayPage } from '../features/today-workout/TodayPage'
import type { PictureLookup } from '../pictures'
import { BuildFooter } from './BuildFooter'

interface AppProps {
  readonly client: EngineClient
  readonly store: TokenStore
  readonly pictures: PictureLookup
  /** The phone's clock; the page asks for the workout of its local date. */
  readonly now: () => Date
}

/**
 * Sign-in, then today's workout. A sign-in lost later puts the form above the page, which stays as it
 * was, so nothing typed is lost (REQ-FR-260001).
 */
export function App({ client, store, pictures, now }: AppProps) {
  const session = useSession(client, store)
  const [opened, setOpened] = useState(session.token !== null)
  const [date] = useState(() => localDate(now()))
  const { signIn, forget } = session

  const signInAndOpen = useCallback(async (username: string, password: string) => {
    const problem = await signIn(username, password)
    if (problem === null) setOpened(true)
    return problem
  }, [signIn])

  // Signing out on purpose closes the page too: only a sign-in lost mid-workout keeps it under the form.
  const signOutAndClose = () => {
    setOpened(false)
    void session.signOut()
  }

  return (
    <>
      <main className="page">
        {session.token === null && (
          <>
            {opened && <p role="status" className="sign-in-again">Sign in again to carry on; the page below stays as it is.</p>}
            <SignIn onSignIn={signInAndOpen} />
          </>
        )}
        {opened && <TodayPage client={client} token={session.token} date={date} pictures={pictures} onSignInLost={forget} />}
      </main>
      {session.token !== null && (
        <p className="sign-out">
          <button type="button" onClick={signOutAndClose}>Sign out</button>
        </p>
      )}
      <BuildFooter />
    </>
  )
}
